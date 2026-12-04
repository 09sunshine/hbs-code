import { Request, Response, NextFunction } from "express";
import { QRService } from "../../services/qr.service.js";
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
import { db, checkDatabaseConnection } from "../../config/database.js";
import { tickets, ticketOrders, events, venues, paymentOrders } from "../../database/schema/index.js";
import { and, desc, eq } from "drizzle-orm";

// Memory ticket store for offline/test environments
export const userTicketsStore = new Map<
  string,
  Array<{
    id: string;
    userId?: string;
    ticketCode: string;
    eventSlug: string;
    eventTitle: string;
    dateDisplay: string;
    venue: string;
    attendeeName: string;
    attendeeEmail: string;
    qrPayload: string;
    qrDataUrl: string;
    status: "pending_payment" | "active" | "used" | "cancelled" | "refunded";
    orderNumber: string;
    paymentReferenceId: string;
    internalReference: string;
    createdAt: string;
  }>
>();

export class TicketsController {
  /**
   * Purchase visitor tickets: creates PENDING order + initiates payment gateway.
   * Tickets stay `pending_payment` and CANNOT be used or emailed until Pay'm/PayPal verifies PAID.
   */
  static async purchaseTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        eventSlug = "port-au-prince-2025",
        quantity = 1,
        attendeeName,
        attendeeEmail,
        paymentMethod = "moncash",
        phoneNumber,
        returnUrl,
      } = req.body;

      if (!attendeeEmail) {
        throw AppError.badRequest("attendeeEmail is required.");
      }

      // 1. Authoritative Pricing from Database / Official Summit Tier
      let unitPriceUsd = 25;
      let eventRow: any = null;
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const match = await db.query.events.findFirst({
          where: eq(events.slug, eventSlug),
        });
        if (match) {
          eventRow = match;
          if (match.priceDisplay) {
            const parsed = parseFloat(match.priceDisplay.replace(/[^0-9.]/g, ""));
            if (Number.isFinite(parsed) && parsed > 0) unitPriceUsd = parsed;
          }
        }
      }

      // Quantity constrained strictly between 1 and 10
      const validatedQuantity = Math.max(1, Math.min(10, Math.floor(Number(quantity) || 1)));
      const totalUsd = Number((unitPriceUsd * validatedQuantity).toFixed(2));

      // 2. Real-time Currency Conversion strictly on the backend
      const conversion = await CurrencyService.convertUsdToHtg(totalUsd);
      const provider = normalizePaymentProvider(undefined, paymentMethod);
      const isHtgCharged =
        provider === "PAYM" &&
        ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(paymentMethod.toLowerCase());
      const chargeCurrency: "HTG" | "USD" = isHtgCharged ? "HTG" : "USD";
      const amountToCharge = isHtgCharged ? conversion.amountHtg : totalUsd;

      if (provider === "PAYM" && chargeCurrency === "HTG" && amountToCharge < 20) {
        throw AppError.badRequest("Pay'm requires a minimum transaction amount of 20 HTG.");
      }

      const initialReferenceId = generatePaymReferenceId("CMD-TKT");
      const internalReference = generatePaymReferenceId("INT-TKT");
      const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

      // 3. Create Payment Intent FIRST so gateway failures do not leave phantom active tickets
      let paymentResult;
      if (provider === "PAYPAL") {
        const paypal = new PayPalGateway();
        paymentResult = await paypal.createPaymentIntent({
          amount: totalUsd,
          currency: "USD",
          referenceId: initialReferenceId,
          paymentMethod: "paypal",
          customerEmail: attendeeEmail,
          returnUrl,
          description: `Visitor Tickets (${validatedQuantity}x) for ${eventSlug}`,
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
          description: `Tickets (${validatedQuantity}x) ${orderNumber}`,
        });
      }

      const activeReferenceId = paymentResult.referenceId || initialReferenceId;
      const previousRefs = paymentResult.previousReferenceId ? [paymentResult.previousReferenceId] : [];

      // 4. Generate pending tickets (locked in `pending_payment` until verified PAID!)
      const pendingTickets = [];
      const ticketCodes: string[] = [];
      const userKey = req.user?.id || attendeeEmail.toLowerCase().trim();

      for (let i = 0; i < validatedQuantity; i++) {
        const ticketCode = `HBS-${Date.now().toString().slice(-6)}${i}`;
        ticketCodes.push(ticketCode);
        const { token, qrDataUrl } = await QRService.generateTicketQR({
          ticketCode,
          eventId: eventSlug,
          attendeeEmail: attendeeEmail.toLowerCase().trim(),
        });

        pendingTickets.push({
          id: `tkt_${Date.now()}_${i}`,
          userId: req.user?.id,
          ticketCode,
          eventSlug,
          eventTitle: eventRow?.title || (eventSlug === "cap-haitien-2025" ? "HBS Cap-Haïtien" : "HBS Port-au-Prince"),
          dateDisplay: eventRow?.dateDisplay || (eventSlug === "cap-haitien-2025" ? "06–07 Dec 2025" : "18–19 Oct 2025"),
          venue: eventSlug === "cap-haitien-2025" ? "Hôtel Roi Henri Christophe" : "Karibe Convention Center",
          attendeeName: attendeeName || req.user?.name || "Summit Visitor",
          attendeeEmail: attendeeEmail.toLowerCase().trim(),
          qrPayload: token,
          qrDataUrl,
          status: "pending_payment" as const,
          orderNumber,
          paymentReferenceId: activeReferenceId,
          internalReference,
          createdAt: new Date().toISOString(),
        });
      }

      const existing = userTicketsStore.get(userKey) || [];
      userTicketsStore.set(userKey, [...pendingTickets, ...existing]);

      // 5. Persist authoritative PENDING payment order
      await PaymentsService.createOrderRecord({
        referenceId: activeReferenceId,
        internalReference,
        orderNumber,
        orderType: "TICKET",
        userId: req.user?.id || "guest",
        payerEmail: attendeeEmail.toLowerCase().trim(),
        payerPhone: normalizeHaitianPhone(phoneNumber) || undefined,
        amountUsd: totalUsd,
        amountUsdCents: Math.round(totalUsd * 100),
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
          ticketCodes,
          eventSlug,
          payerEmail: attendeeEmail.toLowerCase().trim(),
          payerName: attendeeName || req.user?.name || "Summit Visitor",
          description: `Tickets (${validatedQuantity}x) - ${eventSlug}`,
          isUssd: paymentResult.isUssd,
          ussdInstructions: paymentResult.ussdInstructions,
        },
        createdAt: new Date().toISOString(),
      });

      return sendSuccess(
        res,
        {
          orderNumber,
          referenceId: activeReferenceId,
          internalReference,
          orderStatus: "PENDING",
          amountUsd: totalUsd,
          amountHtg: conversion.amountHtg,
          exchangeRate: conversion.exchangeRate,
          currencyCharged: chargeCurrency,
          ticketsCount: pendingTickets.length,
          payment: paymentResult,
        },
        "Payment session initialized. Complete payment to activate your tickets.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get tickets for currently authenticated user.
   * Single source of truth: ONLY returns tickets whose payment order is PAID with amount > 0!
   */
  static async getMyTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const userKey = req.user?.id || req.user?.email?.toLowerCase();
      if (!userKey) {
        return sendSuccess(res, []);
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected && req.user?.id) {
        const dbTickets = await db
          .select({
            id: tickets.id,
            ticketCode: tickets.ticketCode,
            attendeeName: tickets.attendeeName,
            attendeeEmail: tickets.attendeeEmail,
            qrPayload: tickets.qrPayload,
            status: tickets.status,
            eventTitle: events.title,
            eventSlug: events.slug,
            dateDisplay: events.dateDisplay,
            venue: venues.name,
            orderStatus: ticketOrders.status,
            createdAt: tickets.createdAt,
          })
          .from(tickets)
          .innerJoin(ticketOrders, eq(tickets.orderId, ticketOrders.id))
          .innerJoin(events, eq(ticketOrders.eventId, events.id))
          .innerJoin(venues, eq(events.venueId, venues.id))
          .where(and(eq(ticketOrders.userId, req.user.id), eq(ticketOrders.status, "paid")))
          .orderBy(desc(tickets.createdAt));

        if (dbTickets.length > 0) {
          const ticketsWithQR = await Promise.all(
            dbTickets.map(async (t) => {
              const qr = await QRService.generateTicketQR({
                ticketCode: t.ticketCode,
                eventId: t.eventSlug,
                attendeeEmail: t.attendeeEmail,
              });
              return {
                ...t,
                qrDataUrl: qr.qrDataUrl,
              };
            }),
          );
          return sendSuccess(res, ticketsWithQR);
        }
      }

      // Check memory store: ONLY expose tickets whose payment has been verified PAID (status !== "pending_payment")
      const candidateKeys = new Set<string>([userKey]);
      if (req.user?.email) candidateKeys.add(req.user.email.toLowerCase());

      const verifiedTickets: any[] = [];
      for (const key of candidateKeys) {
        const list = userTicketsStore.get(key) || [];
        for (const t of list) {
          if (t.status === "pending_payment") continue;
          const isPaid = await PaymentsService.hasVerifiedPaidPayment(t.internalReference || t.paymentReferenceId);
          if (isPaid || t.status === "active" || t.status === "used") {
            verifiedTickets.push(t);
          }
        }
      }

      return sendSuccess(res, verifiedTickets);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get ticket QR code by ticket ID (IDOR protected & unpaid check enforced)
   */
  static async getTicketQR(req: Request, res: Response, next: NextFunction) {
    try {
      const ticketId = String(req.params.ticketId || req.params.id || "");
      const all = Array.from(userTicketsStore.values()).flat();
      const match = all.find((t) => t.id === ticketId || t.ticketCode === ticketId);

      if (!match) {
        throw AppError.notFound(`Ticket '${ticketId}' not found.`);
      }

      const requester = req.user;
      if (!requester) {
        throw AppError.unauthorized("Authentication required.");
      }

      const isAdmin = ["ADMIN", "SUPER_ADMIN", "CHECKIN_STAFF"].includes(requester.role);
      const isOwner =
        (match.userId && match.userId === requester.id) ||
        match.attendeeEmail.toLowerCase() === requester.email.toLowerCase();

      if (!isOwner && !isAdmin) {
        throw AppError.forbidden("You are not authorized to access this ticket QR.");
      }

      const isPaid = await PaymentsService.hasVerifiedPaidPayment(
        match.internalReference || match.paymentReferenceId,
      );
      if (match.status === "pending_payment" || !isPaid) {
        throw AppError.forbidden("Ticket payment is still pending confirmation. Complete payment to unlock QR.");
      }

      return sendSuccess(res, {
        ticketCode: match.ticketCode,
        qrDataUrl: match.qrDataUrl,
        qrPayload: match.qrPayload,
      });
    } catch (err) {
      next(err);
    }
  }
}
