import { pgTable, text, timestamp, boolean, uuid, index, integer } from "drizzle-orm/pg-core";
import { users } from "./auth.js";
import { events, eventSchedules } from "./events.js";
import { paymentOrders } from "./payments.js";

export const speakerApplications = pgTable("speaker_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  country: text("country").default("Haiti").notNull(),
  city: text("city").notNull(),
  organization: text("organization").notNull(),
  position: text("position").notNull(),
  biography: text("biography").notNull(),
  expertise: text("expertise").notNull(),
  proposedTopic: text("proposed_topic").notNull(),
  presentationSummary: text("presentation_summary").notNull(),
  preferredCities: text("preferred_cities").array(), // Port-au-Prince, Cap-Haïtien, etc.
  speakingFormat: text("speaking_format").default("keynote").notNull(), // keynote, panel, workshop, fireside
  cvPortfolioUrl: text("cv_portfolio_url"),
  photoUrl: text("photo_url"),
  linkedinUrl: text("linkedin_url"),
  availability: text("availability"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, shortlisted, approved, rejected, assigned
  assignedEventId: uuid("assigned_event_id").references(() => events.id),
  assignedSessionId: uuid("assigned_session_id").references(() => eventSchedules.id),
  adminNotes: text("admin_notes"),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("speaker_app_email_idx").on(table.email),
  index("speaker_app_status_idx").on(table.status),
  index("speaker_app_pub_idx").on(table.isPublished),
]);

export const partnerApplications = pgTable("partner_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  organizationName: text("organization_name").notNull(),
  organizationType: text("organization_type").default("corporate").notNull(), // corporate, government, ngo, university, media, chamber_of_commerce
  websiteUrl: text("website_url"),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  description: text("description").notNull(),
  partnershipObjectives: text("partnership_objectives").notNull(),
  proposedContribution: text("proposed_contribution").notNull(),
  preferredCities: text("preferred_cities").array(),
  logoUrl: text("logo_url"),
  documentsUrl: text("documents_url"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, more_info_needed, approved, rejected
  adminNotes: text("admin_notes"),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("partner_app_status_idx").on(table.status),
  index("partner_app_email_idx").on(table.email),
]);

