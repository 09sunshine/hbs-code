import { Router } from "express";
import { PaymentsController } from "./payments.controller.js";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import {
  paymentLimiter,
  paymentStatusLimiter,
  paymentVerifyLimiter,
} from "../../middleware/rate-limiter.middleware.js";
import { validate } from "../../middleware/validation.middleware.js";
import {
  createPaymentIntentSchema,
  orderStatusParamsSchema,
  retryPaymentSchema,
  verifyPaymentSchema,
} from "./payments.validation.js";

export const paymentsRouter = Router();

// Real-time market currency exchange rate
paymentsRouter.get("/exchange-rate", PaymentsController.getExchangeRate);

// Payment creation, explicit retries & authoritative verification
paymentsRouter.post(
  "/create-intent",
  paymentLimiter,
  optionalAuthenticate,
  validate({ body: createPaymentIntentSchema }),
  PaymentsController.createIntent,
);

paymentsRouter.post(
  "/retry",
  paymentLimiter,
  optionalAuthenticate,
  validate({ body: retryPaymentSchema }),
  PaymentsController.retryPayment,
);

paymentsRouter.post(
  "/verify",
  paymentVerifyLimiter,
  optionalAuthenticate,
  validate({ body: verifyPaymentSchema }),
  PaymentsController.verifyPayment,
);

// Read-only status polling (never creates checkout sessions)
paymentsRouter.get(
  "/status/:referenceId",
  paymentStatusLimiter,
  optionalAuthenticate,
  validate({ params: orderStatusParamsSchema }),
  PaymentsController.getOrderStatus,
);

// Webhook endpoints (HMAC-verified, public server-to-server, exempt from user rate limits)
paymentsRouter.post("/webhook/paym", PaymentsController.handlePaymWebhook);
paymentsRouter.post("/paym/webhook", PaymentsController.handlePaymWebhook);
paymentsRouter.post("/webhook/paypal", PaymentsController.handlePayPalWebhook);

// User dashboard billing queries (authenticated & IDOR protected)
paymentsRouter.get("/my-orders", paymentStatusLimiter, authenticate, PaymentsController.getMyOrders);
paymentsRouter.get("/my-invoices", paymentStatusLimiter, authenticate, PaymentsController.getMyInvoices);
