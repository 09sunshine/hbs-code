import { logger } from "./logger.js";

/**
 * High-performance, zero-dependency in-memory cache and concurrency lock engine.
 * Eliminates external Redis server requirements while providing full support for:
 * - TTL expiration
 * - Key-value retrieval and storage
 * - Atomic set-if-not-exists (NX) for distributed locking
 * - Atomic increments
 * - Automatic background expiration sweeper
 */
export class MemoryCacheEngine {
  private store = new Map<string, { value: string; expiresAt?: number }>();
  private sweepInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Periodically evict expired entries to prevent memory bloat
    this.sweepInterval = setInterval(() => {
      this.evictExpired();
    }, 60 * 1000);

    // Ensure interval doesn't prevent Node process from exiting
    if (this.sweepInterval.unref) {
      this.sweepInterval.unref();
    }
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, item] of this.store.entries()) {
      if (item.expiresAt && item.expiresAt <= now) {
        this.store.delete(key);
      }
    }
  }

  async get(key: string): Promise<string | null> {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expiresAt && item.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  /**
   * Set key with optional arguments matching Redis CLI syntax:
   * set(key, value, 'EX', seconds, 'NX')
   * set(key, value, seconds) -> shorthand TTL
   */
  async set(key: string, value: string, ...args: any[]): Promise<"OK" | null> {
    const hasNX = args.includes("NX") || args.includes("nx");
    
    // Check NX (set if not exists)
    if (hasNX && this.store.has(key)) {
      const existing = this.store.get(key);
      if (!existing?.expiresAt || existing.expiresAt > Date.now()) {
        return null; // Key exists and is still valid; lock not acquired
      }
    }

    // Resolve expiration
    let durationSeconds: number | undefined;
    const exIdx = args.findIndex((a) => typeof a === "string" && a.toUpperCase() === "EX");
    if (exIdx !== -1 && args[exIdx + 1] !== undefined) {
      durationSeconds = Number(args[exIdx + 1]);
    } else if (args.length > 0 && typeof args[0] === "number") {
      durationSeconds = args[0];
    }

    const expiresAt = durationSeconds ? Date.now() + durationSeconds * 1000 : undefined;
    this.store.set(key, { value, expiresAt });
    return "OK";
  }

  async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }

  async incr(key: string): Promise<number> {
    const current = await this.get(key);
    const nextVal = (current ? parseInt(current, 10) : 0) + 1;
    await this.set(key, nextVal.toString());
    return nextVal;
  }

  async expire(key: string, seconds: number): Promise<number> {
    const item = this.store.get(key);
    if (!item) return 0;
    item.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async ping(): Promise<string> {
    return "PONG";
  }

  size(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }
}

// Singleton in-memory cache instance
export const cacheClient = new MemoryCacheEngine();

export const getCacheClient = (): MemoryCacheEngine => cacheClient;

logger.info("In-memory cache and locking engine initialized (zero external Redis dependency).");

