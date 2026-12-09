import { db, checkDatabaseConnection } from "../config/database.js";
import {
  paymentOrders,
  paymentTransactions,
  paymentWebhooks,
  ticketOrders,
  tickets,
  boothReservations,
  experienceBookings,
  projectSubmissions,
} from "../database/schema/index.js";
import { eq, or, sql } from "drizzle-orm";
import { logger } from "../config/logger.js";
import { AppError } from "../errors/app-error.js";
import { EntitlementsService } from "./entitlements.service.js";
import { EmailService } from "./email.service.js";
import { LockService } from "./lock.service.js";
import { NormalizedPaymentStatus } from "../integrations/payments/interfaces/payment-gateway.interface.js";

export interface PaymentMetadata {
  previous_references?: string[];
  previous_order_ids?: string[];
  ticketCodes?: string[];
  boothCompositeKey?: string;
  experienceBookingId?: string;
  experienceType?: string;
  experienceTitle?: string;
  eventSlug?: string;
  payerEmail?: string;
  payerName?: string;
  description?: string;
  ussdInstructions?: string;
  isUssd?: boolean;
  [key: string]: any;
}

export interface LedgerOrderRecord {
  id?: string;
  referenceId: string;
  internalReference: string;
  orderNumber: string;
  orderType:
    | "TICKET"
    | "BOOTH"
    | "SPONSORSHIP"
    | "B2B_MEETING"
    | "VIP_EXPERIENCE"
    | "AFTER_PARTY"
    | "WORKSHOP"
    | "PITCH_SUBMISSION"
    | "GENERAL";
  targetId?: string;
  userId: string;
  payerEmail?: string;
  payerPhone?: string;
  amountUsd: number;
  amountUsdCents: number;
  amountHtg: number;
  exchangeRate: number;
  currencyCharged: "HTG" | "USD";
  provider: "PAYM" | "PAYPAL";
  paymentMethod: string;
  status: NormalizedPaymentStatus | "CANCELLED" | "REFUNDED";
  redirectUrl?: string | null;
  providerOrderId?: string;
  providerPaymentId?: string;
  metadata: PaymentMetadata;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

// Authoritative in-memory mirror / offline fallback store
export const paymentOrdersLedger = new Map<string, LedgerOrderRecord>();
export const processedWebhookIds = new Set<string>();
export const usedProviderPaymentIds = new Map<string, string>(); // providerPaymentId -> internalReference

function parseMeta(raw?: string | null): PaymentMetadata {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function normalizeStoredStatus(status?: string | null): NormalizedPaymentStatus | "CANCELLED" | "REFUNDED" {
  const s = (status || "").trim().toUpperCase();
  if (s === "PAID" || s === "COMPLETED") return "PAID";
  if (s === "FAILED") return "FAILED";
  if (s === "CANCELLED" || s === "CANCELED") return "CANCELLED";
  if (s === "REFUNDED") return "REFUNDED";
  return "PENDING";
}

export class PaymentsService {
  /**
   * Persist a new payment order to PostgreSQL + memory mirror.
   */
  static async createOrderRecord(record: LedgerOrderRecord): Promise<LedgerOrderRecord> {
    paymentOrdersLedger.set(record.referenceId, record);
    if (record.internalReference !== record.referenceId) {
      paymentOrdersLedger.set(record.internalReference, record);
    }

    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      try {
        const [inserted] = await db
          .insert(paymentOrders)
          .values({
            referenceId: record.referenceId,
            internalReference: record.internalReference,
            orderNumber: record.orderNumber,
            orderType: record.orderType,
            targetId: record.targetId || null,
            userId: record.userId,
            provider: record.provider,
            paymentMethod: record.paymentMethod,
            amount: record.amountUsdCents,
            amountUsd: record.amountUsdCents,
            amountHtg: Math.round(record.amountHtg),
            currency: record.currencyCharged,
            exchangeRate: String(record.exchangeRate),
            status: "PENDING",
            redirectUrl: record.redirectUrl || null,
            providerOrderId: record.providerOrderId || null,
            providerTransactionId: record.providerOrderId || null,
            payerPhone: record.payerPhone || null,
            payerEmail: record.payerEmail || null,
            metadata: JSON.stringify(record.metadata || {}),
          })
          .returning();

        if (inserted) {
          record.id = inserted.id;
        }
      } catch (err: any) {
        logger.warn({ err: err.message, ref: record.referenceId }, "DB payment_orders insert deferred to memory mirror");
      }
    }

    return record;
  }

  /**
   * Locate a payment order by current referenceId, internalReference, providerOrderId,
   * OR archived `previous_references` / `previous_order_ids` so retries & late callbacks match!
   */
  static async findOrderByAnyIdentifier(params: {
    referenceId?: string;
    transactionId?: string;
  }): Promise<LedgerOrderRecord | null> {
    const { referenceId, transactionId } = params;

    // 1. Search PostgreSQL first when connected (single source of truth)
    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      try {
        const conditions: any[] = [];
        if (referenceId) {
          conditions.push(eq(paymentOrders.referenceId, referenceId));
          conditions.push(eq(paymentOrders.internalReference, referenceId));
          conditions.push(sql`${paymentOrders.metadata} LIKE ${`%${referenceId}%`}`);
        }
        if (transactionId) {
          conditions.push(eq(paymentOrders.providerOrderId, transactionId));
          conditions.push(eq(paymentOrders.providerTransactionId, transactionId));
          conditions.push(sql`${paymentOrders.metadata} LIKE ${`%${transactionId}%`}`);
        }

        if (conditions.length > 0) {
          const rows = await db
            .select()
            .from(paymentOrders)
            .where(or(...conditions))
            .limit(10);

          // Prefer exact referenceId match first before providerOrderId fallback
          const orderedRows = [...rows].sort((a, b) => {
            const aRefExact = referenceId && (a.referenceId === referenceId || a.internalReference === referenceId) ? 0 : 1;
            const bRefExact = referenceId && (b.referenceId === referenceId || b.internalReference === referenceId) ? 0 : 1;
            return aRefExact - bRefExact;
          });

          // Exact validation of metadata arrays to prevent substring false positives
          for (const row of orderedRows) {
            const meta = parseMeta(row.metadata);
            const prevRefs = Array.isArray(meta.previous_references) ? meta.previous_references : [];
            const prevOrdIds = Array.isArray(meta.previous_order_ids) ? meta.previous_order_ids : [];

            const matchesRef =
              referenceId &&
              (row.referenceId === referenceId ||
                row.internalReference === referenceId ||
                prevRefs.includes(referenceId));
            const matchesTx =
              transactionId &&
              (row.providerOrderId === transactionId ||
                row.providerTransactionId === transactionId ||
                prevOrdIds.includes(transactionId));

            if (matchesRef || matchesTx) {
              return {
                id: row.id,
                referenceId: row.referenceId,
                internalReference: row.internalReference || row.referenceId,
                orderNumber: row.orderNumber || row.referenceId,
                orderType: row.orderType as any,
                targetId: row.targetId || undefined,
                userId: row.userId || "guest",
                payerEmail: row.payerEmail || undefined,
                payerPhone: row.payerPhone || undefined,
                amountUsd: Number(((row.amountUsd ?? row.amount) / 100).toFixed(2)),
                amountUsdCents: Number(row.amountUsd ?? row.amount),
                amountHtg: Number(row.amountHtg || 0),
                exchangeRate: Number(row.exchangeRate || 131.25),
                currencyCharged: (row.currency as "HTG" | "USD") || "HTG",
                provider: (row.provider as "PAYM" | "PAYPAL") || "PAYM",
                paymentMethod: row.paymentMethod,
                status: normalizeStoredStatus(row.status),
                redirectUrl: row.redirectUrl,
                providerOrderId: row.providerOrderId || row.providerTransactionId || undefined,
                providerPaymentId: row.providerPaymentId || undefined,
                metadata: meta,
                createdAt: row.createdAt.toISOString(),
                updatedAt: row.updatedAt.toISOString(),
                completedAt: row.paidAt ? row.paidAt.toISOString() : undefined,
              };
            }
          }
        }
      } catch (err: any) {
        logger.warn({ err: err.message }, "DB findOrderByAnyIdentifier lookup fell back to memory");
      }
    }

    // 2. Search in-memory ledger (including archived previous_references & previous_order_ids)
    for (const order of paymentOrdersLedger.values()) {
      const prevRefs = order.metadata?.previous_references || [];
      const prevOrdIds = order.metadata?.previous_order_ids || [];

      if (
        referenceId &&
        (order.referenceId === referenceId ||
          order.internalReference === referenceId ||
          prevRefs.includes(referenceId))
      ) {
        return order;
      }

      if (
        transactionId &&
        (order.providerOrderId === transactionId || prevOrdIds.includes(transactionId))
      ) {
        return order;
      }
    }

    return null;
  }

