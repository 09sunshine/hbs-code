import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error.js";
import { isOriginAllowed } from "./security.middleware.js";

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  // 1. Safe HTTP methods do not mutate state
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  // 2. Webhooks authenticate via cryptographic HMAC signatures rather than browser sessions
  if (
    req.path.includes("/payments/webhook/") ||
    req.path.includes("/paym/webhook") ||
    req.path.includes("/webhook/paym") ||
    req.path.includes("/webhook/paypal")
  ) {
    return next();
  }

  // 3. Requests with Bearer tokens cannot be forged via CSRF because browsers do not attach custom headers automatically
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return next();
  }

  // 4. Origin / Referer validation for ambient cookie requests
  const origin = req.headers.origin || req.headers.referer;
  if (origin) {
    try {
      const parsedUrl = new URL(origin);
      if (!isOriginAllowed(parsedUrl.origin)) {
        return next(AppError.forbidden("Cross-Site Request Forgery (CSRF) origin verification failed"));
      }
    } catch {
      return next(AppError.forbidden("Malformed Origin / Referer header"));
    }
  }

  next();
}
