import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error.js";
import { logger } from "../config/logger.js";
import { sendError } from "../utils/response.js";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const correlationId = (req.headers["x-request-id"] as string) || "corr_" + Date.now();

  if (err instanceof SyntaxError && "body" in err) {
    return sendError(res, "Malformed JSON request payload", 400, "BAD_REQUEST");
  }

  if (err instanceof AppError) {
    logger.warn(
      {
        correlationId,
        path: req.originalUrl,
        code: err.code,
        message: err.message,
        details: err.details,
      },
      "Application error handled",
    );
    return sendError(res, err.message, err.statusCode, err.code, err.details);
  }

  logger.error(
    {
      correlationId,
      path: req.originalUrl,
      error: err.message,
      stack: err.stack,
    },
    "Unhandled internal server error",
  );

  const isProd = process.env.NODE_ENV === "production";
  return sendError(
    res,
    isProd ? "An unexpected error occurred. Please try again." : err.message,
    500,
    "INTERNAL_SERVER_ERROR",
    isProd ? undefined : { stack: err.stack },
  );
}
