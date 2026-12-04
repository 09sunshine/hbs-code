import { pgTable, text, timestamp, boolean, uuid, index, integer } from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { events } from "./events.js";
import { paymentOrders } from "./payments.js";

export const vipExperiences = pgTable("vip_experiences", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  title: text("title").notNull(), // e.g. "Exclusive Executive Founders Dinner", "Official Summit After-Party", "C-Suite Masterclass"
  slug: text("slug").notNull().unique(),
  type: text("type").default("VIP_EXPERIENCE").notNull(), // VIP_EXPERIENCE, AFTER_PARTY, WORKSHOP, MASTERCLASS
  description: text("description").notNull(),
  venueName: text("venue_name").notNull(),
  address: text("address").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  priceUsd: integer("price_usd").notNull(), // e.g. 150 for $150
  capacity: integer("capacity").default(100).notNull(),
  availableCount: integer("available_count").default(100).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("vip_exp_event_idx").on(table.eventId),
  index("vip_exp_type_idx").on(table.type),
]);

export const experienceBookings = pgTable("experience_bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  experienceId: uuid("experience_id").notNull().references(() => vipExperiences.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  ticketCode: text("ticket_code").notNull().unique(), // e.g. "VIP-25081"
  qrPayload: text("qr_payload").notNull().unique(), // HMAC signed string
  priceUsd: integer("price_usd").notNull(),
  paymentOrderId: uuid("payment_order_id").references(() => paymentOrders.id),
  status: text("status").default("active").notNull(), // active, used, cancelled, refunded
  redeemedAt: timestamp("redeemed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("exp_booking_user_idx").on(table.userId),
  index("exp_booking_exp_idx").on(table.experienceId),
  index("exp_booking_code_idx").on(table.ticketCode),
]);

export const b2bMeetings = pgTable("b2b_meetings", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id),
  requesterUserId: text("requester_user_id").notNull().references(() => users.id),
  targetUserId: text("target_user_id").notNull().references(() => users.id),
  meetingType: text("meeting_type").default("B2B_MATCHMAKING").notNull(), // B2B_MATCHMAKING, INVESTOR_PITCH, EXHIBITOR_BUYER
  topic: text("topic").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  durationMinutes: integer("duration_minutes").default(30).notNull(),
  tableNumber: text("table_number"), // e.g. "Table B-04"
  priceUsd: integer("price_usd").default(0).notNull(), // Optional paid matchmaking fee
  paymentOrderId: uuid("payment_order_id").references(() => paymentOrders.id),
  status: text("status").default("requested").notNull(), // requested, confirmed, rescheduled, cancelled, completed
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("b2b_requester_idx").on(table.requesterUserId),
  index("b2b_target_idx").on(table.targetUserId),
  index("b2b_event_idx").on(table.eventId),
]);
