import { Router } from "express";
import { z } from "zod";
import { BoothsController } from "./booths.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";
import { paymentLimiter, paymentStatusLimiter } from "../../middleware/rate-limiter.middleware.js";
import { validate } from "../../middleware/validation.middleware.js";
import { isSafeRedirectUrl } from "../../middleware/security.middleware.js";

const reserveBoothSchema = z
  .object({
    eventSlug: z.string().trim().min(1).max(120),
    boothNumber: z.string().trim().min(1).max(30),
    companyName: z.string().trim().max(150).optional(),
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

export const boothsRouter = Router();

boothsRouter.get("/available", BoothsController.getAvailableBooths);

boothsRouter.post(
  "/reserve",
  paymentLimiter,
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  validate({ body: reserveBoothSchema }),
  BoothsController.reserveBooth,
);

boothsRouter.get(
  "/my-reservations",
  paymentStatusLimiter,
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  BoothsController.getMyReservations,
);