  /**
   * Archives previous referenceId & providerOrderId when retrying checkout on a PENDING order.
   */
  static async rotateReferenceForRetry(
    existingOrder: LedgerOrderRecord,
    newReferenceId: string,
    newProviderOrderId: string,
    newRedirectUrl: string | null,
    newPaymentMethod?: string,
    extraMetadata?: Partial<PaymentMetadata>,
  ): Promise<LedgerOrderRecord> {
    const prevRefs = new Set<string>(existingOrder.metadata.previous_references || []);
    if (existingOrder.referenceId && existingOrder.referenceId !== newReferenceId) {
      prevRefs.add(existingOrder.referenceId);
    }

    const prevOrdIds = new Set<string>(existingOrder.metadata.previous_order_ids || []);
    if (existingOrder.providerOrderId && existingOrder.providerOrderId !== newProviderOrderId) {
      prevOrdIds.add(existingOrder.providerOrderId);
    }

    const updatedMeta: PaymentMetadata = {
      ...existingOrder.metadata,
      ...extraMetadata,
      previous_references: Array.from(prevRefs),
      previous_order_ids: Array.from(prevOrdIds),
    };

    const updatedOrder: LedgerOrderRecord = {
      ...existingOrder,
      referenceId: newReferenceId,
      providerOrderId: newProviderOrderId,
      redirectUrl: newRedirectUrl,
      paymentMethod: newPaymentMethod || existingOrder.paymentMethod,
      status: "PENDING",
      metadata: updatedMeta,
      updatedAt: new Date().toISOString(),
    };

    paymentOrdersLedger.set(newReferenceId, updatedOrder);
    paymentOrdersLedger.set(existingOrder.internalReference, updatedOrder);

    const isConnected = await checkDatabaseConnection();
    if (isConnected && existingOrder.id) {
      try {
        await db
          .update(paymentOrders)
          .set({
            referenceId: newReferenceId,
            providerOrderId: newProviderOrderId,
            providerTransactionId: newProviderOrderId,
            redirectUrl: newRedirectUrl,
            paymentMethod: updatedOrder.paymentMethod,
            status: "PENDING",
            metadata: JSON.stringify(updatedMeta),
            updatedAt: new Date(),
          })
          .where(eq(paymentOrders.id, existingOrder.id));
      } catch (err: any) {
        logger.warn({ err: err.message, orderId: existingOrder.id }, "Failed updating DB order on retry");
      }
    }

    return updatedOrder;
  }

