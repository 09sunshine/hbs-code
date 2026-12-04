export const SINGLE_ADMIN_EMAIL = "pitersondugue@gmail.com";
export const ADMIN_ROLE = "ADMIN";
export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export const ALL_SYSTEM_ROLES = [
  "ADMIN",
  "VISITOR",
  "EXHIBITOR",
  "SPEAKER",
  "FOUNDER",
  "INVESTOR",
  "PARTNER",
  "SPONSOR",
  "VOLUNTEER",
  "B2B_PARTICIPANT",
  "YOUTH",
  "COMMUNITY_REP",
  "MEDIA",
] as const;

export type HbsRole = (typeof ALL_SYSTEM_ROLES)[number];

// Roles that public / signed-in users can apply for through the Role Applications workflow
// ADMIN / SUPER_ADMIN can NEVER be applied for or self-assigned.
export const APPLICABLE_ROLES = [
  "EXHIBITOR",
  "SPEAKER",
  "FOUNDER",
  "INVESTOR",
  "PARTNER",
  "SPONSOR",
  "VOLUNTEER",
  "B2B_PARTICIPANT",
  "YOUTH",
  "COMMUNITY_REP",
  "MEDIA",
] as const;

export type ApplicableRole = (typeof APPLICABLE_ROLES)[number];

export interface RoleDefinitionMeta {
  code: HbsRole;
  label: string;
  tagline: string;
  description: string;
  requiresApproval: boolean;
  publiclyApplicable: boolean;
  dashboardSlug: string;
  seedDescription: string;
  applicationFields: Array<{
    name: string;
    label: string;
    type: "text" | "textarea" | "url" | "select";
    required?: boolean;
    placeholder?: string;
    options?: string[];
  }>;
}

