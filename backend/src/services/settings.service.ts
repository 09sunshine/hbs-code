import { eq } from "drizzle-orm";
import { checkDatabaseConnection, db } from "../config/database.js";
import { redisClient } from "../config/redis.js";
import { platformSettings } from "../database/schema/index.js";
import { AppError } from "../errors/app-error.js";

const PITCH_FEE_KEY = "pitch_submission_fee_usd";
const PITCH_FEE_CACHE_KEY = "settings:pitch_fee_usd";
const DEFAULT_PITCH_FEE_USD = 10;

let memoryPitchFeeUsd = DEFAULT_PITCH_FEE_USD;

export class SettingsService {
  static async getPitchFeeUsd(): Promise<number> {
    try {
      const cached = await redisClient.get(PITCH_FEE_CACHE_KEY);
      if (cached !== null) {
        const parsed = Number(cached);
        if (Number.isFinite(parsed) && parsed >= 0) {
          memoryPitchFeeUsd = parsed;
          return parsed;
        }
      }
    } catch {}

    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      try {
        const rows = await db
          .select()
          .from(platformSettings)
          .where(eq(platformSettings.key, PITCH_FEE_KEY))
          .limit(1);
        if (rows.length > 0) {
          const parsed = Number(rows[0].value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            memoryPitchFeeUsd = Math.round(parsed);
            await redisClient.set(PITCH_FEE_CACHE_KEY, String(memoryPitchFeeUsd), "EX", 300).catch(() => {});
            return memoryPitchFeeUsd;
          }
        }
      } catch {}
    }

    return memoryPitchFeeUsd;
  }

  static async setPitchFeeUsd(feeUsd: unknown, actorUserId?: string | null): Promise<number> {
    const parsed = Number(feeUsd);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000) {
      throw AppError.badRequest("Pitch fee must be a valid USD amount between $0 and $10,000.");
    }
    const cleanUsd = Math.round(parsed);
    memoryPitchFeeUsd = cleanUsd;

    const isConnected = await checkDatabaseConnection();
    if (isConnected) {
      await db
        .insert(platformSettings)
        .values({
          key: PITCH_FEE_KEY,
          value: String(cleanUsd),
          description: "Fee in USD required to pitch a project on HBS",
          updatedBy: actorUserId || null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: platformSettings.key,
          set: {
            value: String(cleanUsd),
            updatedBy: actorUserId || null,
            updatedAt: new Date(),
          },
        });
    }

    await redisClient.set(PITCH_FEE_CACHE_KEY, String(cleanUsd), "EX", 300).catch(() => {});
    return cleanUsd;
  }
}
