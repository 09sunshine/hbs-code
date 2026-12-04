import { Router } from "express";
import { z } from "zod";
import { TicketsController } from "./tickets.controller.js";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import { paymentLimiter, paymentStatusLimiter } from "../../middleware/rate-limiter.middleware.js";
import { validate } from "../../middleware/validation.middleware.js";
import { isSafeRedirectUrl } from "../../middleware/security.middleware.js";

const purchaseTicketsSchema = z
  .object({
    eventSlug: z.string().trim().min(1).max(120).optional().default("port-au-prince-2025"),
    ticketTier: z.string().trim().max(80).optional(),
    quantity: z.number().int().min(1).max(10).optional().default(1),
    attendeeName: z.string().trim().max(120).optional(),
    attendeeEmail: z.string().trim().email("Valid attendee email is required."),
    paymentMethod: z
      .enum(["moncash", "moncash_ussd", "natcash", "natcash_ussd", "carte", "kashpaw", "all", "paypal"])
      .optional()
      .default("moncash"),
    phoneNumber: z.string().trim().max(24).optional(),
    currency: z.enum(["USD", "HTG", "EUR"]).optional(),
    returnUrl: z.string().url().refine(isSafeRedirectUrl, {
      message: "returnUrl must belong to a trusted HBS origin.",
    }).optional(),
  })
  .strict();

export const ticketsRouter = Router();

// Purchase ticket can be done by authenticated user or guest during checkout
ticketsRouter.post(
  "/purchase",
  paymentLimiter,
  optionalAuthenticate,
  validate({ body: purchaseTicketsSchema }),
  TicketsController.purchaseTickets,
);

// Get tickets for currently authenticated user (paid-only single source of truth)
ticketsRouter.get("/my-tickets", paymentStatusLimiter, authenticate, TicketsController.getMyTickets);

// Get specific ticket QR
ticketsRouter.get("/:ticketId/qr", paymentStatusLimiter, authenticate, TicketsController.getTicketQR);
