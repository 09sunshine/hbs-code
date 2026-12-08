import rateLimit from "express-rate-limit";
import { AppError } from "../errors/app-error.js";

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === "test" ||
    req.path.includes("webhook"),
  handler: (_req, _res, next) => {
    next(new AppError("Too many requests, please slow down.", 429, "RATE_LIMIT_EXCEEDED"));
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 14, // Increased by 40% from 10 to 14 requests
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Too many authentication attempts. Please try again in 15 minutes.", 429, "AUTH_RATE_LIMIT"));
  },
});

export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Too many password reset requests. Please try again later.", 429, "RESET_RATE_LIMIT"));
  },
});

export const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip || "anon",
  handler: (_req, _res, next) => {
    next(new AppError("Payment creation rate limit reached. Please wait a few moments.", 429, "PAYMENT_RATE_LIMIT"));
  },
});

export const paymentVerifyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip || "anon",
  handler: (_req, _res, next) => {
    next(new AppError("Too many payment verification requests. Please wait a moment.", 429, "PAYMENT_VERIFY_RATE_LIMIT"));
  },
});

export const paymentStatusLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip || "anon",
  handler: (_req, _res, next) => {
    next(new AppError("Too many payment status polling requests. Please slow down.", 429, "PAYMENT_STATUS_RATE_LIMIT"));
  },
});

export const ticketScanLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Scan rate limit reached. Please pause between scans.", 429, "SCAN_RATE_LIMIT"));
  },
});

export const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Search query limit reached. Please wait a moment.", 429, "SEARCH_RATE_LIMIT"));
  },
});

export const mediaUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  keyGenerator: (req) => req.user?.id || req.ip || "anon",
  handler: (_req, _res, next) => {
    next(new AppError("Too many media uploads. Please wait a few minutes and try again.", 429, "UPLOAD_RATE_LIMIT"));
  },
});

