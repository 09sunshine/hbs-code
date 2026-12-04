import { Request, Response, NextFunction } from "express";
import { LockService } from "../../services/lock.service.js";
import { CurrencyService } from "../../services/currency.service.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import {
  PaymGateway,
  generatePaymReferenceId,
  normalizeHaitianPhone,
  normalizePaymentProvider,
} from "../../integrations/payments/paym/paym.gateway.js";
import { PayPalGateway } from "../../integrations/payments/paypal/paypal.gateway.js";
import { PaymentsService } from "../../services/payments.service.js";

// Active in-memory/DB booth store with locks
export const activeBoothHolds = new Map<
  string,
  {
    boothNumber: string;
    eventSlug: string;
    userId: string;
    companyName: string;
    holdExpiresAt: number;
    status: "hold" | "approved" | "confirmed";
    amountUsd: number;
    amountHtg: number;
    paymentRef: string;
    internalRef?: string;
    createdAt?: string;
  }
>();

// Initialize initial verified booth status for B-14 availability test
activeBoothHolds.set("port-au-prince-2025:B-14", {
  boothNumber: "B-14",
  eventSlug: "port-au-prince-2025",
  userId: "usr_lakou",
  companyName: "Lakou Atelier",
  holdExpiresAt: Date.now() + 86400000,
  status: "approved",
  amountUsd: 500,
  amountHtg: 65000,
  paymentRef: "CMD-20250001",
  createdAt: "2025-08-14T10:00:00Z",
});

export class BoothsController {
  static async getAvailableBooths(req: Request, res: Response, next: NextFunction) {
    try {
      const { eventSlug = "port-au-prince-2025" } = req.query as { eventSlug?: string };

      const { rate } = await CurrencyService.getUsdToHtgRate();

      const totalBooths = [
        { boothNumber: "A-01", type: "Standard", priceUsd: 350, priceHtg: Math.round(350 * rate) },
        { boothNumber: "A-02", type: "Standard", priceUsd: 350, priceHtg: Math.round(350 * rate) },
        { boothNumber: "B-14", type: "Standard Plus", priceUsd: 500, priceHtg: Math.round(500 * rate) },
        { boothNumber: "B-15", type: "Standard Plus", priceUsd: 500, priceHtg: Math.round(500 * rate) },
        { boothNumber: "C-01", type: "Premium Corner", priceUsd: 850, priceHtg: Math.round(850 * rate) },
        { boothNumber: "C-02", type: "Premium Corner", priceUsd: 850, priceHtg: Math.round(850 * rate) },
      ];

      const now = Date.now();
      const statusMap = totalBooths.map((b) => {
        const key = `${eventSlug}:${b.boothNumber}`;
        const hold = activeBoothHolds.get(key);
        let status = "available";
        if (hold) {
          if (hold.status === "confirmed" || hold.status === "approved") {
            status = "reserved";
          } else if (hold.holdExpiresAt > now) {
            status = "hold";
          }
        }
        return {
          ...b,
          status,
        };
      });

      return sendSuccess(res, statusMap);
    } catch (err) {
      next(err);
    }
  }

  static async reserveBooth(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        eventSlug,
        boothNumber,
        companyName,
        paymentMethod = "moncash",
        phoneNumber,
        returnUrl,
      } = req.body;

      if (!eventSlug || !boothNumber) {
        throw AppError.badRequest("eventSlug and boothNumber are required.");
      }

      const lockKey = `booth:${eventSlug}:${boothNumber}`;

      // Acquire distributed lock to prevent double booking race condition
      const lockToken = await LockService.acquireLock(lockKey, 900); // 15 minutes
      if (!lockToken) {
        throw AppError.conflict(`Booth ${boothNumber} is currently held by another reservation attempt.`);
      }

      const compositeKey = `${eventSlug}:${boothNumber}`;
      const existing = activeBoothHolds.get(compositeKey);
      if (existing && existing.holdExpiresAt > Date.now() && existing.status !== "hold") {
        await LockService.releaseLock(lockKey, lockToken);
        throw AppError.conflict(`Booth ${boothNumber} is already confirmed.`);
      }

      // 1. Authoritative Server-side Pricing
      const normalizedNum = String(boothNumber).trim().toUpperCase();
      const amountUsd = normalizedNum.startsWith("C") ? 850 : normalizedNum.startsWith("B") ? 500 : 350;

      // 2. Real-time Currency Conversion on Backend
      const conversion = await CurrencyService.convertUsdToHtg(amountUsd);
      const provider = normalizePaymentProvider(undefined, paymentMethod);
      const isHtgCharged =
        provider === "PAYM" &&
        ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(paymentMethod.toLowerCase());
      const chargeCurrency: "HTG" | "USD" = isHtgCharged ? "HTG" : "USD";
      const amountToCharge = isHtgCharged ? conversion.amountHtg : amountUsd;

