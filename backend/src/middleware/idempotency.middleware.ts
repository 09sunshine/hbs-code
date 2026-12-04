import { Request, Response, NextFunction } from "express";
import { cacheClient } from "../config/cache.js";

interface IdempotentRecord {
  statusCode: number;
  headers: Record<string, string>;
  body: any;
  timestamp: number;
}

const memoryIdempotencyStore = new Map<string, IdempotentRecord>();

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only apply to state mutations
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }

  const idempotencyKey = (req.headers["idempotency-key"] || req.headers["x-idempotency-key"]) as string;
  if (!idempotencyKey) {
    return next();
  }

  const userId = req.user?.id || req.ip || "anon";
  const compositeKey = `idempotency:${userId}:${idempotencyKey}`;

  // Check in-memory first
  const existing = memoryIdempotencyStore.get(compositeKey);
  if (existing) {
    res.set("X-Cache-Lookup", "HIT-IDEMPOTENT");
    return res.status(existing.statusCode).json(existing.body);
  }

  // Intercept response to cache
  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    // Only cache successful or client error responses, not 500 server crashes
    if (res.statusCode < 500) {
      memoryIdempotencyStore.set(compositeKey, {
        statusCode: res.statusCode,
        headers: {},
        body,
        timestamp: Date.now(),
      });

      // Cleanup memory store after 15 minutes
      setTimeout(() => {
        memoryIdempotencyStore.delete(compositeKey);
      }, 15 * 60 * 1000);

      // Also persist to cache
      try {
        cacheClient.set(compositeKey, JSON.stringify({ statusCode: res.statusCode, body }), 900).catch(() => {});
      } catch {
        // Ignore cache error
      }
    }
    return originalJson(body);
  };

  next();
}

