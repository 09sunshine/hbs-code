import { pgTable, text, timestamp, boolean, uuid, index, integer } from "drizzle-orm/pg-core";

export const cities = pgTable("cities", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(), // Port-au-Prince, Cap-Haïtien, Les Cayes, Jacmel, Gonaïves
  slug: text("slug").notNull().unique(),
  department: text("department").notNull(), // Ouest, Nord, Sud, Sud-Est, Artibonite
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const venues = pgTable("venues", {
  id: uuid("id").defaultRandom().primaryKey(),
  cityId: uuid("city_id").notNull().references(() => cities.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // e.g. Karibe Convention Center, Hôtel Roi Henri Christophe
  address: text("address").notNull(), // e.g. Juvenat 7, Pétion-Ville, Haiti
  capacity: integer("capacity").default(3000).notNull(),
  contactPhone: text("contact_phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  cityId: uuid("city_id").notNull().references(() => cities.id),
  venueId: uuid("venue_id").notNull().references(() => venues.id),
  title: text("title").notNull(), // "HBS Port-au-Prince"
  slug: text("slug").notNull().unique(), // "port-au-prince-2025"
  dateDisplay: text("date_display").notNull(), // "18–19 Oct 2025"
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  hoursDisplay: text("hours_display").default("9:00 AM — 6:00 PM").notNull(),
  priceDisplay: text("price_display").default("$25").notNull(),
  exhibitorsDisplay: text("exhibitors_display").default("120+ exhibitors").notNull(),
  visitorsExpected: integer("visitors_expected").default(2500).notNull(),
  liveSessionsCount: integer("live_sessions_count").default(18).notNull(),
  status: text("status").default("Registration open").notNull(), // "Registration open", "Early access", "Coming soon", "Completed", "Draft"
  isPublished: boolean("is_published").default(true).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  coverImageUrl: text("cover_image_url").notNull(),
  leadStory: text("lead_story").default("Two days to discover what Haitian business can become.").notNull(),
  description: text("description").default("Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship business exhibition.").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("events_slug_idx").on(table.slug),
  index("events_city_idx").on(table.cityId),
  index("events_published_idx").on(table.isPublished),
]);

export const eventSchedules = pgTable("event_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  timeSlot: text("time_slot").notNull(), // "09:00", "10:30", "12:00", "15:00", "17:00"
  title: text("title").notNull(), // "Doors open & welcome coffee"
  location: text("location").default("Grand Hall").notNull(),
  dayNumber: integer("day_number").default(1).notNull(),
  orderIndex: integer("order_index").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("schedules_event_idx").on(table.eventId),
]);

export const eventFaqs = pgTable("event_faqs", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  orderIndex: integer("order_index").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

