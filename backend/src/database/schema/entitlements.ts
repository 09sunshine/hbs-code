import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { events } from "./events.js";

/**
 * Access Entitlements Engine
 * Enforces the non-negotiable HBS business rule:
 * Summit admission is separate from additional paid services.
 * Access depends on granular verified entitlements, not merely account role.
 */
export const entitlements = pgTable("entitlements", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  entitlementType: text("entitlement_type").notNull(), // SUMMIT_ACCESS, B2B_MEETINGS, INVESTOR_LOUNGE, AFTER_PARTY, VIP_EXPERIENCE, WORKSHOP_ACCESS, EXHIBITOR_BOOTH, SPONSOR_PASS, VOLUNTEER_BADGE
  referenceId: text("reference_id").notNull(), // Linked ticketId, bookingId, boothReservationId, sponsorId, etc.
  eventId: uuid("event_id").references(() => events.id),
  status: text("status").default("active").notNull(), // active, expired, revoked
  validFrom: timestamp("valid_from").defaultNow().notNull(),
  validUntil: timestamp("valid_until"),
  metadata: text("metadata"), // JSON configuration string
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("entitlements_user_idx").on(table.userId),
  index("entitlements_type_idx").on(table.entitlementType),
  index("entitlements_event_idx").on(table.eventId),
  index("entitlements_status_idx").on(table.status),
]);
