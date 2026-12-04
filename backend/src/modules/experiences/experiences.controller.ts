import { Request, Response, NextFunction } from "express";
import { db, checkDatabaseConnection } from "../../config/database.js";
import {
  vipExperiences,
  experienceBookings,
  b2bMeetings,
  events,
} from "../../database/schema/index.js";
import { eq, desc } from "drizzle-orm";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { QRService } from "../../services/qr.service.js";
import { EntitlementsService } from "../../services/entitlements.service.js";
import { CurrencyService } from "../../services/currency.service.js";
import { PaymentsService } from "../../services/payments.service.js";
import {
  PaymGateway,
  generatePaymReferenceId,
  normalizeHaitianPhone,
  normalizePaymentProvider,
} from "../../integrations/payments/paym/paym.gateway.js";
import { PayPalGateway } from "../../integrations/payments/paypal/paypal.gateway.js";
import { redisClient } from "../../config/redis.js";
import { logger } from "../../config/logger.js";

export const memoryExperiencesStore = new Map<string, any>();
export const memoryBookingsStore = new Map<string, any>();
export const memoryB2BStore = new Map<string, any>();

// Default VIP experiences
const DEFAULT_EXPERIENCES = [
  {
    id: "exp_vip_dinner_paup",
    title: "Executive Founders & Investors Dinner",
    slug: "executive-founders-investors-dinner",
    type: "VIP_EXPERIENCE",
    description: "Exclusive evening dinner connecting high-growth Haitian founders with Caribbean and diaspora angel investors.",
    venueName: "Asu Rooftop Lounge / Karibe Hotel",
    address: "Juvenat 7, Pétion-Ville, Haiti",
    priceUsd: 150,
    capacity: 60,
    availableCount: 48,
    scheduledAt: new Date(Date.now() + 86400000 * 30),
    isActive: true,
  },
  {
    id: "exp_after_party_paup",
    title: "Official HBS Summit After-Party & Celebration",
    slug: "official-hbs-summit-after-party",
    type: "AFTER_PARTY",
    description: "The premier networking gala featuring Haitian live music, signature cocktails, and high-energy networking.",
    venueName: "El Rancho Garden Terrace",
    address: "Avenue Panamericaine, Pétion-Ville, Haiti",
    priceUsd: 65,
    capacity: 250,
    availableCount: 210,
    scheduledAt: new Date(Date.now() + 86400000 * 31),
    isActive: true,
  },
  {
    id: "exp_masterclass_cap",
    title: "National Export & Logistics Masterclass",
    slug: "national-export-logistics-masterclass",
    type: "MASTERCLASS",
    description: "Intensive 3-hour masterclass on shipping logistics, customs compliance, and exporting Haitian goods to US and EU markets.",
    venueName: "Hôtel Roi Henri Christophe",
    address: "Rue 24 B, Cap-Haïtien, Haiti",
    priceUsd: 85,
    capacity: 40,
    availableCount: 32,
    scheduledAt: new Date(Date.now() + 86400000 * 45),
    isActive: true,
  },
];

