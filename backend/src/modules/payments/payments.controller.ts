import { Request, Response, NextFunction } from "express";
import {
  PaymGateway,
  generatePaymReferenceId,
  normalizeHaitianPhone,
  normalizePaymentProvider,
} from "../../integrations/payments/paym/paym.gateway.js";
import { PayPalGateway } from "../../integrations/payments/paypal/paypal.gateway.js";
import { CurrencyService } from "../../services/currency.service.js";
import {
  PaymentsService,
  LedgerOrderRecord,
  paymentOrdersLedger,
} from "../../services/payments.service.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { logger } from "../../config/logger.js";
import { db, checkDatabaseConnection } from "../../config/database.js";
import { events, paymentOrders, projectSubmissions, sponsorshipPackages, vipExperiences } from "../../database/schema/index.js";
import { SettingsService } from "../../services/settings.service.js";
import { and, desc, eq, inArray } from "drizzle-orm";

export { paymentOrdersLedger };

function assertOrderOwnership(order: LedgerOrderRecord, req: Request) {
  if (!order.userId || order.userId === "guest") return;
  const requester = req.user;
  if (!requester) {
    throw AppError.unauthorized("Authentication required to access this payment order.");
  }
  const isAdmin = ["ADMIN", "SUPER_ADMIN", "FINANCE_MANAGER"].includes(requester.role);
  if (order.userId !== requester.id && !isAdmin) {
    throw AppError.forbidden("You do not have permission to access this payment order.");
  }
}

export class PaymentsController {
  private static paym = new PaymGateway();
  private static paypal = new PayPalGateway();

