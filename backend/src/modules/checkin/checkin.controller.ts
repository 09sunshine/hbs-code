import { Request, Response, NextFunction } from "express";
import { QRService } from "../../services/qr.service.js";
import { LockService } from "../../services/lock.service.js";
import { PaymentsService } from "../../services/payments.service.js";
import { userTicketsStore } from "../tickets/tickets.controller.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";

// Check-in audit ledger
const scanHistory = new Map<string, { redeemedAt: string; redeemedByStaff: string }>();

export class CheckInController {
  static async verifyTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, ticketCode } = req.body;

      if (!token && !ticketCode) {
        throw AppError.badRequest("Either token or ticketCode is required for verification.");
      }

      let payload;
      let effectiveCode = ticketCode;

      if (token) {
        const qrCheck = QRService.verifyTicketQR(token);
        if (!qrCheck.valid || !qrCheck.payload) {
          throw AppError.badRequest("Invalid or counterfeit QR ticket signature.", { code: "FORGED_SIGNATURE" });
        }
        payload = qrCheck.payload;
        effectiveCode = payload.ticketCode;
      }

      // Check redemption history
      const existingRedemption = scanHistory.get(effectiveCode);
      const isRedeemed = Boolean(existingRedemption);

      // Find in tickets store
      const allTickets = Array.from(userTicketsStore.values()).flat();
      const match = allTickets.find((t) => t.ticketCode === effectiveCode);

      if (match) {
        const isPaid = await PaymentsService.hasVerifiedPaidPayment(
          match.internalReference || match.paymentReferenceId,
        );
        if (match.status === "pending_payment" || !isPaid) {
          throw new AppError(
            "Ticket payment is still PENDING. Payment must be verified before check-in.",
            403,
            "PAYMENT_PENDING",
          );
        }
      }

      return sendSuccess(res, {
        valid: !isRedeemed,
        isRedeemed,
        ticketCode: effectiveCode,
        attendeeName: match?.attendeeName || payload?.attendeeEmail || "Guest Attendee",
        attendeeEmail: match?.attendeeEmail || payload?.attendeeEmail,
        eventTitle: match?.eventTitle || "HBS Summit",
        dateDisplay: match?.dateDisplay || "18–19 Oct 2025",
        venue: match?.venue || "Karibe Convention Center",
        redeemedAt: existingRedemption?.redeemedAt,
        redeemedBy: existingRedemption?.redeemedByStaff,
      });
    } catch (err) {
      next(err);
    }
  }

  static async redeemTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, ticketCode } = req.body;

      if (!token && !ticketCode) {
        throw AppError.badRequest("Either token or ticketCode is required to redeem ticket.");
      }

      let effectiveCode = ticketCode;

      if (token) {
        const qrCheck = QRService.verifyTicketQR(token);
        if (!qrCheck.valid || !qrCheck.payload) {
          throw AppError.badRequest("Invalid QR ticket token signature.", { code: "FORGED_SIGNATURE" });
        }
        effectiveCode = qrCheck.payload.ticketCode;
      }

      const lockKey = `checkin:${effectiveCode}`;

      // Acquire distributed lock to prevent simultaneous duplicate scan redemption
      const lockToken = await LockService.acquireLock(lockKey, 10);
      if (!lockToken) {
        throw AppError.conflict("Ticket scan is already being processed concurrently.");
      }

      try {
        const allTickets = Array.from(userTicketsStore.values()).flat();
        const match = allTickets.find((t) => t.ticketCode === effectiveCode);
        if (match) {
          const isPaid = await PaymentsService.hasVerifiedPaidPayment(
            match.internalReference || match.paymentReferenceId,
          );
          if (match.status === "pending_payment" || !isPaid) {
            throw new AppError(
              "Cannot redeem unpaid ticket. Payment is still PENDING.",
              403,
              "PAYMENT_PENDING",
            );
          }
        }

        const existing = scanHistory.get(effectiveCode);
        if (existing) {
          throw AppError.conflict(
            `Ticket ${effectiveCode} has already been redeemed at ${existing.redeemedAt} by ${existing.redeemedByStaff}.`,
            { code: "ALREADY_REDEEMED", redeemedAt: existing.redeemedAt },
          );
        }

        const staffName = req.user?.name || "Staff Member";
        const redemptionRecord = {
          redeemedAt: new Date().toISOString(),
          redeemedByStaff: staffName,
        };

        scanHistory.set(effectiveCode, redemptionRecord);

        // Update ticket status in store
        for (const list of userTicketsStore.values()) {
          const t = list.find((item) => item.ticketCode === effectiveCode);
          if (t) {
            t.status = "used";
            break;
          }
        }

        return sendSuccess(
          res,
          {
            ticketCode: effectiveCode,
            status: "USED",
            ...redemptionRecord,
          },
          "Ticket check-in successful. Welcome to HBS!",
        );
      } finally {
        await LockService.releaseLock(lockKey, lockToken);
      }
    } catch (err) {
      next(err);
    }
  }
}