export class ExperiencesController {
  /**
   * List all active VIP experiences, dinners, and after-parties
   */
  static async getExperiences(_req: Request, res: Response, next: NextFunction) {
    try {
      const cacheKey = "experiences:list";
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return sendSuccess(res, JSON.parse(cached));
      }

      const isConnected = await checkDatabaseConnection();
      let experiencesList: any[] = [];
      if (isConnected) {
        experiencesList = await db
          .select()
          .from(vipExperiences)
          .where(eq(vipExperiences.isActive, true))
          .orderBy(desc(vipExperiences.createdAt));
      }
      if (experiencesList.length === 0) {
        experiencesList = DEFAULT_EXPERIENCES;
      }
      await redisClient.set(cacheKey, JSON.stringify(experiencesList), "EX", 60);
      return sendSuccess(res, experiencesList);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Book a VIP Experience or After-Party pass.
   * Strictly creates a PENDING booking + payment session; unlocks entitlement ONLY after payment is verified PAID.
   */
  static async bookExperience(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required to book VIP passes.");

      const {
        experienceId,
        paymentMethod = "moncash",
        phoneNumber,
        attendeeName,
        attendeeEmail,
        quantity = 1,
        returnUrl,
      } = req.body;
      if (!experienceId) throw AppError.badRequest("Experience ID is required.");

      const validatedQty = Math.max(1, Math.min(10, Math.floor(Number(quantity) || 1)));

      const isConnected = await checkDatabaseConnection();
      let exp: any = DEFAULT_EXPERIENCES.find((e) => e.id === experienceId || e.slug === experienceId);

      const isInputUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(experienceId);
      if (isConnected && isInputUuid) {
        try {
          const [dbExp] = await db.select().from(vipExperiences).where(eq(vipExperiences.id, experienceId)).limit(1);
          if (dbExp) exp = dbExp;
        } catch {
          // fallback to memory
        }
      } else if (isConnected) {
        try {
          const [dbExp] = await db.select().from(vipExperiences).where(eq(vipExperiences.slug, experienceId)).limit(1);
          if (dbExp) exp = dbExp;
        } catch {
          // fallback to memory
        }
      }

      if (!exp) throw AppError.notFound("VIP Experience not found.");

      const totalUsd = Number((exp.priceUsd * validatedQty).toFixed(2));
      const conversion = await CurrencyService.convertUsdToHtg(totalUsd);
      const provider = normalizePaymentProvider(undefined, paymentMethod);
      const isHtgCharged =
        provider === "PAYM" &&
        ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(paymentMethod.toLowerCase());
      const chargeCurrency: "HTG" | "USD" = isHtgCharged ? "HTG" : "USD";
      const amountToCharge = isHtgCharged ? conversion.amountHtg : totalUsd;

      const initialReferenceId = generatePaymReferenceId("CMD-EXP");
      const internalReference = generatePaymReferenceId("INT-EXP");
      const orderNumber = `EXP-${Date.now().toString().slice(-6)}`;

      let paymentResult;
      if (provider === "PAYPAL") {
        const paypal = new PayPalGateway();
        paymentResult = await paypal.createPaymentIntent({
          amount: totalUsd,
          currency: "USD",
          referenceId: initialReferenceId,
          paymentMethod: "paypal",
          customerEmail: attendeeEmail || req.user?.email,
          returnUrl,
          description: `${exp.title} (${validatedQty}x)`,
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
          description: `${exp.title} (${orderNumber})`,
        });
      }

      const activeReferenceId = paymentResult.referenceId || initialReferenceId;
      const previousRefs = paymentResult.previousReferenceId ? [paymentResult.previousReferenceId] : [];

      const ticketCode = `VIP-${Math.floor(10000 + Math.random() * 90000)}`;
      const qrAttendeeEmail = attendeeEmail || req.user?.email || "attendee@hbs.ht";
      const { token: qrPayload, qrDataUrl } = await QRService.generateTicketQR({
        ticketCode,
        eventId: exp.eventId || exp.id,
        attendeeEmail: qrAttendeeEmail,
      });

      let bookingRecord: any;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(exp.id);
      if (isConnected && isUuid) {
        try {
          const [inserted] = await db
            .insert(experienceBookings)
            .values({
              experienceId: exp.id,
              userId,
              ticketCode,
              qrPayload,
              priceUsd: totalUsd,
              status: "pending_payment",
            })
            .returning();
          bookingRecord = inserted;
        } catch (dbErr) {
          logger.warn({ err: dbErr }, "Database insert for experience booking failed, falling back to memory");
        }
      }

      if (!bookingRecord) {
        bookingRecord = {
          id: `bk_${Date.now()}`,
          experienceId: exp.id,
          userId,
          ticketCode,
          qrPayload,
          priceUsd: totalUsd,
          status: "pending_payment",
          createdAt: new Date(),
        };
      }

      const enrichedBooking = {
        ...bookingRecord,
        bookingReference: ticketCode,
        qrDataUrl,
        attendeeName: attendeeName || req.user?.name || "VIP Guest",
        attendeeEmail: qrAttendeeEmail,
        experienceTitle: exp.title,
        experienceType: exp.type,
        paymentReferenceId: activeReferenceId,
        internalReference,
        status: "PENDING",
      };

      memoryBookingsStore.set(bookingRecord.id, enrichedBooking);

      await PaymentsService.createOrderRecord({
        referenceId: activeReferenceId,
        internalReference,
        orderNumber,
        orderType: exp.type === "AFTER_PARTY" ? "AFTER_PARTY" : "VIP_EXPERIENCE",
        targetId: isUuid && bookingRecord.id?.includes("-") ? bookingRecord.id : undefined,
        userId,
        payerEmail: qrAttendeeEmail,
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
          experienceBookingId: bookingRecord.id,
          experienceType: exp.type,
          experienceTitle: exp.title,
          description: `${exp.title} (${validatedQty}x)`,
          isUssd: paymentResult.isUssd,
          ussdInstructions: paymentResult.ussdInstructions,
        },
        createdAt: new Date().toISOString(),
      });

      return sendSuccess(
        res,
        {
          bookingReference: ticketCode,
          referenceId: activeReferenceId,
          internalReference,
          orderNumber,
          status: "PENDING",
          amountUsd: totalUsd,
          amountHtg: conversion.amountHtg,
          currencyCharged: chargeCurrency,
          experienceTitle: exp.title,
          attendeeName: enrichedBooking.attendeeName,
          attendeeEmail: qrAttendeeEmail,
          payment: paymentResult,
        },
        "VIP reservation initialized. Complete payment to unlock your VIP pass.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get user's booked VIP passes & tickets.
   * Only confirmed (PAID) bookings expose QR codes and active pass status.
   */
  static async getMyBookings(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required.");

      const memList: any[] = [];
      for (const b of memoryBookingsStore.values()) {
        if (b.userId === userId) {
          const isPaid =
            b.status === "CONFIRMED" ||
            b.status === "active" ||
            (await PaymentsService.hasVerifiedPaidPayment(b.internalReference || b.paymentReferenceId));
          if (isPaid) {
            memList.push({ ...b, status: "CONFIRMED" });
          }
        }
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        try {
          const list = await db
            .select({
              id: experienceBookings.id,
              ticketCode: experienceBookings.ticketCode,
              qrPayload: experienceBookings.qrPayload,
              priceUsd: experienceBookings.priceUsd,
              status: experienceBookings.status,
              createdAt: experienceBookings.createdAt,
              experienceTitle: vipExperiences.title,
              experienceType: vipExperiences.type,
              venueName: vipExperiences.venueName,
              scheduledAt: vipExperiences.scheduledAt,
            })
            .from(experienceBookings)
            .innerJoin(vipExperiences, eq(experienceBookings.experienceId, vipExperiences.id))
            .where(eq(experienceBookings.userId, userId))
            .orderBy(desc(experienceBookings.createdAt));

          const paidDbList = list.filter((b) => b.status === "active" || b.status === "CONFIRMED");
          return sendSuccess(res, [...paidDbList, ...memList]);
        } catch {
          // fallback to memory
        }
      }

      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // B2B MATCHMAKING & MEETINGS
  // ==========================================
  static async requestB2BMeeting(req: Request, res: Response, next: NextFunction) {
    try {
      const requesterUserId = req.user?.id;
      if (!requesterUserId) throw AppError.unauthorized("Authentication required to request B2B meetings.");

      const {
        targetUserId,
        counterpartId,
        counterpartName,
        meetingLocation,
        eventId,
        topic,
        scheduledAt,
        scheduledTime,
        meetingType = "B2B_MATCHMAKING",
        notes,
      } = req.body;

      const meetingTopic = topic || notes || "B2B Deal Lounge Meeting";
      const scheduledDateTime = scheduledAt ? new Date(scheduledAt) : new Date();

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected && eventId) {
        try {
          const [inserted] = await db
            .insert(b2bMeetings)
            .values({
              eventId,
              requesterUserId,
              targetUserId: targetUserId || counterpartId || requesterUserId,
              meetingType,
              topic: meetingTopic,
              scheduledAt: scheduledDateTime,
              tableNumber: meetingLocation || `Table ${String.fromCharCode(65 + Math.floor(Math.random() * 6))}-${Math.floor(1 + Math.random() * 12)}`,
              priceUsd: 0,
              status: "confirmed",
              notes,
            })
            .returning();
          record = inserted;
        } catch (dbErr) {
          logger.warn({ err: dbErr }, "Database insert for B2B meeting failed, falling back to memory");
        }
      }

      if (!record) {
        record = {
          id: `b2b_${Date.now()}`,
          eventId,
          requesterUserId,
          targetUserId: targetUserId || counterpartId || requesterUserId,
          meetingType,
          topic: meetingTopic,
          scheduledAt: scheduledDateTime,
          tableNumber: meetingLocation || `Table B-04`,
          priceUsd: 0,
          status: "confirmed",
          notes,
          createdAt: new Date(),
        };
      }

      const enrichedRecord = {
        ...record,
        counterpartId: counterpartId || targetUserId,
        counterpartName: counterpartName || "Exhibitor Partner",
        status: "CONFIRMED",
      };

      memoryB2BStore.set(record.id, enrichedRecord);

      await EntitlementsService.grantEntitlement(
        requesterUserId,
        "B2B_MEETINGS",
        record.id,
        eventId,
        { topic: meetingTopic, tableNumber: record.tableNumber }
      );

      return sendSuccess(res, enrichedRecord, "B2B Meeting request sent. The meeting concierge will confirm the schedule.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async getMyB2BMeetings(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required.");

      const memList = Array.from(memoryB2BStore.values()).filter(
        (m) => m.requesterUserId === userId || m.targetUserId === userId
      );

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        try {
          const list = await db
            .select()
            .from(b2bMeetings)
            .where(eq(b2bMeetings.requesterUserId, userId))
            .orderBy(desc(b2bMeetings.createdAt));
          return sendSuccess(res, [...list, ...memList]);
        } catch (dbErr) {
          // fallback to memory
        }
      }

      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }
}
