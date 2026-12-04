import { db, checkDatabaseConnection } from "../config/database.js";
import { entitlements } from "../database/schema/index.js";
import { eq, and } from "drizzle-orm";
import { logger } from "../config/logger.js";

// In-memory fallback cache for entitlements
export const memoryEntitlementsStore = new Map<string, any[]>();

export class EntitlementsService {
  /**
   * Grant a discrete access entitlement to a user
   */
  static async grantEntitlement(
    userIdOrOptions: string | { userId: string; entitlementType: string; referenceId?: string; eventId?: string; metadata?: Record<string, any> },
    entitlementTypeParam?: string,
    referenceIdParam?: string,
    eventIdParam?: string,
    metadataParam?: Record<string, any>,
  ) {
    let userId: string;
    let entitlementType: string;
    let referenceId: string;
    let eventId: string | undefined;
    let metadata: Record<string, any> | undefined;

    if (typeof userIdOrOptions === "object") {
      userId = userIdOrOptions.userId;
      entitlementType = userIdOrOptions.entitlementType;
      referenceId = userIdOrOptions.referenceId || `REF-${Date.now()}`;
      eventId = userIdOrOptions.eventId;
      metadata = userIdOrOptions.metadata;
    } else {
      userId = userIdOrOptions;
      entitlementType = entitlementTypeParam!;
      referenceId = referenceIdParam || `REF-${Date.now()}`;
      eventId = eventIdParam;
      metadata = metadataParam;
    }

    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const [record] = await db
          .insert(entitlements)
          .values({
            userId,
            entitlementType,
            referenceId,
            eventId: eventId || null,
            status: "active",
            metadata: metadata ? JSON.stringify(metadata) : null,
          })
          .returning();
        logger.info({ userId, entitlementType, referenceId }, "Granted access entitlement");
        return record;
      }
    } catch (err: any) {
      logger.error({ err: err.message, userId, entitlementType }, "Database error granting entitlement. Falling back to memory.");
    }

    // In-memory fallback
    const userEnts = memoryEntitlementsStore.get(userId) || [];
    const newEnt = {
      id: `ent_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      entitlementType,
      referenceId,
      eventId: eventId || null,
      status: "active",
      validFrom: new Date(),
      metadata: metadata ? JSON.stringify(metadata) : null,
      createdAt: new Date(),
    };
    userEnts.push(newEnt);
    memoryEntitlementsStore.set(userId, userEnts);
    return newEnt;
  }

  /**
   * Get all active entitlements for a user
   */
  static async getUserEntitlements(userId: string, eventId?: string) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const conditions = [eq(entitlements.userId, userId), eq(entitlements.status, "active")];
        if (eventId) {
          conditions.push(eq(entitlements.eventId, eventId));
        }
        const dbList = await db
          .select()
          .from(entitlements)
          .where(and(...conditions));
        
        const memList = (memoryEntitlementsStore.get(userId) || []).filter(
          (e) => e.status === "active" && (!eventId || e.eventId === eventId)
        );
        return [...dbList, ...memList];
      }
    } catch (err: any) {
      logger.error({ err: err.message, userId }, "Database error fetching entitlements");
    }

    const userEnts = memoryEntitlementsStore.get(userId) || [];
    return userEnts.filter((e) => e.status === "active" && (!eventId || e.eventId === eventId));
  }

  /**
   * Verify if a user holds a specific entitlement
   */
  static async hasEntitlement(userId: string, entitlementType: string, eventId?: string): Promise<boolean> {
    const list = await this.getUserEntitlements(userId, eventId);
    return list.some((e) => e.entitlementType === entitlementType);
  }
}
