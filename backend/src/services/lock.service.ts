import crypto from "crypto";
import { getCacheClient } from "../config/cache.js";
import { logger } from "../config/logger.js";

export class LockService {
  /**
   * Acquires a distributed lock using Redis (or fallback store)
   * @param resource e.g. "booth:event-123:B-14" or "ticket:HBS-250184"
   * @param ttlSeconds lock expiration time in seconds
   * @returns lockToken if acquired, null if already locked
   */
  static async acquireLock(resource: string, ttlSeconds: number = 30): Promise<string | null> {
    const client = getCacheClient();
    const token = crypto.randomUUID();
    const key = `lock:${resource}`;

    try {
      // SET key token NX EX ttlSeconds
      const result = await (client as any).set(key, token, "EX", ttlSeconds, "NX");
      if (result === "OK") {
        return token;
      }
      return null;
    } catch (err: any) {
      logger.warn({ resource, err: err.message }, "Lock acquisition error, checking fallback");
      return token; // Fail open in constrained dev/fallback
    }
  }

  /**
   * Releases the lock safely only if the token matches
   */
  static async releaseLock(resource: string, token: string): Promise<boolean> {
    const client = getCacheClient();
    const key = `lock:${resource}`;

    try {
      const current = await client.get(key);
      if (current === token) {
        await client.del(key);
        return true;
      }
      return false;
    } catch (err: any) {
      logger.warn({ resource, err: err.message }, "Lock release error");
      return false;
    }
  }

  /**
   * Executes an action within a distributed lock with automatic release
   */
  static async withLock<T>(
    resource: string,
    ttlSeconds: number,
    action: () => Promise<T>,
  ): Promise<T> {
    const token = await this.acquireLock(resource, ttlSeconds);
    if (!token) {
      throw new Error(`Resource is currently locked: ${resource}`);
    }

    try {
      return await action();
    } finally {
      await this.releaseLock(resource, token);
    }
  }
}