  /**
   * GET /api/v1/payments/exchange-rate
   * Returns authoritative live USD -> HTG exchange rate from verified currency markets.
   */
  static async getExchangeRate(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await CurrencyService.getUsdToHtgRate();
      return sendSuccess(res, {
        baseCurrency: "USD",
        targetCurrency: "HTG",
        rate: data.rate,
        source: data.source,
        lastUpdated: data.lastUpdated,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/create-intent
   * Server-side authoritative pricing + fresh reference generation (including retries on abandoned checkouts).
   */
  static async createIntent(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.id) {
        throw AppError.unauthorized("Please sign in to initiate a payment.");
      }
      const {
        amount: clientAmount,
        currency = "USD",
        provider: rawProvider = "PAYM",
        paymentMethod = "moncash",
        phoneNumber,
        description,
        orderType = "TICKET",
        eventId,
        eventSlug,
        projectId,
        boothNumber,
        experienceId,
        slug,
        tier,
        tierName,
        quantity = 1,
        returnUrl,
        cancelUrl,
        retryReferenceId,
      } = req.body;

      const normalizedProvider = normalizePaymentProvider(rawProvider, paymentMethod);
      const isHtgCharged =
        normalizedProvider === "PAYM" &&
        ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(paymentMethod.toLowerCase());
      const chargeCurrency: "HTG" | "USD" = isHtgCharged ? "HTG" : "USD";

      // If user is explicitly retrying an existing PENDING payment record
      if (retryReferenceId) {
        const existingOrder = await PaymentsService.findOrderByAnyIdentifier({
          referenceId: retryReferenceId,
        });
        if (!existingOrder) {
          throw AppError.notFound("Pending payment order not found for retry.");
        }
        assertOrderOwnership(existingOrder, req);

        if (existingOrder.status === "PAID") {
          throw AppError.conflict("This payment order has already been paid.");
        }

        const retryMethod = paymentMethod || existingOrder.paymentMethod;
        const retryProvider = normalizePaymentProvider(rawProvider, retryMethod);
        const retryIsHtg =
          retryProvider === "PAYM" &&
          ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(retryMethod.toLowerCase());
        const retryCurrency: "HTG" | "USD" = retryIsHtg ? "HTG" : "USD";
        const chargeAmount = retryIsHtg ? existingOrder.amountHtg : existingOrder.amountUsd;

        // ALWAYS generate a brand-new unique refference_id on retry
        const freshReferenceId = generatePaymReferenceId("CMD-RTY");

        let gatewayResult;
        if (retryProvider === "PAYPAL") {
          gatewayResult = await PaymentsController.paypal.createPaymentIntent({
            amount: existingOrder.amountUsd,
            currency: "USD",
            referenceId: freshReferenceId,
            paymentMethod: "paypal",
            returnUrl,
            cancelUrl,
            description: existingOrder.metadata.description || `HBS Summit Order ${existingOrder.orderNumber}`,
          });
        } else {
          gatewayResult = await PaymentsController.paym.createPaymentIntent({
            amount: chargeAmount,
            currency: retryCurrency,
            referenceId: freshReferenceId,
            paymentMethod: retryMethod as any,
            phoneNumber: phoneNumber || existingOrder.payerPhone,
            returnUrl,
            description: existingOrder.metadata.description || `HBS Summit Order ${existingOrder.orderNumber}`,
          });
        }

        const effectiveRef = gatewayResult.referenceId || freshReferenceId;
        const updatedOrder = await PaymentsService.rotateReferenceForRetry(
          existingOrder,
          effectiveRef,
          gatewayResult.transactionId,
          gatewayResult.redirectUrl,
          gatewayResult.effectivePaymentMethod || retryMethod,
          {
            previous_references: Array.from(
              new Set([
                ...(existingOrder.metadata.previous_references || []),
                existingOrder.referenceId,
                ...(gatewayResult.previousReferenceId ? [gatewayResult.previousReferenceId] : []),
              ]),
            ),
            isUssd: gatewayResult.isUssd,
            ussdInstructions: gatewayResult.ussdInstructions,
          },
        );

        return sendSuccess(
          res,
          {
            ...gatewayResult,
            referenceId: updatedOrder.referenceId,
            internalReference: updatedOrder.internalReference,
            orderNumber: updatedOrder.orderNumber,
            amountUsd: updatedOrder.amountUsd,
            amountHtg: updatedOrder.amountHtg,
            exchangeRate: updatedOrder.exchangeRate,
            currencyCharged: retryCurrency,
            previousReferences: updatedOrder.metadata.previous_references,
          },
          "New payment session created for pending order.",
          201,
        );
      }

      // 1. Determine authoritative USD / HTG price strictly on the backend
      let conversion: {
        amountUsd: number;
        amountHtg: number;
        exchangeRate: number;
        source: string;
        convertedAt: string;
      };

      let donatedProjectName: string | undefined;
      if (orderType === "BOOTH" && boothNumber) {
        const prefix = String(boothNumber).trim().toUpperCase()[0];
        const authoritativeUsd = prefix === "C" ? 850 : prefix === "B" ? 500 : 350;
        conversion = await CurrencyService.convertUsdToHtg(authoritativeUsd);
      } else if (orderType === "TICKET" && (eventSlug || eventId)) {
        let dbPrice = 25;
        const isConnected = await checkDatabaseConnection();
        if (isConnected) {
          const match = await db.query.events.findFirst({
            where: eventSlug ? eq(events.slug, eventSlug) : eq(events.id, eventId),
          });
          if (match?.priceDisplay) {
            const parsed = parseFloat(match.priceDisplay.replace(/[^0-9.]/g, ""));
            if (Number.isFinite(parsed) && parsed > 0) dbPrice = parsed;
          }
        }
        const validatedQuantity = Math.max(1, Math.min(10, Math.floor(Number(quantity) || 1)));
        const authoritativeUsd = Number((dbPrice * validatedQuantity).toFixed(2));
        conversion = await CurrencyService.convertUsdToHtg(authoritativeUsd);
      } else if (orderType === "SPONSORSHIP") {
        let authoritativeUsd = 0;
        const packageTier = tier || tierName;
        const isConnected = await checkDatabaseConnection();
        if (isConnected && packageTier) {
          const pkg = await db.query.sponsorshipPackages.findFirst({
            where: eq(sponsorshipPackages.tier, packageTier),
          });
          if (pkg && pkg.priceUsd > 0) authoritativeUsd = pkg.priceUsd;
        }
        if (!authoritativeUsd) {
          if (!clientAmount || !Number.isFinite(Number(clientAmount)) || Number(clientAmount) <= 0) {
            throw AppError.badRequest("Valid sponsorship package tier or positive amount is required.");
          }
          authoritativeUsd = Number(clientAmount);
        }
        conversion = await CurrencyService.convertUsdToHtg(authoritativeUsd);
      } else if (orderType === "VIP_EXPERIENCE" || orderType === "AFTER_PARTY" || orderType === "WORKSHOP") {
        let authoritativeUsd = 0;
        const expId = experienceId || slug;
        const isConnected = await checkDatabaseConnection();
        if (isConnected && expId) {
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(expId);
          const exp = await db.query.vipExperiences.findFirst({
            where: isUuid ? eq(vipExperiences.id, expId) : eq(vipExperiences.slug, expId),
          });
          if (exp && exp.priceUsd > 0) authoritativeUsd = exp.priceUsd;
        }
        if (!authoritativeUsd) {
          authoritativeUsd = orderType === "AFTER_PARTY" ? 65 : 150;
        }
        conversion = await CurrencyService.convertUsdToHtg(authoritativeUsd);
      } else if (orderType === "PITCH_SUBMISSION") {
        const authoritativeUsd = await SettingsService.getPitchFeeUsd();
        if (authoritativeUsd <= 0) {
          throw AppError.badRequest("Project pitch submissions are currently free; no payment is required.");
        }
        conversion = await CurrencyService.convertUsdToHtg(authoritativeUsd);
      } else if (orderType === "PROJECT_DONATION") {
        if (normalizedProvider !== "PAYM") {
          throw AppError.badRequest("Project donations must be processed via Pay'm.");
        }
        if (currency !== "USD") {
          throw AppError.badRequest("Project donation amount must be specified in USD ($).");
        }
        const pid = String(projectId || "").trim();
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pid);
        if (!isUuid) {
          throw AppError.badRequest("Valid project UUID is required for project donation.");
        }
        const parsedUsd = Number(clientAmount);
        if (!Number.isFinite(parsedUsd) || parsedUsd < 1 || parsedUsd > 100000) {
          throw AppError.badRequest("Donation amount must be between $1 and $100,000 USD.");
        }
        const isConnected = await checkDatabaseConnection();
        if (isConnected) {
          const projRows = await db
            .select({ id: projectSubmissions.id, projectName: projectSubmissions.projectName })
            .from(projectSubmissions)
            .where(
              and(
                eq(projectSubmissions.id, pid),
                inArray(projectSubmissions.status, ["approved", "shortlisted"]),
                eq(projectSubmissions.isPublished, true),
              ),
            )
            .limit(1);
          if (projRows.length === 0) {
            throw AppError.notFound("Confirmed project not found for donation.");
          }
          donatedProjectName = projRows[0].projectName;
        }
        conversion = await CurrencyService.convertUsdToHtg(Number(parsedUsd.toFixed(2)));
      } else if (orderType === "B2B_MEETING") {
        if (!clientAmount || !Number.isFinite(Number(clientAmount)) || Number(clientAmount) <= 0) {
          throw AppError.badRequest("Valid positive B2B fee amount is required.");
        }
        conversion = await CurrencyService.convertCurrencyToHtgAndUsd(Number(clientAmount), currency);
      } else {
        if (clientAmount === undefined || !Number.isFinite(Number(clientAmount)) || Number(clientAmount) <= 0) {
          throw AppError.badRequest("Valid positive payment amount is required.");
        }
        conversion = await CurrencyService.convertCurrencyToHtgAndUsd(Number(clientAmount), currency);
      }

      if (clientAmount !== undefined && (boothNumber || eventSlug || experienceId)) {
        const expectedClientRef = currency === "HTG" ? conversion.amountHtg : conversion.amountUsd;
        if (Math.abs(Number(clientAmount) - expectedClientRef) > 1) {
          logger.warn(
            { clientAmount, expectedClientRef, ip: req.ip, userId: req.user?.id },
            "Potential client-side payment tampering detected. Enforcing authoritative server pricing.",
          );
        }
      }

      const finalAmountToCharge = isHtgCharged ? conversion.amountHtg : conversion.amountUsd;

      if (normalizedProvider === "PAYM" && chargeCurrency === "HTG" && finalAmountToCharge < 20) {
        throw AppError.badRequest("Pay'm requires a minimum transaction amount of 20 HTG.", {
          code: "MIN_AMOUNT_20_HTG",
        });
      }

      const initialReferenceId = generatePaymReferenceId("CMD");
      const internalReference = generatePaymReferenceId("INT");
      const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

      const resolvedDescription =
        orderType === "PROJECT_DONATION" && donatedProjectName
          ? `Donation to Project: ${donatedProjectName}`
          : description || `HBS Summit Order ${orderNumber}`;

      let gatewayResult;
      if (normalizedProvider === "PAYPAL") {
        gatewayResult = await PaymentsController.paypal.createPaymentIntent({
          amount: conversion.amountUsd,
          currency: "USD",
          referenceId: initialReferenceId,
          paymentMethod: "paypal",
          returnUrl,
          cancelUrl,
          description: resolvedDescription,
        });
      } else {
        gatewayResult = await PaymentsController.paym.createPaymentIntent({
          amount: finalAmountToCharge,
          currency: chargeCurrency,
          referenceId: initialReferenceId,
          paymentMethod: paymentMethod as any,
          phoneNumber,
          returnUrl,
          description: resolvedDescription,
        });
      }

      const activeReferenceId = gatewayResult.referenceId || initialReferenceId;
      const previousRefs = gatewayResult.previousReferenceId ? [gatewayResult.previousReferenceId] : [];

      const orderRecord: LedgerOrderRecord = {
        referenceId: activeReferenceId,
        internalReference,
        orderNumber,
        orderType,
        targetId: projectId || eventId || experienceId || undefined,
        userId: req.user.id,
        payerEmail: req.user?.email,
        payerPhone: normalizeHaitianPhone(phoneNumber) || undefined,
        amountUsd: conversion.amountUsd,
        amountUsdCents: Math.round(conversion.amountUsd * 100),
        amountHtg: conversion.amountHtg,
        exchangeRate: conversion.exchangeRate,
        currencyCharged: chargeCurrency,
        provider: normalizedProvider,
        paymentMethod: gatewayResult.effectivePaymentMethod || paymentMethod,
        status: "PENDING",
        redirectUrl: gatewayResult.redirectUrl,
        providerOrderId: gatewayResult.transactionId,
        metadata: {
          previous_references: previousRefs,
          previous_order_ids: [],
          projectId: projectId || undefined,
          projectName: donatedProjectName || undefined,
          donationUsd: orderType === "PROJECT_DONATION" ? conversion.amountUsd : undefined,
          description: resolvedDescription,
          isUssd: gatewayResult.isUssd,
          ussdInstructions: gatewayResult.ussdInstructions,
        },
        createdAt: new Date().toISOString(),
      };

      await PaymentsService.createOrderRecord(orderRecord);

      return sendSuccess(
        res,
        {
          ...gatewayResult,
          referenceId: activeReferenceId,
          internalReference,
          orderNumber,
          amountUsd: conversion.amountUsd,
          amountHtg: conversion.amountHtg,
          exchangeRate: conversion.exchangeRate,
          currencyCharged: chargeCurrency,
          orderStatus: "PENDING",
        },
        "Payment intent initialized with real-time currency conversion.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/retry
   * Explicitly generates a brand-new unique refference_id to retry an abandoned/pending payment.
   */
  static async retryPayment(req: Request, res: Response, next: NextFunction) {
    req.body = {
      ...req.body,
      retryReferenceId: req.body.referenceId,
    };
    return PaymentsController.createIntent(req, res, next);
  }

  /**
   * POST /api/v1/payments/verify
   * Server-side authoritative verification against Pay'm (`POST /api/paiement-verify`) or PayPal.
   * NEVER unlocks access unless verified `trans_status` is PAID AND DB amount > 0.
   */
  static async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { referenceId, transactionId, provider: rawProvider = "PAYM" } = req.body;

      if (!referenceId && !transactionId) {
        throw AppError.badRequest("Either referenceId or transactionId must be supplied.");
      }

      const existingOrder = await PaymentsService.findOrderByAnyIdentifier({
        referenceId,
        transactionId,
      });

      if (existingOrder) {
        assertOrderOwnership(existingOrder, req);

        if (existingOrder.status === "PAID" && existingOrder.amountUsdCents > 0) {
          return sendSuccess(res, {
            success: true,
            isPaid: true,
            status: "PAID",
            orderStatus: "PAID",
            referenceId: existingOrder.referenceId,
            internalReference: existingOrder.internalReference,
            transactionId: existingOrder.providerOrderId || transactionId || "",
            amountUsd: existingOrder.amountUsd,
            amountHtg: existingOrder.amountHtg,
            currency: existingOrder.currencyCharged,
          });
        }
      }

      const provider = existingOrder
        ? existingOrder.provider
        : normalizePaymentProvider(rawProvider);

      let result;
      if (provider === "PAYPAL") {
        result = await PaymentsController.paypal.verifyPayment({
          referenceId: existingOrder?.referenceId || referenceId,
          transactionId: transactionId || existingOrder?.providerOrderId,
        });
      } else {
        result = await PaymentsController.paym.verifyPayment({
          referenceId: referenceId || existingOrder?.referenceId,
          transactionId: transactionId || existingOrder?.providerOrderId,
        });
      }

      const effectiveRef = existingOrder?.referenceId || referenceId || result.referenceId;
      const transition = await PaymentsService.applyVerifiedStatusTransition({
        referenceId: effectiveRef,
        transactionId: result.transactionId || transactionId,
        targetStatus: result.status,
        providerPaymentId: result.providerTransactionId || (result.isPaid ? result.transactionId : undefined),
        amountVerified: result.amount,
        payerPhone: result.payerPhone,
        payerEmail: result.payerEmail,
        rawPayload: result.rawResponse,
      });

      const finalOrder = transition.order;
      const finalIsPaid =
        finalOrder
          ? finalOrder.status === "PAID" && finalOrder.amountUsdCents > 0
          : Boolean(result.isPaid && result.status === "PAID");

      const sanitizedResult = { ...result };
      if (!req.user) {
        delete sanitizedResult.payerPhone;
        delete sanitizedResult.payerEmail;
      }

      return sendSuccess(res, {
        ...sanitizedResult,
        isPaid: finalIsPaid,
        status: finalOrder?.status || result.status,
        orderStatus: finalOrder?.status || result.status,
        referenceId: finalOrder?.referenceId || effectiveRef,
        internalReference: finalOrder?.internalReference,
        amountUsd: finalOrder?.amountUsd,
        amountHtg: finalOrder?.amountHtg,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/payments/status/:referenceId
   * Read-only status tracking endpoint. NEVER auto-creates new checkout sessions!
   */
  static async getOrderStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const referenceId = String(req.params.referenceId);
      const order = await PaymentsService.findOrderByAnyIdentifier({ referenceId });
      if (!order) {
        throw AppError.notFound("Payment order not found.");
      }
      assertOrderOwnership(order, req);

      return sendSuccess(res, {
        referenceId: order.referenceId,
        internalReference: order.internalReference,
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        provider: order.provider,
        paymentMethod: order.paymentMethod,
        status: order.status,
        isPaid: order.status === "PAID" && order.amountUsdCents > 0,
        amountUsd: order.amountUsd,
        amountHtg: order.amountHtg,
        currencyCharged: order.currencyCharged,
        isUssd: order.metadata.isUssd || false,
        ussdInstructions: order.metadata.ussdInstructions,
        previousReferences: order.metadata.previous_references || [],
        createdAt: order.createdAt,
        completedAt: order.completedAt,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/webhook/paym (and aliases /paym/webhook, /webhook/paym)
   * Constant-time HMAC-SHA256 verification against exact rawBody, idempotency, replay protection & row locks.
   */
  static async handlePaymWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const rawBody: Buffer | string =
        (req as any).rawBody ||
        (Buffer.isBuffer(req.body)
          ? req.body
          : typeof req.body === "string"
          ? req.body
          : JSON.stringify(req.body));

      const rawString = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody;
      const headers = req.headers;
      const sigHeader = (headers["x-webhook-signature"] || headers["x-signature"] || headers["signature"]) as
        | string
        | undefined;

      const verification = await PaymentsController.paym.verifyWebhook(rawBody, headers);

      if (!verification.isValid) {
        await PaymentsService.recordWebhookEvent({
          provider: "PAYM",
          eventId: verification.eventId || `invalid:${Date.now()}`,
          eventType: verification.eventType || "unknown",
          referenceId: verification.referenceId,
          transactionId: verification.transactionId,
          providerStatus: verification.rawStatus,
          rawBody: rawString,
          signature: sigHeader,
          isVerified: false,
          isProcessed: false,
          errorMessage: "Invalid or missing HMAC-SHA256 signature",
        });
        logger.warn({ path: req.originalUrl }, "Pay'm webhook signature invalid or missing");
        return res.status(401).json({ success: false, error: "Invalid signature" });
      }

      const eventId = verification.eventId || `${verification.eventType}:${Date.now()}`;
      const isDuplicate = await PaymentsService.isWebhookDuplicate("PAYM", eventId);

      if (isDuplicate) {
        logger.info({ eventId }, "Duplicate Pay'm webhook ignored idempotently");
        return res.status(200).send("OK");
      }

      logger.info(
        {
          event: verification.eventType,
          ref: verification.referenceId,
          txId: verification.transactionId,
          status: verification.newStatus,
        },
        "Pay'm webhook received and verified",
      );

      // Process state change ONLY when status is verified PAID or FAILED (`transaction.created` / `no` remains PENDING)
      try {
        if (verification.referenceId || verification.transactionId) {
          const targetStatus = verification.newStatus || "PENDING";
          await PaymentsService.applyVerifiedStatusTransition({
            referenceId: verification.referenceId,
            transactionId: verification.transactionId,
            targetStatus,
            providerPaymentId:
              verification.providerPaymentId ||
              (targetStatus === "PAID" ? verification.transactionId : undefined),
            amountVerified: verification.amount,
            payerPhone: verification.payerPhone,
            rawPayload: verification.rawPayload,
          });
        }

        await PaymentsService.recordWebhookEvent({
          provider: "PAYM",
          eventId,
          eventType: verification.eventType,
          referenceId: verification.referenceId,
          transactionId: verification.transactionId,
          providerStatus: verification.rawStatus,
          rawBody: rawString,
          signature: sigHeader,
          isVerified: true,
          isProcessed: true,
        });
      } catch (procErr: any) {
        await PaymentsService.recordWebhookEvent({
          provider: "PAYM",
          eventId,
          eventType: verification.eventType,
          referenceId: verification.referenceId,
          transactionId: verification.transactionId,
          providerStatus: verification.rawStatus,
          rawBody: rawString,
          signature: sigHeader,
          isVerified: true,
          isProcessed: false,
          errorMessage: procErr?.message || "Webhook processing failed",
        });
        throw procErr;
      }

      return res.status(200).send("OK");
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/webhook/paypal
   */
  static async handlePayPalWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const rawBody: Buffer | string =
        (req as any).rawBody || (typeof req.body === "string" ? req.body : JSON.stringify(req.body));
      const rawString = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody;
      const sigHeader = req.headers["paypal-transmission-sig"] as string | undefined;

      const verification = await PaymentsController.paypal.verifyWebhook(rawBody, req.headers);

      if (!verification.isValid) {
        await PaymentsService.recordWebhookEvent({
          provider: "PAYPAL",
          eventId: verification.eventId || `invalid:${Date.now()}`,
          eventType: verification.eventType || "unknown",
          referenceId: verification.referenceId,
          transactionId: verification.transactionId,
          providerStatus: verification.rawStatus,
          rawBody: rawString,
          signature: sigHeader,
          isVerified: false,
          isProcessed: false,
          errorMessage: "Invalid or missing PayPal webhook signature",
        });
        return res.status(401).json({ success: false, error: "Invalid PayPal webhook configuration or signature" });
      }

      const eventId = verification.eventId || `${verification.eventType}:${verification.transactionId || Date.now()}`;
      const isDuplicate = await PaymentsService.isWebhookDuplicate("PAYPAL", eventId);
      if (isDuplicate) {
        logger.info({ eventId }, "Duplicate PayPal webhook ignored idempotently");
        return res.status(200).send("OK");
      }

      if (verification.referenceId || verification.transactionId) {
        await PaymentsService.applyVerifiedStatusTransition({
          referenceId: verification.referenceId,
          transactionId: verification.transactionId,
          targetStatus: verification.newStatus || "PENDING",
          providerPaymentId: verification.providerPaymentId,
          amountVerified: verification.amount,
          rawPayload: verification.rawPayload,
        });
      }

      await PaymentsService.recordWebhookEvent({
        provider: "PAYPAL",
        eventId,
        eventType: verification.eventType,
        referenceId: verification.referenceId,
        transactionId: verification.transactionId,
        providerStatus: verification.rawStatus,
        rawBody: rawString,
        signature: sigHeader,
        isVerified: true,
        isProcessed: true,
      });

      logger.info({ event: verification.eventType, eventId }, "PayPal webhook received and verified");
      return res.status(200).send("OK");
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/payments/my-orders
   * Strictly scoped to the authenticated user (IDOR safe).
   */
  static async getMyOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required.");

      const isAdmin = ["ADMIN", "SUPER_ADMIN", "FINANCE_MANAGER"].includes(req.user!.role);

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const rows = isAdmin
          ? await db.select().from(paymentOrders).orderBy(desc(paymentOrders.createdAt)).limit(100)
          : await db
              .select()
              .from(paymentOrders)
              .where(eq(paymentOrders.userId, userId))
              .orderBy(desc(paymentOrders.createdAt));

        if (rows.length > 0) {
          return sendSuccess(
            res,
            rows.map((r) => ({
              referenceId: r.referenceId,
              internalReference: r.internalReference,
              orderNumber: r.orderNumber || r.referenceId,
              orderType: r.orderType,
              userId: r.userId,
              amountUsd: Number(((r.amountUsd ?? r.amount) / 100).toFixed(2)),
              amountHtg: r.amountHtg || 0,
              currencyCharged: r.currency,
              provider: r.provider,
              paymentMethod: r.paymentMethod,
              status: r.status,
              createdAt: r.createdAt,
              completedAt: r.paidAt,
            })),
          );
        }
      }

      // Filtered memory mirror (deduplicated by internalReference)
      const uniqueOrders = new Map<string, LedgerOrderRecord>();
      for (const order of paymentOrdersLedger.values()) {
        if (isAdmin || order.userId === userId) {
          uniqueOrders.set(order.internalReference, order);
        }
      }
      return sendSuccess(res, Array.from(uniqueOrders.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/payments/my-invoices
   * Dynamically generated from PAID user payment orders in USD ($). Zero hardcoded invoices!
   */
  static async getMyInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required.");

      const isConnected = await checkDatabaseConnection();
      let userOrders: any[] = [];

      if (isConnected) {
        const dbRows = await db
          .select()
          .from(paymentOrders)
          .where(eq(paymentOrders.userId, userId))
          .orderBy(desc(paymentOrders.createdAt));

        userOrders = dbRows
          .filter((r) => ["PAID", "COMPLETED"].includes(r.status.toUpperCase()) && r.amount > 0)
          .map((r) => ({
            id: r.id,
            invoiceNumber: r.orderNumber || r.referenceId,
            eventTitle: "Haitian Business Summit",
            description: `${r.orderType} Order (${r.referenceId})`,
            amountDisplay: `$${((r.amountUsd ?? r.amount) / 100).toFixed(2)}`,
            amountUsd: Number(((r.amountUsd ?? r.amount) / 100).toFixed(2)),
            currency: "USD",
            status: "Paid",
            paymentMethod: `${r.provider} (${r.paymentMethod})`,
            issuedDate: r.paidAt ? new Date(r.paidAt).toDateString() : new Date(r.createdAt).toDateString(),
          }));
      }

      if (userOrders.length === 0) {
        const seen = new Set<string>();
        for (const o of paymentOrdersLedger.values()) {
          if (o.userId === userId && o.status === "PAID" && o.amountUsdCents > 0 && !seen.has(o.internalReference)) {
            seen.add(o.internalReference);
            userOrders.push({
              id: o.internalReference,
              invoiceNumber: o.orderNumber,
              eventTitle: "Haitian Business Summit",
              description: o.metadata.description || `${o.orderType} Order (${o.referenceId})`,
              amountDisplay: `$${o.amountUsd.toFixed(2)}`,
              amountUsd: o.amountUsd,
              currency: "USD",
              status: "Paid",
              paymentMethod: `${o.provider} (${o.paymentMethod})`,
              issuedDate: new Date(o.completedAt || o.createdAt).toDateString(),
            });
          }
        }
      }

      return sendSuccess(res, userOrders);
    } catch (err) {
      next(err);
    }
  }
}
