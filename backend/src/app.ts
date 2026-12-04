import express, { Express, Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import path from "path";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { securityHeaders, corsMiddleware } from "./middleware/security.middleware.js";
import { csrfProtection } from "./middleware/csrf.middleware.js";
import { generalLimiter } from "./middleware/rate-limiter.middleware.js";
import { idempotencyMiddleware } from "./middleware/idempotency.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { apiRouter } from "./routes/index.js";
import { PaymentsController } from "./modules/payments/payments.controller.js";
import { swaggerDocument } from "./docs/swagger.js";
import { AppError } from "./errors/app-error.js";

export const app: Express = express();

// Trust proxy headers from reverse proxy / load balancers
app.set("trust proxy", 1);

// Security Headers
app.use(securityHeaders);

// Explicit CORS with 24h preflight caching
app.use(corsMiddleware);
app.options("*", corsMiddleware);

// Request body and cookie parsers (preserving exact wire rawBody for HMAC webhook verification)
app.use(
  express.json({
    limit: "10mb",
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser(env.COOKIE_SECRET));

// Structured HTTP Request Logging
app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === "/api/v1/health",
    },
  }),
);

// Performance Monitoring: Alert in terminal for any API taking > 300ms
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = performance.now();
  res.on("finish", () => {
    const duration = Math.round(performance.now() - start);
    if (duration > 300) {
      console.warn(
        `\x1b[33m\x1b[1m⚠️  [SLOW API ALERT]\x1b[0m \x1b[31m${req.method} ${req.originalUrl || req.url}\x1b[0m took \x1b[33m\x1b[1m${duration}ms\x1b[0m (> 300ms threshold)`
      );
      logger.warn(
        { method: req.method, url: req.originalUrl || req.url, durationMs: duration },
        "Slow API response (>300ms threshold)",
      );
    }
  });
  next();
});

// Serve local upload assets only in non-production environments
if (env.NODE_ENV !== "production" || env.STORAGE_DRIVER === "local") {
  app.use("/uploads", express.static(path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR)));
}

// Swagger API Documentation (disabled in production unless ENABLE_SWAGGER=true)
if (env.NODE_ENV !== "production" || env.ENABLE_SWAGGER === "true") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// Distributed Rate Limiting
app.use(env.API_PREFIX, generalLimiter);

// Idempotency Middleware for preventing duplicate payments or transactions
app.use(env.API_PREFIX, idempotencyMiddleware);

// CSRF Origin / Referer validation for state mutations
app.use(csrfProtection);

// Mount Master API v1 Router
app.use(env.API_PREFIX, apiRouter);

// Mount root & /api Pay'm webhook alias routes (HMAC verified, rate-limit & CSRF exempt)
app.post("/paym/webhook", PaymentsController.handlePaymWebhook);
app.post("/webhook/paym", PaymentsController.handlePaymWebhook);
app.post("/api/paym/webhook", PaymentsController.handlePaymWebhook);
app.post("/api/webhook/paym", PaymentsController.handlePaymWebhook);

// 404 Route Handler
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(AppError.notFound(`Route '${req.method} ${req.originalUrl}' does not exist on this server.`));
});

// Centralized Error Handler
app.use(errorHandler);