  /**
   * Authoritatively transitions a payment order status using SELECT ... FOR UPDATE locking,
   * provider_payment_id replay protection, and single-source-of-truth access fulfillment.
   */
  static async applyVerifiedStatusTransition(params: {
    referenceId?: string;
    transactionId?: string;
    targetStatus: NormalizedPaymentStatus;
    providerPaymentId?: string;
    amountVerified?: number;
    payerPhone?: string;
    payerEmail?: string;
    rawPayload?: any;
  }): Promise<{ order: LedgerOrderRecord | null; alreadyPaid: boolean; updated: boolean }> {
    const { referenceId, transactionId, targetStatus, providerPaymentId, amountVerified, payerPhone, payerEmail, rawPayload } =
      params;

    const matchedOrder = await this.findOrderByAnyIdentifier({ referenceId, transactionId });
    if (!matchedOrder) {
      return { order: null, alreadyPaid: false, updated: false };
    }

    const lockKey = `payment:transition:${matchedOrder.internalReference}`;
    const lockToken = await LockService.acquireLock(lockKey, 15);
    if (!lockToken) {
      throw AppError.conflict("Payment status update is already in progress. Please retry in a moment.");
    }

    try {
      // Replay protection: check if providerPaymentId already settled a DIFFERENT payment order
      if (providerPaymentId && targetStatus === "PAID") {
        const existingOwnerRef = usedProviderPaymentIds.get(providerPaymentId);
        if (existingOwnerRef && existingOwnerRef !== matchedOrder.internalReference) {
          throw AppError.conflict("Replay detected: provider_payment_id belongs to another order.", {
            code: "PROVIDER_PAYMENT_REPLAY",
          });
        }
      }

      const isConnected = await checkDatabaseConnection();
      let dbLockedOrder: LedgerOrderRecord = matchedOrder;

      if (isConnected && matchedOrder.id) {
        const txOutcome = await db.transaction(async (tx) => {
          // Row-level lock via SELECT ... FOR UPDATE
          const rows = await tx
            .select()
            .from(paymentOrders)
            .where(eq(paymentOrders.id, matchedOrder.id!))
            .for("update");

          if (rows.length === 0) {
            return { current: matchedOrder, changed: false, alreadyPaid: matchedOrder.status === "PAID" };
          }

          const currentRow = rows[0];
          const currentStatus = normalizeStoredStatus(currentRow.status);

          if (providerPaymentId && targetStatus === "PAID") {
            const conflicting = await tx
              .select({ id: paymentOrders.id, internalReference: paymentOrders.internalReference })
              .from(paymentOrders)
              .where(eq(paymentOrders.providerPaymentId, providerPaymentId))
              .limit(1);

            if (conflicting.length > 0 && conflicting[0].id !== currentRow.id) {
              throw AppError.conflict("Replay detected: provider_payment_id already consumed by another payment.", {
                code: "PROVIDER_PAYMENT_REPLAY",
              });
            }
          }

          // Never downgrade an already PAID order
          if (currentStatus === "PAID") {
            return { current: matchedOrder, changed: false, alreadyPaid: true };
          }

          // Verify positive amount > 0 before marking PAID
          if (targetStatus === "PAID" && (currentRow.amount <= 0 || (amountVerified !== undefined && amountVerified <= 0))) {
            throw AppError.badRequest("Cannot settle payment with non-positive amount.");
          }

          // Only transition to PAID or FAILED (keep PENDING if targetStatus is PENDING)
          if (targetStatus === "PENDING") {
            return { current: matchedOrder, changed: false, alreadyPaid: false };
          }

          const now = new Date();
          await tx
            .update(paymentOrders)
            .set({
              status: targetStatus,
              providerPaymentId: targetStatus === "PAID" && providerPaymentId ? providerPaymentId : currentRow.providerPaymentId,
              providerTransactionId: transactionId || currentRow.providerTransactionId,
              payerPhone: payerPhone || currentRow.payerPhone,
              payerEmail: payerEmail || currentRow.payerEmail,
              paidAt: targetStatus === "PAID" ? now : null,
              updatedAt: now,
            })
            .where(eq(paymentOrders.id, currentRow.id));

          await tx.insert(paymentTransactions).values({
            paymentOrderId: currentRow.id,
            transactionId: transactionId || currentRow.providerOrderId || matchedOrder.referenceId,
            providerTransac: providerPaymentId || null,
            method: currentRow.paymentMethod,
            amount: currentRow.amount,
            currency: currentRow.currency,
            payerPhone: payerPhone || null,
            payerEmail: payerEmail || null,
            status: targetStatus,
            rawPayload: rawPayload ? JSON.stringify(rawPayload) : null,
          });

          if (targetStatus === "PAID" && matchedOrder.targetId) {
            if (matchedOrder.orderType === "TICKET") {
              await tx
                .update(ticketOrders)
                .set({ status: "paid", updatedAt: now })
                .where(eq(ticketOrders.id, matchedOrder.targetId));
              await tx
                .update(tickets)
                .set({ status: "active", updatedAt: now })
                .where(eq(tickets.orderId, matchedOrder.targetId));
            } else if (matchedOrder.orderType === "BOOTH") {
              await tx
                .update(boothReservations)
                .set({ status: "confirmed", updatedAt: now })
                .where(eq(boothReservations.id, matchedOrder.targetId));
            } else if (matchedOrder.orderType === "VIP_EXPERIENCE" || matchedOrder.orderType === "AFTER_PARTY") {
              await tx
                .update(experienceBookings)
                .set({ status: "active" })
                .where(eq(experienceBookings.id, matchedOrder.targetId));
            }
          }

          return { current: matchedOrder, changed: true, alreadyPaid: false };
        });

        if (txOutcome.alreadyPaid) {
          matchedOrder.status = "PAID";
          paymentOrdersLedger.set(matchedOrder.referenceId, matchedOrder);
          paymentOrdersLedger.set(matchedOrder.internalReference, matchedOrder);
          return { order: matchedOrder, alreadyPaid: true, updated: false };
        }

        if (!txOutcome.changed) {
          return { order: matchedOrder, alreadyPaid: false, updated: false };
        }
        dbLockedOrder = txOutcome.current;
      } else {
        // Memory-store transition fallback
        if (matchedOrder.status === "PAID") {
          return { order: matchedOrder, alreadyPaid: true, updated: false };
        }
        if (targetStatus === "PAID" && matchedOrder.amountUsdCents <= 0) {
          throw AppError.badRequest("Cannot settle payment with non-positive amount.");
        }
        if (targetStatus === "PENDING") {
          return { order: matchedOrder, alreadyPaid: false, updated: false };
        }
      }

      // Apply state update in memory mirror
      dbLockedOrder.status = targetStatus;
      dbLockedOrder.updatedAt = new Date().toISOString();
      if (providerPaymentId && targetStatus === "PAID") {
        dbLockedOrder.providerPaymentId = providerPaymentId;
        usedProviderPaymentIds.set(providerPaymentId, dbLockedOrder.internalReference);
      }
      if (targetStatus === "PAID") {
        dbLockedOrder.completedAt = new Date().toISOString();
      }
      paymentOrdersLedger.set(dbLockedOrder.referenceId, dbLockedOrder);
      paymentOrdersLedger.set(dbLockedOrder.internalReference, dbLockedOrder);

      // Unlock access strictly upon authoritative PAID state + amount > 0
      if (targetStatus === "PAID" && dbLockedOrder.amountUsdCents > 0) {
        await this.unlockFulfillmentForPaidOrder(dbLockedOrder);
      }

      return { order: dbLockedOrder, alreadyPaid: false, updated: true };
    } finally {
      await LockService.releaseLock(lockKey, lockToken);
    }
  }