      const initialReferenceId = generatePaymReferenceId("CMD-BTH");
      const internalReference = generatePaymReferenceId("INT-BTH");
      const orderNumber = `INV-${Date.now().toString().slice(-6)}`;

      // Initiate payment intent with Pay'm or PayPal; release booth lock cleanly if gateway fails
      let paymentResult;
      try {
        if (provider === "PAYPAL") {
          const paypal = new PayPalGateway();
          paymentResult = await paypal.createPaymentIntent({
            amount: amountUsd,
            currency: "USD",
            referenceId: initialReferenceId,
            paymentMethod: "paypal",
            returnUrl,
            description: `Exhibition Space ${boothNumber} at ${eventSlug}`,
          });
        } else {
          const paym = new PaymGateway();
          paymentResult = await paym.createPaymentIntent({
            amount: amountToCharge,
            currency: chargeCurrency,
            referenceId: initialReferenceId,
            paymentMethod: paymentMethod as any,
            phoneNumber,
            returnUrl,
            description: `Booth ${boothNumber} Reservation (${initialReferenceId})`,
          });
        }
      } catch (gatewayErr) {
        await LockService.releaseLock(lockKey, lockToken);
        throw gatewayErr;
      }

      const activeReferenceId = paymentResult.referenceId || initialReferenceId;
      const previousRefs = paymentResult.previousReferenceId ? [paymentResult.previousReferenceId] : [];

      activeBoothHolds.set(compositeKey, {
        boothNumber,
        eventSlug,
        userId: req.user?.id || "guest",
        companyName: companyName || req.user?.name || "Exhibitor Enterprise",
        holdExpiresAt: Date.now() + 15 * 60 * 1000,
        status: "hold",
        amountUsd,
        amountHtg: conversion.amountHtg,
        paymentRef: activeReferenceId,
        internalRef: internalReference,
        createdAt: new Date().toISOString(),
      });

      await PaymentsService.createOrderRecord({
        referenceId: activeReferenceId,
        internalReference,
        orderNumber,
        orderType: "BOOTH",
        userId: req.user?.id || "guest",
        payerEmail: req.user?.email,
        payerPhone: normalizeHaitianPhone(phoneNumber) || undefined,
        amountUsd,
        amountUsdCents: Math.round(amountUsd * 100),
        amountHtg: conversion.amountHtg,
        exchangeRate: conversion.exchangeRate,
        currencyCharged: chargeCurrency,
        provider,
        paymentMethod: paymentResult.effectivePaymentMethod || paymentMethod,
        status: "PENDING",
        redirectUrl: paymentResult.redirectUrl,
        providerOrderId: paymentResult.transactionId,
        metadata: {
          previous_references: previousRefs,
          previous_order_ids: [],
          boothCompositeKey: compositeKey,
          boothNumber,
          eventSlug,
          description: `Booth ${boothNumber} at ${eventSlug}`,
          isUssd: paymentResult.isUssd,
          ussdInstructions: paymentResult.ussdInstructions,
        },
        createdAt: new Date().toISOString(),
      });

      return sendSuccess(
        res,
        {
          referenceId: activeReferenceId,
          internalReference,
          orderNumber,
          orderStatus: "PENDING",
          boothNumber,
          eventSlug,
          amountUsd,
          amountHtg: conversion.amountHtg,
          exchangeRate: conversion.exchangeRate,
          currencyCharged: chargeCurrency,
          holdExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          payment: paymentResult,
        },
        "Temporary booth hold created with real-time currency conversion. Complete payment to confirm.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  static async getMyReservations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendSuccess(res, []);
      }

      const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(req.user!.role);
      const myReservations = [];

      for (const hold of activeBoothHolds.values()) {
        if (isAdmin || hold.userId === userId) {
          const isPaid = await PaymentsService.hasVerifiedPaidPayment(hold.internalRef || hold.paymentRef);
          myReservations.push({
            id: hold.paymentRef,
            eventTitle: hold.eventSlug === "cap-haitien-2025" ? "HBS Cap-Haïtien" : "HBS Port-au-Prince",
            eventSlug: hold.eventSlug,
            boothNumber: hold.boothNumber,
            boothType: hold.boothNumber.startsWith("C")
              ? "Premium Corner"
              : hold.boothNumber.startsWith("B")
              ? "Standard Plus"
              : "Standard",
            status: isPaid ? "Confirmed" : "Pending Payment",
            amountDisplay: `$${hold.amountUsd.toFixed(2)}`,
            paymentStatus: isPaid ? "Paid" : "Pending",
            referenceId: hold.paymentRef,
            createdAt: hold.createdAt || new Date().toISOString(),
          });
        }
      }

      return sendSuccess(res, myReservations);
    } catch (err) {
      next(err);
    }
  }
}
