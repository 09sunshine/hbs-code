import { cacheClient, getCacheClient, MemoryCacheEngine } from "./cache.js";

/**
 * Cache and Concurrency Lock Provider.
 * Re-exports the self-contained in-memory cache engine, completely
 * removing the need for an external Redis server or Redis credentials.
 */
export const redisClient = cacheClient;
export const redis = cacheClient;
export { getCacheClient, MemoryCacheEngine };
export type CacheClient = MemoryCacheEngine;
