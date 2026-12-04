import { pgTable, text, timestamp, uuid, index, integer, bigint } from "drizzle-orm/pg-core";
import { events } from "./events.js";
import { users } from "./auth.js";

export const ticketTypes = pgTable("ticket_types", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // "Visitor pass", "VIP Business pass", "Student pass"
  slug: text("slug").notNull(),
  description: text("description"),
  priceHtg: bigint("price_htg", { mode: "number" }).notNull(), // e.g. 3250 HTG
  priceUsd: bigint("price_usd", { mode: "number" }).notNull(), // e.g. 2500 cents ($25.00)
  capacity: integer("capacity").default(1000).notNull(),
  availableCount: integer("available_count").default(1000).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("ticket_types_event_idx").on(table.eventId),
]);

export const ticketOrders = pgTable("ticket_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderNumber: text("order_number").notNull().unique(), // e.g. "ORD-2026-0001"
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  eventId: uuid("event_id").notNull().references(() => events.id),
  totalAmountHtg: bigint("total_amount_htg", { mode: "number" }).notNull(),
  totalAmountUsd: bigint("total_amount_usd", { mode: "number" }).notNull(),
  currency: text("currency").default("USD").notNull(), // "HTG" or "USD"
  quantity: integer("quantity").notNull(),
  status: text("status").default("pending").notNull(), // "pending", "paid", "cancelled", "refunded"
  paymentMethod: text("payment_method"), // "paym_moncash", "paym_natcash", "paym_carte", "paypal"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("ticket_orders_user_idx").on(table.userId),
  index("ticket_orders_event_idx").on(table.eventId),
  index("ticket_orders_status_idx").on(table.status),
]);

export const tickets = pgTable("tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => ticketOrders.id, { onDelete: "cascade" }),
  ticketTypeId: uuid("ticket_type_id").notNull().references(() => ticketTypes.id),
  eventId: uuid("event_id").notNull().references(() => events.id),
  userId: text("user_id").notNull().references(() => users.id),
  ticketCode: text("ticket_code").notNull().unique(), // e.g. "HBS-250184"
  qrPayload: text("qr_payload").notNull().unique(), // HMAC signed string payload
  attendeeName: text("attendee_name").notNull(),
  attendeeEmail: text("attendee_email").notNull(),
  status: text("status").default("active").notNull(), // "active", "used", "cancelled", "refunded"
  redeemedAt: timestamp("redeemed_at"),
  redeemedByStaffId: text("redeemed_by_staff_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("tickets_code_idx").on(table.ticketCode),
  index("tickets_user_idx").on(table.userId),
  index("tickets_event_idx").on(table.eventId),
  index("tickets_status_idx").on(table.status),
]);

export const ticketScans = pgTable("ticket_scans", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketId: uuid("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
  eventId: uuid("event_id").notNull().references(() => events.id),
  scannedByStaffId: text("scanned_by_staff_id").notNull().references(() => users.id),
  result: text("result").notNull(), // "SUCCESS", "DUPLICATE_REDEEMED", "INVALID_EVENT", "REVOKED"
  deviceInfo: text("device_info"),
  ipAddress: text("ip_address"),
  scannedAt: timestamp("scanned_at").defaultNow().notNull(),
}, (table) => [
  index("ticket_scans_ticket_idx").on(table.ticketId),
]);