export const sponsorshipPackages = pgTable("sponsorship_packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  tier: text("tier").notNull().unique(), // TITLE_SPONSOR, PLATINUM, GOLD, SILVER, BRONZE, CITY, YOUTH, INNOVATION
  name: text("name").notNull(),
  priceUsd: integer("price_usd").notNull(), // Exact USD price
  description: text("description").notNull(),
  benefits: text("benefits").array(),
  capacity: integer("capacity").default(10).notNull(),
  availableCount: integer("available_count").default(10).notNull(),
  orderIndex: integer("order_index").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sponsorshipApplications = pgTable("sponsorship_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  packageId: uuid("package_id").references(() => sponsorshipPackages.id),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  tierName: text("tier_name").notNull(),
  customProposalRequested: boolean("custom_proposal_requested").default(false).notNull(),
  budgetUsd: integer("budget_usd"),
  brandingAssetsUrl: text("branding_assets_url"),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, approved, rejected, payment_pending, paid
  adminNotes: text("admin_notes"),
  isPublished: boolean("is_published").default(false).notNull(),
  paymentOrderId: uuid("payment_order_id").references(() => paymentOrders.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("sponsor_app_status_idx").on(table.status),
  index("sponsor_app_email_idx").on(table.email),
]);

export const volunteerApplications = pgTable("volunteer_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  cityOfResidence: text("city_of_residence").notNull(),
  preferredCity: text("preferred_city").notNull(),
  skills: text("skills").notNull(),
  experience: text("experience").notNull(),
  languages: text("languages").array(), // en, fr, ht, es
  preferredRoles: text("preferred_roles").array(), // coordination, reception, checkin, exhibitor_support, speaker_assistance, logistics, media, tech
  availability: text("availability").notNull(),
  motivation: text("motivation").notNull(),
  biography: text("biography"),
  cvUrl: text("cv_url"),
  photoUrl: text("photo_url"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, approved, rejected
  assignedCity: text("assigned_city"),
  assignedRole: text("assigned_role"),
  assignedShift: text("assigned_shift"),
  instructions: text("instructions"),
  attendanceStatus: text("attendance_status").default("registered").notNull(), // registered, checked_in, completed, no_show
  adminNotes: text("admin_notes"),
  orderIndex: integer("order_index").default(0).notNull(),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("volunteer_app_status_idx").on(table.status),
  index("volunteer_app_email_idx").on(table.email),
  index("volunteer_app_city_idx").on(table.preferredCity),
]);

export const projectSubmissions = pgTable("project_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  projectName: text("project_name").notNull(),
  founderName: text("founder_name").notNull(),
  founderEmail: text("founder_email").notNull(),
  founderPhone: text("founder_phone").notNull(),
  companyName: text("company_name"),
  industry: text("industry").notNull(), // Tech, Agriculture, Logistics, Energy, Fashion, etc.
  city: text("city").notNull(),
  businessDescription: text("business_description").notNull(),
  problem: text("problem").notNull(),
  proposedSolution: text("proposed_solution").notNull(),
  targetMarket: text("target_market").notNull(),
  revenueModel: text("revenue_model").notNull(),
  developmentStage: text("development_stage").default("mvp").notNull(), // idea, mvp, early_traction, scaling, profitable
  achievements: text("achievements"),
  teamSummary: text("team_summary"),
  investmentRequestedUsd: integer("investment_requested_usd").notNull(),
  useOfFunds: text("use_of_funds").notNull(),
  financingPreference: text("financing_preference").default("equity").notNull(), // equity, debt, convertible, grant
  submissionFeeUsd: integer("submission_fee_usd").default(10).notNull(),
  paymentStatus: text("payment_status").default("pending").notNull(), // pending, paid, waived, failed
  paymentOrderId: uuid("payment_order_id").references(() => paymentOrders.id),
  pitchDeckUrl: text("pitch_deck_url"),
  businessPlanUrl: text("business_plan_url"),
  financialProjectionsUrl: text("financial_projections_url"),
  videoUrl: text("video_url"),
  imageUrl: text("image_url"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, scored, shortlisted, approved, rejected
  isPublished: boolean("is_published").default(false).notNull(),
  score: integer("score"), // 0 - 100
  evaluatorNotes: text("evaluator_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("project_sub_status_idx").on(table.status),
  index("project_sub_user_idx").on(table.userId),
]);

export const investorProfiles = pgTable("investor_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  organizationName: text("organization_name").notNull(),
  investorType: text("investor_type").default("Angel").notNull(), // Angel, Venture Capital, Private Equity, Family Office, DFI
  investmentStages: text("investment_stages").array(), // Seed, Early Stage, Series A, Growth
  preferredIndustries: text("preferred_industries").array(),
  ticketSizeMinUsd: integer("ticket_size_min_usd").default(5000).notNull(),
  ticketSizeMaxUsd: integer("ticket_size_max_usd").default(250000).notNull(),
  geographicFocus: text("geographic_focus").array(),
  isVerified: boolean("is_verified").default(false).notNull(),
  verificationStatus: text("verification_status").default("pending").notNull(), // pending, verified, rejected
  bio: text("bio"),
  websiteUrl: text("website_url"),
  linkedinUrl: text("linkedin_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const youthApplications = pgTable("youth_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  age: integer("age").notNull(),
  track: text("track").default("PITCH_COMPETITION").notNull(), // PITCH_COMPETITION, INNOVATION_CHALLENGE, MENTORSHIP_PROGRAM
  projectTitle: text("project_title").notNull(),
  description: text("description").notNull(),
  status: text("status").default("submitted").notNull(), // submitted, under_review, shortlisted, selected, rejected
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const communitySubmissions = pgTable("community_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  city: text("city").notNull(),
  category: text("category").notNull(), // Infrastructure, Employment, Agriculture, Digitalization, Clean Energy
  title: text("title").notNull(),
  problemDescription: text("problem_description").notNull(),
  communityImpact: text("community_impact").notNull(),
  proposedSolution: text("proposed_solution").notNull(),
  requiredResources: text("required_resources").notNull(),
  businessOpportunities: text("business_opportunities"),
  status: text("status").default("submitted").notNull(), // submitted, under_review, selected_for_summit, archived
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  description: text("description"),
  updatedBy: text("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const staffMembers = pgTable("staff_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  roleTitle: text("role_title").notNull(),
  department: text("department"),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  photoUrl: text("photo_url"),
  bio: text("bio"),
  orderIndex: integer("order_index").default(0).notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("staff_published_idx").on(table.isPublished),
  index("staff_order_idx").on(table.orderIndex),
]);
