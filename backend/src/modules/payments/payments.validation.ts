import { z } from "zod";
import { isSafeRedirectUrl } from "../../middleware/security.middleware.js";

const safeUrl = z
  .string()
  .url()
  .refine(isSafeRedirectUrl, {
    message: "Redirect URL must belong to a trusted HBS origin.",
  });

const finitePositiveAmount = z
  .number({ invalid_type_error: "Amount must be a number." })
  .refine((val) => Number.isFinite(val) && val > 0, {
    message: "Amount must be a finite number greater than zero.",
  });

const paymentMethodEnum = z.enum([
  "moncash",
  "moncash_ussd",
  "natcash",
  "natcash_ussd",
  "carte",
  "kashpaw",
  "all",
  "paypal",
]);

export const createPaymentIntentSchema = z
  .object({
    amount: finitePositiveAmount.optional(),
    currency: z.enum(["USD", "HTG", "EUR"]).optional().default("USD"),
    provider: z.string().trim().min(1).max(40).optional(),
    paymentMethod: paymentMethodEnum.optional().default("moncash"),
    phoneNumber: z.string().trim().max(24).optional(),
    description: z.string().trim().max(300).optional(),
    orderType: z
      .enum(["TICKET", "BOOTH", "SPONSORSHIP", "VIP_EXPERIENCE", "AFTER_PARTY", "WORKSHOP", "B2B_MEETING", "PITCH_SUBMISSION", "PROJECT_DONATION", "GENERAL"])
      .optional()
      .default("TICKET"),
    eventId: z.string().trim().max(120).optional(),
    eventSlug: z.string().trim().max(120).optional(),
    projectId: z.string().trim().max(120).optional(),
    boothNumber: z.string().trim().max(30).optional(),
    experienceId: z.string().trim().max(120).optional(),
    slug: z.string().trim().max(120).optional(),
    tier: z.string().trim().max(80).optional(),
    tierName: z.string().trim().max(80).optional(),
    quantity: z.number().int().min(1).max(10).optional().default(1),
    returnUrl: safeUrl.optional(),
    cancelUrl: safeUrl.optional(),
    retryReferenceId: z.string().trim().min(3).max(120).optional(),
  })
  .strict();

export const retryPaymentSchema = z
  .object({
    referenceId: z.string().trim().min(3).max(120),
    provider: z.string().trim().max(40).optional(),
    paymentMethod: paymentMethodEnum.optional(),
    phoneNumber: z.string().trim().max(24).optional(),
    returnUrl: safeUrl.optional(),
  })
  .strict();

export const verifyPaymentSchema = z
  .object({
    referenceId: z.string().trim().max(120).optional(),
    transactionId: z.union([z.string().trim().max(120), z.number().transform((v) => String(v))]).optional(),
    provider: z.string().trim().max(40).optional().default("PAYM"),
  })
  .strict()
  .refine((data) => Boolean(data.referenceId || data.transactionId), {
    message: "Either referenceId or transactionId must be supplied.",
  });

export const orderStatusParamsSchema = z
  .object({
    referenceId: z.string().trim().min(3).max(120),
  })
  .strict();
