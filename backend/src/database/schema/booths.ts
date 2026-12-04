import { pgTable, text, timestamp, uuid, index, integer, bigint } from "drizzle-orm/pg-core";
import { events } from "./events.js";
import { organizations } from "./organizations.js";
import { users } from "./auth.js";

export const boothTypes = pgTable("booth_types", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(), // "Standard", "Standard Plus", "Premium Corner", "Island Pavilion"
  slug: text("slug").notNull().unique(),
  dimensions: text("dimensions").notNull(), // "3m x 3m", "6m x 3m"
  description: text("description"),
  basePriceHtg: bigint("base_price_htg", { mode: "number" }).notNull(), // exact integer in HTG (e.g. 45000)
  basePriceUsd: bigint("base_price_usd", { mode: "number" }).notNull(), // exact integer in USD cents (e.g. 35000 for $350.00)
  amenities: text("amenities").array(), // Table, 2 chairs, power socket, spotlight, listing
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const eventBooths = pgTable("event_booths", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  boothTypeId: uuid("booth_type_id").notNull().references(() => boothTypes.id),
  boothNumber: text("booth_number").notNull(), // "B-14", "A-01"
  zone: text("zone").default("Main Hall").notNull(),
  status: text("status").default("available").notNull(), // "available", "hold", "reserved", "occupied"
  priceHtg: bigint("price_htg", { mode: "number" }).notNull(),
  priceUsd: bigint("price_usd", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("event_booths_event_idx").on(table.eventId),
  index("event_booths_status_idx").on(table.status),
]);

export const boothReservations = pgTable("booth_reservations", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventBoothId: uuid("event_booth_id").notNull().references(() => eventBooths.id),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  status: text("status").default("hold").notNull(), // "hold", "pending_review", "approved", "confirmed", "rejected", "cancelled"
  holdExpiresAt: timestamp("hold_expires_at"), // 15-minute temporary reservation hold
  amountHtg: bigint("amount_htg", { mode: "number" }).notNull(),
  amountUsd: bigint("amount_usd", { mode: "number" }).notNull(),
  currency: text("currency").default("USD").notNull(), // "HTG" or "USD"
  contractUrl: text("contract_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("booth_res_org_idx").on(table.organizationId),
  index("booth_res_booth_idx").on(table.eventBoothId),
  index("booth_res_status_idx").on(table.status),
]);

export const boothReservationHistory = pgTable("booth_reservation_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  reservationId: uuid("reservation_id").notNull().references(() => boothReservations.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // "HOLD_CREATED", "PAYMENT_INITIATED", "PAYMENT_CONFIRMED", "APPROVED", "REJECTED", "EXPIRED"
  actorId: text("actor_id").references(() => users.id),
  metadata: text("metadata"), // JSON string
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

