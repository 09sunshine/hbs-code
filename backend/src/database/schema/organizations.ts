import { pgTable, text, timestamp, boolean, uuid, index, integer } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

export const businessCategories = pgTable("business_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(), // e.g. "Fashion & Lifestyle", "Food & Beverage", "Technology", "Professional Services"
  slug: text("slug").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  legalName: text("legal_name"),
  taxId: text("tax_id"), // NIF / CIF in Haiti
  email: text("email").notNull(),
  phone: text("phone"),
  website: text("website"),
  city: text("city").notNull(), // Port-au-Prince, Cap-Haïtien, etc.
  address: text("address"),
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  bio: text("bio"),
  isVerified: boolean("is_verified").default(false).notNull(),
  status: text("status").default("active").notNull(), // active, suspended, pending
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("orgs_owner_idx").on(table.ownerId),
  index("orgs_city_idx").on(table.city),
  index("orgs_verified_idx").on(table.isVerified),
]);

export const organizationMembers = pgTable("organization_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text("role").default("member").notNull(), // owner, admin, member
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("org_members_user_org_idx").on(table.organizationId, table.userId),
]);

export const exhibitorProfiles = pgTable("exhibitor_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().unique().references(() => organizations.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => businessCategories.id),
  pitch: text("pitch"), // Short tagline (e.g. "Contemporary Haitian craft made for modern living.")
  story: text("story"), // Detailed background story
  foundedYear: integer("founded_year"),
  employeeCount: text("employee_count"),
  instagramUrl: text("instagram_url"),
  facebookUrl: text("facebook_url"),
  linkedinUrl: text("linkedin_url"),
  profileCompletion: integer("profile_completion").default(60).notNull(), // Percentage, e.g. 82
  verificationStatus: text("verification_status").default("pending").notNull(), // pending, verified, rejected
  isPublished: boolean("is_published").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  priceRange: text("price_range"),
  imageUrl: text("image_url"),
  isFeatured: boolean("is_featured").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const exhibitorDocuments = pgTable("exhibitor_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // tax_patent, business_registration, id_card
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  status: text("status").default("pending").notNull(), // pending, approved, rejected
  rejectionReason: text("rejection_reason"),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: text("reviewed_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