  /**
   * Releases tickets, booth confirmations, experience passes, and discrete entitlements
   * strictly AFTER payment is confirmed PAID with positive amount.
   */
  private static async unlockFulfillmentForPaidOrder(order: LedgerOrderRecord): Promise<void> {
    const entType =
      order.orderType === "BOOTH"
        ? "EXHIBITOR_BOOTH"
        : order.orderType === "SPONSORSHIP"
        ? "SPONSOR_PASS"
        : order.orderType === "VIP_EXPERIENCE"
        ? "VIP_EXPERIENCE"
        : order.orderType === "AFTER_PARTY"
        ? "AFTER_PARTY"
        : order.orderType === "B2B_MEETING"
        ? "B2B_MEETINGS"
        : order.orderType === "WORKSHOP"
        ? "WORKSHOP_ACCESS"
        : order.orderType === "PITCH_SUBMISSION"
        ? "PITCH_SUBMISSION"
        : "SUMMIT_ACCESS";

    await EntitlementsService.grantEntitlement(order.userId, entType, order.referenceId, undefined, {
      internalReference: order.internalReference,
      amountUsd: order.amountUsd,
      orderNumber: order.orderNumber,
    });

    // Activate memory tickets linked to this order & dispatch ticket confirmation email
    if (order.orderType === "TICKET" && Array.isArray(order.metadata.ticketCodes) && order.metadata.ticketCodes.length > 0) {
      const { userTicketsStore } = await import("../modules/tickets/tickets.controller.js");
      let firstTicket: any = null;
      for (const list of userTicketsStore.values()) {
        for (const t of list) {
          if (order.metadata.ticketCodes.includes(t.ticketCode)) {
            if (t.status !== "used") {
              t.status = "active";
            }
            if (!firstTicket) firstTicket = t;
          }
        }
      }
      if (firstTicket && (order.payerEmail || firstTicket.attendeeEmail)) {
        EmailService.sendTicketConfirmation(order.payerEmail || firstTicket.attendeeEmail, {
          attendeeName: firstTicket.attendeeName || "Summit Attendee",
          eventTitle: firstTicket.eventTitle,
          ticketCode: firstTicket.ticketCode,
          dateDisplay: firstTicket.dateDisplay,
          venue: firstTicket.venue,
        }).catch(() => {});
      }
    }

    // Activate memory booth hold to confirmed
    if (order.orderType === "BOOTH" && order.metadata.boothCompositeKey) {
      const { activeBoothHolds } = await import("../modules/booths/booths.controller.js");
      const hold = activeBoothHolds.get(order.metadata.boothCompositeKey);
      if (hold) {
        hold.status = "confirmed";
      }
    }

    // Activate memory experience booking
    if ((order.orderType === "VIP_EXPERIENCE" || order.orderType === "AFTER_PARTY") && order.metadata.experienceBookingId) {
      const { memoryBookingsStore } = await import("../modules/experiences/experiences.controller.js");
      const booking = memoryBookingsStore.get(order.metadata.experienceBookingId);
      if (booking) {
        booking.status = "CONFIRMED";
      }
    }

    // Mark pitch submission paid in PostgreSQL + memory mirror
    if (order.orderType === "PITCH_SUBMISSION") {
      const projectId = order.targetId || order.metadata?.projectId;
      if (projectId) {
        const isConnected = await checkDatabaseConnection();
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(projectId));
        if (isConnected && isUuid) {
          await db
            .update(projectSubmissions)
            .set({
              paymentStatus: "paid",
              submissionFeeUsd: Math.round(order.amountUsd),
              paymentOrderId: order.id || null,
              updatedAt: new Date(),
            })
            .where(eq(projectSubmissions.id, String(projectId)))
            .catch(() => {});
        }
        const { memoryProjectsStore } = await import("../modules/applications/applications.controller.js");
        const memProj = memoryProjectsStore.get(String(projectId));
        if (memProj) {
          memProj.paymentStatus = "paid";
          memProj.submissionFeeUsd = Math.round(order.amountUsd);
        }
      }
    }
  }

  /**
   * Checks whether a verified webhook eventId has already been processed idempotently.
   */
  static async isWebhookDuplicate(provider: "PAYM" | "PAYPAL", eventId: string): Promise<boolean> {
    const dedupKey = `${provider}:${eventId}`;
    if (processedWebhookIds.has(dedupKey)) {
      return true;
    }

    const isConnected = await checkDatabaseConnection();
    if (isConnected && eventId) {
      try {
        const existing = await db
          .select({ id: paymentWebhooks.id })
          .from(paymentWebhooks)
          .where(eq(paymentWebhooks.eventId, dedupKey))
          .limit(1);

        // Only consider duplicate if a previous row was marked isProcessed = true
        if (existing.length > 0) {
          const full = await db
            .select({ isProcessed: paymentWebhooks.isProcessed })
            .from(paymentWebhooks)
            .where(eq(paymentWebhooks.id, existing[0].id))
            .limit(1);
          if (full[0]?.isProcessed) {
            processedWebhookIds.add(dedupKey);
            return true;
          }
        }
      } catch {
        // Fallback to memory
      }
    }
    return false;
  }

  /**
   * Records a webhook audit entry AFTER processing outcome is known.
   */
  static async recordWebhookEvent(params: {
    provider: "PAYM" | "PAYPAL";
    eventId: string;
    eventType: string;
    referenceId?: string;
    transactionId?: string;
    providerStatus?: string;
    rawBody: string;
    signature?: string;
    isVerified: boolean;
    isProcessed?: boolean;
    errorMessage?: string;
  }): Promise<void> {
    const dedupKey = `${params.provider}:${params.eventId}`;
    const processedFlag = params.isProcessed ?? (params.isVerified && !params.errorMessage);

    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      try {
        await db.insert(paymentWebhooks).values({
          provider: params.provider,
          eventId: dedupKey,
          eventType: params.eventType,
          referenceId: params.referenceId || null,
          transactionId: params.transactionId || null,
          providerStatus: params.providerStatus || null,
          rawBody: params.rawBody,
          signature: params.signature || null,
          isVerified: params.isVerified,
          isProcessed: processedFlag,
          errorMessage: params.errorMessage || null,
        });
      } catch (err: any) {
        logger.warn({ err: err.message, dedupKey }, "Webhook audit persistence fell back to memory");
      }
    }

    if (processedFlag) {
      processedWebhookIds.add(dedupKey);
    }
  }

  /**
   * Single source of truth access check: verifies database `payment_orders.status = 'PAID' AND amount > 0`
   * (or verified ledger mirror when offline).
   */
  static async hasVerifiedPaidPayment(referenceOrInternalRef: string): Promise<boolean> {
    if (!referenceOrInternalRef) return false;

    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      try {
        const rows = await db
          .select({ status: paymentOrders.status, amount: paymentOrders.amount })
          .from(paymentOrders)
          .where(
            or(
              eq(paymentOrders.referenceId, referenceOrInternalRef),
              eq(paymentOrders.internalReference, referenceOrInternalRef),
            ),
          )
          .limit(1);

        if (rows.length > 0) {
          return normalizeStoredStatus(rows[0].status) === "PAID" && rows[0].amount > 0;
        }
      } catch (err: any) {
        logger.warn({ err: err.message }, "DB hasVerifiedPaidPayment check fell back to memory");
      }
    }

    const mem = paymentOrdersLedger.get(referenceOrInternalRef);
    return Boolean(mem && mem.status === "PAID" && mem.amountUsdCents > 0);
  }
}
