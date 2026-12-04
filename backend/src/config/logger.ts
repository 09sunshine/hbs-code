import pino from "pino";
import { env } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['x-webhook-signature']",
      "body.password",
      "body.currentPassword",
      "body.newPassword",
      "body.creditCard",
      "body.cardNumber",
      "body.cvv",
      "body.client_secret",
      "body.token",
    ],
    remove: true,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

