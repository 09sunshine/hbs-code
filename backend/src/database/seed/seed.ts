import bcrypt from "bcryptjs";
import { db, checkDatabaseConnection, pool } from "../../config/database.js";
import {
  roles,
  permissions,
  rolePermissions,
  cities,
  venues,
  events,
  eventSchedules,
  boothTypes,
  eventBooths,
  ticketTypes,
  businessCategories,
  organizations,
  exhibitorProfiles,
  users,
  accounts,
} from "../schema/index.js";
import { logger } from "../../config/logger.js";

export async function seedDatabase() {
  const isConnected = await checkDatabaseConnection();
  if (!isConnected) {
    logger.warn("Database not reachable. Skipping live seed insertion (in-memory fallbacks active).");
    return;
  }

  logger.info("Starting HBS database seed with production-ready baseline records...");

  try {
    // 1. System Roles (Single Admin + Visitor/Exhibitor + 10 Multi-Role Portal Roles)
    const roleList = [
      { name: "ADMIN", description: "HBS Operations Administrator (Single Designated Admin)" },
      { name: "VISITOR", description: "Summit attendee with digital ticket and event access" },
      { name: "EXHIBITOR", description: "Business exhibitor with company directory profile and booth booking" },
      { name: "SPEAKER", description: "Approved conference speaker, panelist, or workshop leader" },
      { name: "FOUNDER", description: "Verified startup founder participating in HBS pitch and capital track" },
      { name: "INVESTOR", description: "Verified investor with access to approved startup deal flow" },
      { name: "PARTNER", description: "Approved institutional, government, chamber, or academic partner" },
      { name: "SPONSOR", description: "Approved commercial sponsor with brand package entitlements" },
      { name: "VOLUNTEER", description: "Verified volunteer assigned to city summit operations" },
      { name: "B2B_PARTICIPANT", description: "Verified B2B trade participant with matchmaking access" },
      { name: "YOUTH", description: "Approved participant in HBS Youth Innovation & Mentorship" },
      { name: "COMMUNITY_REP", description: "Approved community representative leading regional initiatives" },
      { name: "MEDIA", description: "Accredited press & media representative for HBS coverage" },
    ];

    for (const r of roleList) {
      await db.insert(roles).values(r).onConflictDoNothing();
    }

    // 2. Business Categories
    const categories = [
      { name: "Fashion & Lifestyle", slug: "fashion-lifestyle", description: "Apparel, craft and accessories" },
      { name: "Food & Beverage", slug: "food-beverage", description: "Agro-processing, packaged foods, and culinary brands" },
      { name: "Technology", slug: "technology", description: "Software, hardware, and clean tech" },
      { name: "Professional Services", slug: "professional-services", description: "Logistics, consulting, and finance" },
    ];

    for (const c of categories) {
      await db.insert(businessCategories).values(c).onConflictDoNothing();
    }

    // 3. Major Cities in Haiti
    const cityList = [
      { name: "Port-au-Prince", slug: "port-au-prince", department: "Ouest" },
      { name: "Cap-Haïtien", slug: "cap-haitien", department: "Nord" },
      { name: "Les Cayes", slug: "les-cayes", department: "Sud" },
      { name: "Jacmel", slug: "jacmel", department: "Sud-Est" },
      { name: "Gonaïves", slug: "gonaives", department: "Artibonite" },
    ];

    const insertedCities: Record<string, string> = {};
    for (const ct of cityList) {
      const res = await db.insert(cities).values(ct).onConflictDoNothing().returning({ id: cities.id, name: cities.name });
      if (res.length > 0) {
        insertedCities[res[0].name] = res[0].id;
      }
    }

    // If cities already existed, fetch their IDs
    const allCities = await db.select({ id: cities.id, name: cities.name }).from(cities);
    allCities.forEach((c) => {
      insertedCities[c.name] = c.id;
    });

    // 4. Venues
    const papCityId = insertedCities["Port-au-Prince"];
    const capCityId = insertedCities["Cap-Haïtien"];

    let karibeVenueId: string | undefined;
    let henriVenueId: string | undefined;

    if (papCityId) {
      const v1 = await db.insert(venues).values({
        cityId: papCityId,
        name: "Karibe Convention Center",
        address: "Juvenat 7, Pétion-Ville, Haiti",
        capacity: 3500,
        contactPhone: "+509 2812 7000",
      }).onConflictDoNothing().returning({ id: venues.id });

      if (v1.length > 0) {
        karibeVenueId = v1[0].id;
      }
    }

    if (capCityId) {
      const v2 = await db.insert(venues).values({
        cityId: capCityId,
        name: "Hôtel Roi Henri Christophe",
        address: "Rue 24 B, Cap-Haïtien, Haiti",
        capacity: 2000,
        contactPhone: "+509 2262 0414",
      }).onConflictDoNothing().returning({ id: venues.id });

      if (v2.length > 0) {
        henriVenueId = v2[0].id;
      }
    }

    // Fetch existing venues if already inserted
    const allVenues = await db.select({ id: venues.id, name: venues.name }).from(venues);
    allVenues.forEach((v) => {
      if (v.name.includes("Karibe")) karibeVenueId = v.id;
      if (v.name.includes("Henri")) henriVenueId = v.id;
    });

    // 5. Initial Published Events
    let papEventId: string | undefined;
    let capEventId: string | undefined;

    if (papCityId && karibeVenueId) {
      const ev1 = await db.insert(events).values({
        cityId: papCityId,
        venueId: karibeVenueId,
        title: "HBS Port-au-Prince",
        slug: "port-au-prince-2025",
        dateDisplay: "18–19 Oct 2025",
        startDate: new Date("2025-10-18T09:00:00Z"),
        endDate: new Date("2025-10-19T18:00:00Z"),
        hoursDisplay: "9:00 AM — 6:00 PM",
        priceDisplay: "$25",
        exhibitorsDisplay: "120+ exhibitors",
        visitorsExpected: 2500,
        liveSessionsCount: 18,
        status: "Registration open",
        isPublished: true,
        isFeatured: true,
        coverImageUrl: "/images/network.webp",
        leadStory: "Two days to discover what Haitian business can become.",
        description: "Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship business exhibition. Discover products, hear practical insights and build relationships that continue long after the doors close.",
      }).onConflictDoNothing().returning({ id: events.id });

      if (ev1.length > 0) papEventId = ev1[0].id;
    }

    if (capCityId && henriVenueId) {
      const ev2 = await db.insert(events).values({
        cityId: capCityId,
        venueId: henriVenueId,
        title: "HBS Cap-Haïtien",
        slug: "cap-haitien-2025",
        dateDisplay: "06–07 Dec 2025",
        startDate: new Date("2025-12-06T09:00:00Z"),
        endDate: new Date("2025-12-07T18:00:00Z"),
        hoursDisplay: "9:00 AM — 6:00 PM",
        priceDisplay: "$18",
        exhibitorsDisplay: "80+ exhibitors",
        visitorsExpected: 1800,
        liveSessionsCount: 14,
        status: "Early access",
        isPublished: true,
        isFeatured: true,
        coverImageUrl: "/images/event.webp",
        leadStory: "Northern commerce, heritage craftsmanship and cross-border trade.",
        description: "Connect with historic and emerging enterprises in the Northern capital.",
      }).onConflictDoNothing().returning({ id: events.id });

      if (ev2.length > 0) capEventId = ev2[0].id;
    }

    // 6. Booth Types
    const standardType = await db.insert(boothTypes).values({
      name: "Standard",
      slug: "standard",
      dimensions: "3m x 3m (9 sqm)",
      description: "Ideal for emerging brands and boutique retailers.",
      basePriceHtg: 45000,
      basePriceUsd: 35000,
      amenities: ["Table", "2 chairs", "Electrical socket", "Directory listing"],
    }).onConflictDoNothing().returning({ id: boothTypes.id });

    const standardPlusType = await db.insert(boothTypes).values({
      name: "Standard Plus",
      slug: "standard-plus",
      dimensions: "4m x 3m (12 sqm)",
      description: "Extra frontage on high-traffic aisles.",
      basePriceHtg: 65000,
      basePriceUsd: 50000,
      amenities: ["2 tables", "4 chairs", "Dual electrical sockets", "Spotlights", "Featured digital profile"],
    }).onConflictDoNothing().returning({ id: boothTypes.id });

    // 7. Seed Real Administrator Account
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPassword) {
      throw new Error("SEED_ADMIN_PASSWORD environment variable must be set to seed admin user.");
    }
    const adminPasswordHash = await bcrypt.hash(adminPassword, 12);
    const adminId = "usr_admin_piterson";

    await db.insert(users).values({
      id: adminId,
      name: "Piterson Dugue",
      email: "pitersondugue@gmail.com",
      role: "ADMIN",
      phone: "+509 3400 0000",
      emailVerified: true,
      preferredLanguage: "fr",
    }).onConflictDoUpdate({
      target: users.id,
      set: {
        email: "pitersondugue@gmail.com",
        role: "ADMIN",
        emailVerified: true,
        status: "active",
        updatedAt: new Date(),
      },
    });

    await db.insert(accounts).values({
      id: "acc_admin_piterson",
      accountId: "pitersondugue@gmail.com",
      providerId: "credential",
      userId: adminId,
      password: adminPasswordHash,
    }).onConflictDoUpdate({
      target: accounts.id,
      set: {
        accountId: "pitersondugue@gmail.com",
        password: adminPasswordHash,
        updatedAt: new Date(),
      },
    });

    logger.info("✅ Database seeded successfully with real admin account, summits, venues and categories.");
  } catch (err: any) {
    logger.error({ err: err.message }, "Database seed error");
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  seedDatabase().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
