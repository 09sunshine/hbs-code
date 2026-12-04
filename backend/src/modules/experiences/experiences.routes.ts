import { Router } from "express";
import { z } from "zod";
import { ExperiencesController } from "./experiences.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { paymentLimiter, paymentStatusLimiter } from "../../middleware/rate-limiter.middleware.js";
import { validate } from "../../middleware/validation.middleware.js";
import { isSafeRedirectUrl } from "../../middleware/security.middleware.js";

const bookExperienceSchema = z
  .object({
    experienceId: z.string().trim().min(1).max(120),
    paymentMethod: z
      .enum(["moncash", "moncash_ussd", "natcash", "natcash_ussd", "carte", "kashpaw", "all", "paypal"])
      .optional()
      .default("moncash"),
    phoneNumber: z.string().trim().max(24).optional(),
    attendeeName: z.string().trim().max(120).optional(),
    attendeeEmail: z.string().trim().email().optional(),
    quantity: z.number().int().min(1).max(10).optional().default(1),
    returnUrl: z.string().url().refine(isSafeRedirectUrl, {
      message: "returnUrl must belong to a trusted HBS origin.",
    }).optional(),
  })
  .strict();

export const experiencesRouter = Router();

// VIP Experiences, After-Parties & Masterclasses
experiencesRouter.get("/", ExperiencesController.getExperiences);
experiencesRouter.post(
  "/book",
  paymentLimiter,
  authenticate,
  validate({ body: bookExperienceSchema }),
  ExperiencesController.bookExperience,
);
experiencesRouter.get("/my-bookings", paymentStatusLimiter, authenticate, ExperiencesController.getMyBookings);

// B2B Matchmaking & Meetings
experiencesRouter.post("/b2b/request", authenticate, ExperiencesController.requestB2BMeeting);
experiencesRouter.get("/b2b/my-meetings", authenticate, ExperiencesController.getMyB2BMeetings);
