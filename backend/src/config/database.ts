import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "./env.js";
import { logger } from "./logger.js";
import * as schema from "../database/schema/index.js";

const { Pool } = pg;

const isRemoteDb =
  env.DATABASE_URL.includes("supabase.co") ||
  env.DATABASE_URL.includes("pooler.supabase.com") ||
  env.DATABASE_URL.includes("sslmode=require");

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  min: env.DATABASE_POOL_MIN,
  max: env.DATABASE_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: isRemoteDb ? { rejectUnauthorized: false } : undefined,
});

pool.on("error", (err) => {
  logger.error({ err: err.message }, "Unexpected error on idle database client.");
});

export const db = drizzle(pool, { schema });

let lastDbCheck = 0;
let lastDbStatus = false;
let keepAliveStarted = false;

function ensureKeepAlive() {
  if (keepAliveStarted || process.env.NODE_ENV === "test") return;
  keepAliveStarted = true;
  const timer = setInterval(async () => {
    try {
      await pool.query("SELECT 1");
      lastDbCheck = Date.now();
      lastDbStatus = true;
    } catch {
      lastDbStatus = false;
    }
  }, 45_000);
  if (typeof timer.unref === "function") {
    timer.unref();
  }
}

export async function checkDatabaseConnection(): Promise<boolean> {
  ensureKeepAlive();
  const now = Date.now();
  // Cache connection status for 60s so warm API requests never wait on SELECT 1 roundtrips
  if (now - lastDbCheck < 60_000 && lastDbStatus) {
    return lastDbStatus;
  }
  try {
    await pool.query("SELECT 1");
    lastDbCheck = now;
    lastDbStatus = true;
    return true;
  } catch (err: any) {
    lastDbCheck = now;
    lastDbStatus = false;
    logger.warn({ err: err?.message }, "Database health check failed; using fallback if available.");
    return false;
  }
}

