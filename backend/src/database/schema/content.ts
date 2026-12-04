import { pgTable, text, timestamp, boolean, uuid, index, integer } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

export const interviews = pgTable("interviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(), // "building-with-conviction"
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  category: text("category").default("Founder Conversations").notNull(),
  readTime: text("read_time").default("8 MIN READ").notNull(),
  coverImageUrl: text("cover_image_url").notNull(),
  quoteText: text("quote_text"),
  quoteAuthor: text("quote_author"),
  content: text("content").notNull(), // Markdown or HTML content
  isFeatured: boolean("is_featured").default(false).notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  publishedAt: timestamp("published_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sponsors = pgTable("sponsors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(), // BANQUE NATIONALE, DIGICEL, KREYÒL MARKET, AYITI TECH, CARIBBEAN AIR
  tier: text("tier").default("Official Partner").notNull(),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  orderIndex: integer("order_index").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const galleries = pgTable("galleries", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  year: integer("year").default(2025).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const galleryImages = pgTable("gallery_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  galleryId: uuid("gallery_id").references(() => galleries.id, { onDelete: "cascade" }),
  imageUrl: text("image_url").notNull(),
  caption: text("caption"),
  category: text("category").default("general").notNull(), // event, networking, artisan, booth, meeting, founder
  orderIndex: integer("order_index").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").default("info").notNull(), // info, ticket, reservation, payment, alert
  link: text("link"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("notifs_user_idx").on(table.userId),
  index("notifs_read_idx").on(table.isRead),
]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id),
  action: text("action").notNull(), // "EVENT_CREATED", "EXHIBITOR_APPROVED", "TICKET_REFUNDED", "SECURITY_ALERT"
  entity: text("entity").notNull(), // "event", "booth", "ticket", "user"
  entityId: text("entity_id"),
  details: text("details"), // JSON string
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("audit_action_idx").on(table.action),
  index("audit_created_idx").on(table.createdAt),
]);

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  interest: text("interest").notNull(), // "Attending an event", "Exhibiting my business", "Partnership opportunities", "Press & media"
  message: text("message").notNull(),
  status: text("status").default("new").notNull(), // "new", "in_progress", "resolved"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
});