export const ROLE_CATALOG: Record<string, RoleDefinitionMeta> = {
  ADMIN: {
    code: "ADMIN",
    label: "Platform Administrator",
    tagline: "Operations & governance authority",
    description: "Reserved single platform administrator overseeing events, approvals, payments, and audit compliance.",
    requiresApproval: false,
    publiclyApplicable: false,
    dashboardSlug: "admin",
    seedDescription: "HBS Operations Administrator (Single Designated Admin)",
    applicationFields: [],
  },
  VISITOR: {
    code: "VISITOR",
    label: "Visitor",
    tagline: "Attendee passes, networking & saved schedule",
    description: "Default summit attendee role with digital QR passes, session discovery, VIP bookings, and B2B meeting access.",
    requiresApproval: false,
    publiclyApplicable: false,
    dashboardSlug: "visitor",
    seedDescription: "Summit attendee with digital ticket and event access",
    applicationFields: [],
  },
  EXHIBITOR: {
    code: "EXHIBITOR",
    label: "Exhibitor",
    tagline: "Company showcase, booth reservations & catalog",
    description: "Showcase your enterprise, manage product listings, reserve summit booths, and handle exhibitor invoices.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "exhibitor",
    seedDescription: "Business exhibitor with company directory profile and booth booking",
    applicationFields: [
      { name: "organization", label: "Company / Brand Name", type: "text", required: true, placeholder: "e.g. Lakou Atelier" },
      { name: "city", label: "Primary City", type: "text", required: true, placeholder: "Port-au-Prince" },
      { name: "sector", label: "Business Sector", type: "text", required: true, placeholder: "Fashion, Agro-Tech, Finance" },
      { name: "pitch", label: "Brand Pitch & Products", type: "textarea", required: true, placeholder: "Describe what you will showcase..." },
    ],
  },
  SPEAKER: {
    code: "SPEAKER",
    label: "Speaker",
    tagline: "Keynotes, panels & thought-leadership sessions",
    description: "Apply to speak on HBS stages across Haiti, manage your speaker bio, topic abstracts, and session assignments.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/speaker",
    seedDescription: "Approved conference speaker, panelist, or workshop leader",
    applicationFields: [
      { name: "organization", label: "Organization & Title", type: "text", required: true, placeholder: "Organization / Executive Role" },
      { name: "proposedTopic", label: "Proposed Keynote / Panel Topic", type: "text", required: true, placeholder: "e.g. Scaling Haitian Agritech" },
      { name: "speakingFormat", label: "Preferred Format", type: "select", required: true, options: ["keynote", "panel", "workshop", "fireside"] },
      { name: "bio", label: "Speaker Biography & Abstract", type: "textarea", required: true, placeholder: "Share credentials and key takeaways..." },
    ],
  },
  FOUNDER: {
    code: "FOUNDER",
    label: "Founder / Pitcher",
    tagline: "Startup dealflow, pitch stage & capital readiness",
    description: "Submit startups for investor review, pitch deck scoring, main-stage pitch slots, and capital matchmaking.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/founder",
    seedDescription: "Verified startup founder participating in HBS pitch and capital track",
    applicationFields: [
      { name: "organization", label: "Startup / Venture Name", type: "text", required: true, placeholder: "e.g. Kreyòl Solar" },
      { name: "stage", label: "Development Stage", type: "select", required: true, options: ["idea", "mvp", "early_traction", "scaling", "profitable"] },
      { name: "fundingTarget", label: "Capital Target (USD)", type: "text", required: true, placeholder: "$50,000" },
      { name: "summary", label: "Venture Problem & Traction", type: "textarea", required: true, placeholder: "Summarize market, product, and traction..." },
    ],
  },
  INVESTOR: {
    code: "INVESTOR",
    label: "Investor",
    tagline: "Deal room access, vetted founder pipeline & LP briefs",
    description: "Accredited angel investors, diaspora funds, and DFIs reviewing scored Haitian startups and scheduling private deal meetings.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/investor",
    seedDescription: "Verified investor with access to approved startup deal flow",
    applicationFields: [
      { name: "organization", label: "Fund / Syndicate / Entity", type: "text", required: true, placeholder: "Diaspora Capital Partners" },
      { name: "investorType", label: "Investor Type", type: "select", required: true, options: ["Angel", "Venture Capital", "Private Equity", "Family Office", "DFI"] },
      { name: "ticketRange", label: "Typical Ticket Range (USD)", type: "text", required: true, placeholder: "$10,000 – $250,000" },
      { name: "thesis", label: "Sector Focus & Thesis", type: "textarea", required: true, placeholder: "Agribusiness, Fintech, Clean Energy..." },
    ],
  },
  PARTNER: {
    code: "PARTNER",
    label: "Institutional Partner",
    tagline: "Chambers, NGOs, universities & ecosystem alliances",
    description: "Strategic institutional collaborators co-hosting tracks, technical clinics, and city delegation support.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/partner",
    seedDescription: "Approved institutional, government, chamber, or academic partner",
    applicationFields: [
      { name: "organization", label: "Institution Name", type: "text", required: true, placeholder: "Chamber of Commerce..." },
      { name: "organizationType", label: "Institution Category", type: "select", required: true, options: ["corporate", "government", "chamber_of_commerce", "ngo", "university"] },
      { name: "objectives", label: "Partnership Objectives & Contribution", type: "textarea", required: true, placeholder: "How your organization plans to collaborate..." },
    ],
  },
  SPONSOR: {
    code: "SPONSOR",
    label: "Corporate Sponsor",
    tagline: "Brand visibility, VIP stage rights & roadshow patronage",
    description: "Corporate patrons supporting national roadshow editions with executive branding, passes, and sponsor deliverables.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/sponsor",
    seedDescription: "Approved commercial sponsor with brand package entitlements",
    applicationFields: [
      { name: "organization", label: "Sponsoring Company", type: "text", required: true, placeholder: "Company Legal Name" },
      { name: "tier", label: "Desired Package Tier", type: "select", required: true, options: ["TITLE_SPONSOR", "PLATINUM_SPONSOR", "GOLD_SPONSOR", "SILVER_SPONSOR", "BRONZE_SPONSOR", "CITY_SPONSOR"] },
      { name: "budget", label: "Estimated Sponsorship Budget (USD)", type: "text", required: true, placeholder: "$10,000" },
      { name: "notes", label: "Branding & Activation Goals", type: "textarea", required: false, placeholder: "Key cities or summit branding priorities..." },
    ],
  },
  VOLUNTEER: {
    code: "VOLUNTEER",
    label: "National Volunteer",
    tagline: "On-site operations, protocol & check-in teams",
    description: "Field coordinators and protocol volunteers supporting summit logistics, registration, and delegate hospitality.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/volunteer",
    seedDescription: "Verified volunteer assigned to city summit operations",
    applicationFields: [
      { name: "city", label: "Preferred Host City", type: "text", required: true, placeholder: "Cap-Haïtien" },
      { name: "skills", label: "Operational Skills & Languages", type: "text", required: true, placeholder: "Creole, French, English, Logistics" },
      { name: "motivation", label: "Availability & Motivation", type: "textarea", required: true, placeholder: "Why you want to join the HBS crew..." },
    ],
  },
  B2B_PARTICIPANT: {
    code: "B2B_PARTICIPANT",
    label: "B2B Matchmaking Delegate",
    tagline: "Qualified buyer-supplier tables & trade matchmaking",
    description: "Commercial buyers, exporters, and enterprise procurement leads scheduling curated 1-on-1 B2B trade meetings.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/b2b_participant",
    seedDescription: "Verified B2B trade participant with matchmaking access",
    applicationFields: [
      { name: "organization", label: "Company Name", type: "text", required: true, placeholder: "Enterprise / Buyer Name" },
      { name: "tradeRole", label: "Trade Capacity", type: "select", required: true, options: ["Buyer / Importer", "Supplier / Exporter", "Distributor", "Service Procurement"] },
      { name: "interests", label: "Target Products or Services", type: "textarea", required: true, placeholder: "Specify procurement or supply goals..." },
    ],
  },
  YOUTH: {
    code: "YOUTH",
    label: "Youth Innovator",
    tagline: "HBS Youth Challenge, grants & executive mentorship",
    description: "Emerging founders aged 18–29 competing in the Youth Innovation Challenge and receiving diaspora mentorship.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/youth",
    seedDescription: "Approved participant in HBS Youth Innovation & Mentorship",
    applicationFields: [
      { name: "projectTitle", label: "Innovation / Project Title", type: "text", required: true, placeholder: "e.g. Solar Irrigation Prototype" },
      { name: "city", label: "City & University / Community", type: "text", required: true, placeholder: "Les Cayes" },
      { name: "description", label: "Project Overview & Impact", type: "textarea", required: true, placeholder: "Describe your solution and community benefit..." },
    ],
  },
  COMMUNITY_REP: {
    code: "COMMUNITY_REP",
    label: "Community Representative",
    tagline: "Civic roundtables, municipal initiatives & local development",
    description: "Regional association leaders and municipal innovators championing grass-roots enterprise solutions across Haiti's departments.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/community_rep",
    seedDescription: "Approved community representative leading regional initiatives",
    applicationFields: [
      { name: "organization", label: "Association / Community Body", type: "text", required: true, placeholder: "Regional Initiative Group" },
      { name: "city", label: "Municipality / Department", type: "text", required: true, placeholder: "Jacmel / Sud-Est" },
      { name: "initiative", label: "Priority Civic Challenge & Proposal", type: "textarea", required: true, placeholder: "Describe local bottleneck and enterprise path..." },
    ],
  },
  MEDIA: {
    code: "MEDIA",
    label: "Accredited Media / Press",
    tagline: "Press accreditation, interview lounge & coverage kit",
    description: "Journalists, broadcasters, and digital storytellers accredited to interview speakers, founders, and dignitaries at HBS.",
    requiresApproval: true,
    publiclyApplicable: true,
    dashboardSlug: "role/media",
    seedDescription: "Accredited press & media representative for HBS coverage",
    applicationFields: [
      { name: "organization", label: "Publication / Broadcast Outlet", type: "text", required: true, placeholder: "Media Outlet Name" },
      { name: "portfolioUrl", label: "Press Credentials / Portfolio URL", type: "url", required: false, placeholder: "https://..." },
      { name: "coveragePlan", label: "Coverage Format & Request", type: "textarea", required: true, placeholder: "TV, Podcast, Print, Digital Interviews..." },
    ],
  },
};

export function isSingleAdminEmail(email?: string | null): boolean {
  return String(email || "").trim().toLowerCase() === SINGLE_ADMIN_EMAIL;
}

export function isAdminRole(role?: string | null): boolean {
  const upper = String(role || "").toUpperCase();
  return upper === "ADMIN" || upper === "SUPER_ADMIN";
}

export function isValidApplicableRole(role?: string | null): role is ApplicableRole {
  const upper = String(role || "").toUpperCase();
  return (APPLICABLE_ROLES as readonly string[]).includes(upper);
}

export function getDashboardPathForRole(role?: string | null): string {
  const upper = String(role || "VISITOR").toUpperCase();
  if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "/dashboard/admin";
  if (upper === "EXHIBITOR") return "/dashboard/exhibitor";
  if (upper === "VISITOR") return "/dashboard/visitor";
  return `/dashboard/role/${upper.toLowerCase()}`;
}
