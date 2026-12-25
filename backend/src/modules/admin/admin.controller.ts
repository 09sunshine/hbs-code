import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db, pool, checkDatabaseConnection } from "../../config/database.js";
import {
  events,
  cities,
  venues,
  eventSchedules,
  organizations,
  exhibitorProfiles,
  businessCategories,
  users,
  accounts,
  tickets,
  paymentOrders,
  speakerApplications,
  partnerApplications,
  sponsorshipApplications,
  sponsorshipPackages,
  volunteerApplications,
  projectSubmissions,
  staffMembers,
  investorProfiles,
  vipExperiences,
  experienceBookings,
  b2bMeetings,
  auditLogs,
  roleProfiles,
} from "../../database/schema/index.js";
import { eq, sql, desc, and, ne } from "drizzle-orm";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { memoryUserStore } from "../auth/auth.controller.js";
import { redisClient } from "../../config/redis.js";
import { RolesService } from "../../services/roles.service.js";
import { SettingsService } from "../../services/settings.service.js";
import { z } from "zod";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeText(val: unknown, maxLen = 300): string {
  return String(val ?? "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

function parseCalendarDateNoonUtc(raw: unknown, fallbackDaysAhead = 30): Date {
  if (typeof raw === "string" || raw instanceof Date) {
    const str = raw instanceof Date ? raw.toISOString() : String(raw).trim();
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      return new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00.000Z`);
    }
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(Date.now() + fallbackDaysAhead * 24 * 60 * 60 * 1000);
}

const venueUpdateSchema = z.object({
  name: z.string().trim().min(2, "Venue name is required").max(160),
  address: z.string().trim().min(2, "Venue address is required").max(260),
  capacity: z.coerce.number().int().min(10).max(500000).optional(),
  contactPhone: z.string().trim().max(40).optional().nullable(),
});

const scheduleEntrySchema = z.object({
  timeSlot: z.string().trim().min(1, "Time slot is required").max(40),
  title: z.string().trim().min(2, "Session title is required").max(200),
  location: z.string().trim().min(1).max(120).default("Grand Hall"),
  dayNumber: z.coerce.number().int().min(1).max(30).default(1),
  orderIndex: z.coerce.number().int().min(0).max(1000).optional(),
});
import { isSingleAdminEmail } from "../../config/roles.js";
import { sanitizeMediaUrl, sanitizeExternalUrl } from "../../utils/url-sanitizer.js";
import { roleApplications, roleAuditLogs, roles, userRoles } from "../../database/schema/index.js";
import {
  memorySpeakersStore,
  memoryPartnersStore,
  memorySponsorsStore,
  memoryVolunteersStore,
  memoryProjectsStore,
  memoryInvestorsStore,
} from "../applications/applications.controller.js";
import { memoryExperiencesStore, memoryB2BStore } from "../experiences/experiences.controller.js";
import { logger } from "../../config/logger.js";

export class AdminController {
  private static isUuid(id: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  }

  private static async bumpPlatformCaches(userId?: string | null) {
    await Promise.all([
      redisClient.incr("cache:v:admin"),
      redisClient.incr("cache:v:exhibitors"),
      redisClient.incr("cache:v:events"),
      redisClient.incr("cache:v:speakers"),
      redisClient.incr("cache:v:partners"),
      redisClient.incr("cache:v:sponsors"),
      redisClient.incr("cache:v:public"),
      userId ? RolesService.invalidateUserAuthCache(userId) : Promise.resolve(),
    ]).catch(() => {});
  }

  /**
   * Real platform overview analytics aggregated from the database
   */
  static async getOverviewAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const cacheVersion = (await redisClient.get("cache:v:admin")) || "1";
      const cacheKey = `admin:overview:v${cacheVersion}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return sendSuccess(res, JSON.parse(cached));
      }

      const isConnected = await checkDatabaseConnection();

      if (isConnected) {
        // Run all 4 aggregate queries concurrently instead of sequentially (~3x faster cold!)
        const [revResult, eventResult, exhibitorResult, ticketResult] = await Promise.all([
          db
            .select({
              totalUsd: sql<number>`COALESCE(SUM(CASE WHEN UPPER(${paymentOrders.status}) IN ('PAID', 'COMPLETED') AND ${paymentOrders.amount} > 0 THEN ${paymentOrders.amount} ELSE 0 END), 0)`,
            })
            .from(paymentOrders),
          db
            .select({ count: sql<number>`count(*)` })
            .from(events)
            .where(eq(events.isPublished, true)),
          db
            .select({ count: sql<number>`count(*)` })
            .from(exhibitorProfiles),
          db
            .select({ count: sql<number>`count(*)` })
            .from(tickets),
        ]);

        const totalRevenueUsd = Math.round(Number(revResult[0]?.totalUsd || 0) / 100);
        const upcomingEvents = Number(eventResult[0]?.count || 0);
        const totalExhibitors = Number(exhibitorResult[0]?.count || 0);
        const ticketsSold = Number(ticketResult[0]?.count || 0);

        const stats = [
          {
            label: "Total revenue",
            value: `$${totalRevenueUsd.toLocaleString()}`,
            change: totalRevenueUsd > 0 ? "Real-time revenue" : "Awaiting transactions",
          },
          {
            label: "Published events",
            value: upcomingEvents.toString().padStart(2, "0"),
            change: "From operations",
          },
          {
            label: "Total exhibitors",
            value: totalExhibitors.toString(),
            change: "Registered organizations",
          },
          {
            label: "Tickets sold",
            value: ticketsSold.toLocaleString(),
            change: "Confirmed attendee passes",
          },
        ];

        await redisClient.set(cacheKey, JSON.stringify(stats), "EX", 30);
        return sendSuccess(res, stats);
      }

      // Fallback when DB unreachable (returns zeroed real metrics, never fake demo counts)
      const stats = [
        { label: "Total revenue", value: "$0", change: "Awaiting database" },
        { label: "Published events", value: "00", change: "From operations" },
        { label: "Total exhibitors", value: "0", change: "Registered organizations" },
        { label: "Tickets sold", value: "0", change: "Confirmed attendee passes" },
      ];
      return sendSuccess(res, stats);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Real monthly revenue distribution (cached + period-filtered)
   */
  static async getRevenueChart(req: Request, res: Response, next: NextFunction) {
    try {
      const { period = "This year" } = req.query as { period?: string };
      const cacheVersion = (await redisClient.get("cache:v:admin")) || "1";
      const cacheKey = `admin:revenue:v${cacheVersion}:${period}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return sendSuccess(res, JSON.parse(cached));
      }

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const currentYear = new Date().getFullYear();
      const targetYear = period.toLowerCase().includes("last") ? currentYear - 1 : currentYear;

      const isConnected = await checkDatabaseConnection();
      let monthlyData: Array<{ month: string; heightPercentage: number; amountUsd: number }> = [];

      if (isConnected) {
        const results = await db
          .select({
            monthNum: sql<number>`EXTRACT(MONTH FROM ${paymentOrders.createdAt})::int`,
            totalAmount: sql<number>`COALESCE(SUM(${paymentOrders.amount}), 0)`,
          })
          .from(paymentOrders)
          .where(
            sql`UPPER(${paymentOrders.status}) IN ('PAID', 'COMPLETED') AND ${paymentOrders.amount} > 0 AND EXTRACT(YEAR FROM ${paymentOrders.createdAt})::int = ${targetYear}`,
          )
          .groupBy(sql`EXTRACT(MONTH FROM ${paymentOrders.createdAt})`);

        const monthMap = new Map<number, number>();
        results.forEach((r) => {
          monthMap.set(r.monthNum, Math.round(Number(r.totalAmount) / 100));
        });

        const maxVal = Math.max(...Array.from(monthMap.values()), 100);

        monthlyData = months.map((month, idx) => {
          const amount = monthMap.get(idx + 1) || 0;
          const heightPercentage = Math.max(12, Math.round((amount / maxVal) * 100));
          return {
            month,
            heightPercentage,
            amountUsd: amount,
          };
        });
      } else {
        monthlyData = months.map((month) => ({
          month,
          heightPercentage: 15,
          amountUsd: 0,
        }));
      }

      const payload = { period, data: monthlyData };
      await redisClient.set(cacheKey, JSON.stringify(payload), "EX", 30);
      return sendSuccess(res, payload);
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all events managed in the system
   */
  static async listEvents(_req: Request, res: Response, next: NextFunction) {
    try {
      const cacheVersion = (await redisClient.get("cache:v:events")) || "1";
      const cacheKey = `admin:events:v${cacheVersion}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return sendSuccess(res, JSON.parse(cached));
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const eventList = await db
          .select({
            id: events.id,
            slug: events.slug,
            title: events.title,
            city: cities.name,
            date: events.dateDisplay,
            dateDisplay: events.dateDisplay,
            startDate: events.startDate,
            endDate: events.endDate,
            hoursDisplay: events.hoursDisplay,
            venue: venues.name,
            venueAddress: venues.address,
            price: events.priceDisplay,
            priceDisplay: events.priceDisplay,
            exhibitors: events.exhibitorsDisplay,
            image: events.coverImageUrl,
            coverImageUrl: events.coverImageUrl,
            status: events.status,
            isPublished: events.isPublished,
            visitorsExpected: events.visitorsExpected,
            liveSessions: events.liveSessionsCount,
            leadStory: events.leadStory,
            description: events.description,
          })
          .from(events)
          .leftJoin(cities, eq(events.cityId, cities.id))
          .leftJoin(venues, eq(events.venueId, venues.id))
          .orderBy(desc(events.createdAt));

        await redisClient.set(cacheKey, JSON.stringify(eventList), "EX", 30);
        return sendSuccess(res, eventList);
      }

      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create a new Summit Event from the Admin Dashboard
   */
  static async createEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      const title = String(data.title || "New Summit Event").trim();
      const slug = data.slug || `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
      const cityName = String(data.city || "Port-au-Prince").trim();
      const dateDisplay = data.dateDisplay || data.date || "TBD";
      const venueName = String(data.venue || "Convention Center").trim();
      const venueAddress = String(data.venueAddress || `${cityName}, Haiti`).trim();
      const priceDisplay = data.price || "$25";
      const hoursDisplay = data.hoursDisplay || "09:00 AM — 06:00 PM (EDT / Haiti Time)";
      const coverImageUrl = data.coverImageUrl || data.thumbnail || data.image || "/images/event.webp";
      const startDate = data.startDate ? parseCalendarDateNoonUtc(data.startDate, 30) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const endDate = data.endDate ? parseCalendarDateNoonUtc(data.endDate, 32) : new Date(Date.now() + 32 * 24 * 60 * 60 * 1000);

      const isConnected = await checkDatabaseConnection();

      if (isConnected) {
        // Lookup city & venue concurrently for sub-100ms response
        const [existingCity, existingVenue] = await Promise.all([
          db.select({ id: cities.id }).from(cities).where(eq(cities.name, cityName)).limit(1),
          db.select({ id: venues.id }).from(venues).where(eq(venues.name, venueName)).limit(1),
        ]);

        let cityId: string;
        if (existingCity.length > 0) {
          cityId = existingCity[0].id;
        } else {
          const newCity = await db
            .insert(cities)
            .values({
              name: cityName,
              slug: `${cityName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-3)}`,
              department: "Haiti",
            })
            .onConflictDoNothing()
            .returning({ id: cities.id });
          if (newCity.length > 0) {
            cityId = newCity[0].id;
          } else {
            const retryCity = await db.select({ id: cities.id }).from(cities).where(eq(cities.name, cityName)).limit(1);
            cityId = retryCity[0].id;
          }
        }

        let venueId: string;
        if (existingVenue.length > 0) {
          venueId = existingVenue[0].id;
        } else {
          const newVenue = await db
            .insert(venues)
            .values({
              cityId,
              name: venueName,
              address: venueAddress,
              capacity: 2500,
            })
            .returning({ id: venues.id });
          venueId = newVenue[0].id;
        }

        const newEventRows = await db
          .insert(events)
          .values({
            cityId,
            venueId,
            title,
            slug,
            dateDisplay,
            startDate,
            endDate,
            hoursDisplay,
            priceDisplay,
            coverImageUrl,
            status: data.status || "Registration open",
            isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : true,
            isFeatured: data.isFeatured !== undefined ? Boolean(data.isFeatured) : true,
            visitorsExpected: data.visitorsExpected || 1500,
            liveSessionsCount: data.liveSessions || 12,
            leadStory: data.leadStory || "Connecting visionary founders and business leaders across Haiti.",
            description: data.description || "The premier business summit bringing together commerce, investment and innovation.",
          })
          .returning();

        await Promise.all([
          redisClient.incr("cache:v:admin"),
          redisClient.incr("cache:v:events"),
        ]).catch(() => {});

        logger.info({ eventId: newEventRows[0]?.id, title, city: cityName }, "Admin published new summit live in database.");

        return sendSuccess(
          res,
          {
            ...newEventRows[0],
            city: cityName,
            venue: venueName,
            venueAddress,
            date: newEventRows[0].dateDisplay,
            price: newEventRows[0].priceDisplay,
            image: newEventRows[0].coverImageUrl,
          },
          "Summit event created successfully and published live in database.",
          201,
        );
      }

      const memoryEvent = {
        id: `ev_${Date.now()}`,
        slug,
        title,
        city: cityName,
        date: dateDisplay,
        venue: venueName,
        price: priceDisplay,
        hoursDisplay,
        exhibitors: "0 exhibitors",
        image: coverImageUrl,
        coverImageUrl,
        status: "Registration open",
        isPublished: true,
      };
      return sendSuccess(res, memoryEvent, "Summit event created.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit / Update an existing Summit Event (sub-100ms fast DB update + instant cache invalidation)
   */
  static async updateEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      if (!isUuid) {
        throw AppError.badRequest("Valid event UUID is required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) {
        throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");
      }

      const data = req.body || {};

      const existingRows = await db
        .select({
          id: events.id,
          cityId: events.cityId,
          venueId: events.venueId,
          cityName: cities.name,
          venueName: venues.name,
          venueAddress: venues.address,
        })
        .from(events)
        .leftJoin(cities, eq(events.cityId, cities.id))
        .leftJoin(venues, eq(events.venueId, venues.id))
        .where(eq(events.id, id))
        .limit(1);

      if (existingRows.length === 0) {
        throw AppError.notFound("Summit event not found.");
      }

      const current = existingRows[0];
      let nextCityId = current.cityId;
      let nextVenueId = current.venueId;
      let resolvedCityName = current.cityName || "Port-au-Prince";
      let resolvedVenueName = current.venueName || "Convention Center";
      let resolvedVenueAddress = current.venueAddress || `${resolvedCityName}, Haiti`;

      const requestedCity = typeof data.city === "string" && data.city.trim() ? data.city.trim() : null;
      const requestedVenue = typeof data.venue === "string" && data.venue.trim() ? data.venue.trim() : null;
      const requestedVenueAddr = typeof data.venueAddress === "string" && data.venueAddress.trim() ? data.venueAddress.trim() : null;

      if (requestedCity && requestedCity.toLowerCase() !== resolvedCityName.toLowerCase()) {
        resolvedCityName = requestedCity;
        const foundCity = await db.select({ id: cities.id }).from(cities).where(eq(cities.name, requestedCity)).limit(1);
        if (foundCity.length > 0) {
          nextCityId = foundCity[0].id;
        } else {
          const insertedCity = await db
            .insert(cities)
            .values({
              name: requestedCity,
              slug: `${requestedCity.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-3)}`,
              department: "Haiti",
            })
            .returning({ id: cities.id });
          nextCityId = insertedCity[0].id;
        }
      }

      if (requestedVenue && requestedVenue.toLowerCase() !== resolvedVenueName.toLowerCase()) {
        resolvedVenueName = requestedVenue;
        resolvedVenueAddress = requestedVenueAddr || `${resolvedCityName}, Haiti`;
        const foundVenue = await db.select({ id: venues.id, address: venues.address }).from(venues).where(eq(venues.name, requestedVenue)).limit(1);
        if (foundVenue.length > 0) {
          nextVenueId = foundVenue[0].id;
          if (requestedVenueAddr && foundVenue[0].address !== requestedVenueAddr) {
            await db.update(venues).set({ address: requestedVenueAddr, cityId: nextCityId }).where(eq(venues.id, nextVenueId));
          }
        } else {
          const insertedVenue = await db
            .insert(venues)
            .values({
              cityId: nextCityId,
              name: requestedVenue,
              address: resolvedVenueAddress,
              capacity: 2500,
            })
            .returning({ id: venues.id });
          nextVenueId = insertedVenue[0].id;
        }
      } else if (requestedVenueAddr && requestedVenueAddr !== resolvedVenueAddress) {
        resolvedVenueAddress = requestedVenueAddr;
        await db.update(venues).set({ address: requestedVenueAddr }).where(eq(venues.id, nextVenueId));
      }

      const updateFields: Record<string, any> = {
        cityId: nextCityId,
        venueId: nextVenueId,
        updatedAt: new Date(),
      };
      if (typeof data.title === "string" && data.title.trim()) updateFields.title = data.title.trim();
      if (typeof data.dateDisplay === "string" && data.dateDisplay.trim()) updateFields.dateDisplay = data.dateDisplay.trim();
      else if (typeof data.date === "string" && data.date.trim()) updateFields.dateDisplay = data.date.trim();
      if (data.startDate) updateFields.startDate = parseCalendarDateNoonUtc(data.startDate, 30);
      if (data.endDate) updateFields.endDate = parseCalendarDateNoonUtc(data.endDate, 32);
      if (typeof data.hoursDisplay === "string" && data.hoursDisplay.trim()) updateFields.hoursDisplay = data.hoursDisplay.trim();
      if (typeof data.price === "string" && data.price.trim()) updateFields.priceDisplay = data.price.trim();
      else if (typeof data.priceDisplay === "string" && data.priceDisplay.trim()) updateFields.priceDisplay = data.priceDisplay.trim();
      if (typeof data.coverImageUrl === "string" && data.coverImageUrl.trim()) updateFields.coverImageUrl = data.coverImageUrl.trim();
      else if (typeof data.image === "string" && data.image.trim()) updateFields.coverImageUrl = data.image.trim();
      if (typeof data.status === "string" && data.status.trim()) updateFields.status = data.status.trim();
      if (data.isPublished !== undefined) updateFields.isPublished = Boolean(data.isPublished);
      if (data.isFeatured !== undefined) updateFields.isFeatured = Boolean(data.isFeatured);
      if (typeof data.leadStory === "string") updateFields.leadStory = data.leadStory;
      if (typeof data.description === "string") updateFields.description = data.description;
      if (data.visitorsExpected !== undefined) updateFields.visitorsExpected = Number(data.visitorsExpected);
      if (data.liveSessions !== undefined) updateFields.liveSessionsCount = Number(data.liveSessions);

      const [updated] = await db
        .update(events)
        .set(updateFields)
        .where(eq(events.id, id))
        .returning();

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      logger.info({ eventId: id, title: updated.title }, "Admin updated summit event in database.");

      return sendSuccess(
        res,
        {
          ...updated,
          city: resolvedCityName,
          venue: resolvedVenueName,
          venueAddress: resolvedVenueAddress,
          date: updated.dateDisplay,
          price: updated.priceDisplay,
          image: updated.coverImageUrl,
        },
        "Summit event updated successfully.",
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete a Summit Event cleanly in a single atomic DB statement + instant cache invalidation
   */
  static async deleteEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      if (!isUuid) {
        throw AppError.badRequest("Valid event UUID is required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) {
        throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");
      }

      // Single roundtrip PostgreSQL CTE removes child references safely & deletes the event cleanly
      const result = await db.execute(sql`
        WITH
          detach_spk AS (UPDATE public.speaker_applications SET assigned_event_id = NULL WHERE assigned_event_id = ${id}::uuid),
          del_ent AS (DELETE FROM public.entitlements WHERE event_id = ${id}::uuid),
          del_scans AS (DELETE FROM public.ticket_scans WHERE event_id = ${id}::uuid),
          del_tix AS (DELETE FROM public.tickets WHERE event_id = ${id}::uuid),
          del_torders AS (DELETE FROM public.ticket_orders WHERE event_id = ${id}::uuid),
          del_b2b AS (DELETE FROM public.b2b_meetings WHERE event_id = ${id}::uuid),
          del_bres AS (DELETE FROM public.booth_reservations WHERE event_booth_id IN (SELECT id FROM public.event_booths WHERE event_id = ${id}::uuid))
        DELETE FROM public.events WHERE id = ${id}::uuid RETURNING id, slug, title;
      `);

      const deletedRows = (result as any).rows || [];
      if (deletedRows.length === 0) {
        throw AppError.notFound("Summit event not found.");
      }

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      logger.info({ eventId: id, title: deletedRows[0].title }, "Admin deleted summit event from database.");

      return sendSuccess(res, { deleted: true, id, title: deletedRows[0].title }, "Summit event deleted.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get full Event Program (schedules) & Venue details for a specific Summit (Admin)
   */
  static async getEventProgram(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!UUID_RE.test(id)) throw AppError.badRequest("Valid event UUID is required.");

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const eventRows = await db
        .select({
          id: events.id,
          slug: events.slug,
          title: events.title,
          cityId: events.cityId,
          city: cities.name,
          venueId: venues.id,
          venueName: venues.name,
          venueAddress: venues.address,
          venueCapacity: venues.capacity,
          venueContactPhone: venues.contactPhone,
        })
        .from(events)
        .leftJoin(cities, eq(events.cityId, cities.id))
        .leftJoin(venues, eq(events.venueId, venues.id))
        .where(eq(events.id, id))
        .limit(1);

      if (eventRows.length === 0) throw AppError.notFound("Summit event not found.");

      const schedules = await db
        .select({
          id: eventSchedules.id,
          eventId: eventSchedules.eventId,
          timeSlot: eventSchedules.timeSlot,
          title: eventSchedules.title,
          location: eventSchedules.location,
          dayNumber: eventSchedules.dayNumber,
          orderIndex: eventSchedules.orderIndex,
        })
        .from(eventSchedules)
        .where(eq(eventSchedules.eventId, id))
        .orderBy(eventSchedules.dayNumber, eventSchedules.orderIndex, eventSchedules.timeSlot);

      return sendSuccess(res, {
        event: eventRows[0],
        venue: {
          id: eventRows[0].venueId,
          name: eventRows[0].venueName || "Convention Center",
          address: eventRows[0].venueAddress || `${eventRows[0].city || "Port-au-Prince"}, Haiti`,
          capacity: eventRows[0].venueCapacity ?? 2500,
          contactPhone: eventRows[0].venueContactPhone || "",
        },
        schedules,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update Venue & Location for a specific Summit (Admin)
   */
  static async updateEventVenue(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!UUID_RE.test(id)) throw AppError.badRequest("Valid event UUID is required.");

      const parsed = venueUpdateSchema.safeParse(req.body || {});
      if (!parsed.success) {
        throw AppError.badRequest(parsed.error.issues[0]?.message || "Invalid venue fields.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const evRows = await db
        .select({ id: events.id, cityId: events.cityId, venueId: events.venueId, title: events.title })
        .from(events)
        .where(eq(events.id, id))
        .limit(1);

      if (evRows.length === 0) throw AppError.notFound("Summit event not found.");
      const ev = evRows[0];

      const cleanName = sanitizeText(parsed.data.name, 160);
      const cleanAddress = sanitizeText(parsed.data.address, 260);
      const cleanPhone = parsed.data.contactPhone ? sanitizeText(parsed.data.contactPhone, 40) : null;
      const cleanCapacity = parsed.data.capacity ?? 2500;

      const [updatedVenue] = await db
        .update(venues)
        .set({
          name: cleanName,
          address: cleanAddress,
          capacity: cleanCapacity,
          contactPhone: cleanPhone,
        })
        .where(eq(venues.id, ev.venueId))
        .returning();

      await db.update(events).set({ updatedAt: new Date() }).where(eq(events.id, id));

      await db
        .insert(auditLogs)
        .values({
          userId: (req as any).user?.id || null,
          action: "EVENT_VENUE_UPDATED",
          entity: "venues",
          entityId: ev.venueId,
          details: JSON.stringify({ eventId: id, title: ev.title, venueName: cleanName, address: cleanAddress }),
        })
        .catch(() => {});

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      return sendSuccess(res, updatedVenue, "Summit venue & location updated in database.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Add a Program Schedule entry to a specific Summit (Admin)
   */
  static async createEventSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!UUID_RE.test(id)) throw AppError.badRequest("Valid event UUID is required.");

      const parsed = scheduleEntrySchema.safeParse(req.body || {});
      if (!parsed.success) {
        throw AppError.badRequest(parsed.error.issues[0]?.message || "Invalid schedule entry.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const evRows = await db.select({ id: events.id, title: events.title }).from(events).where(eq(events.id, id)).limit(1);
      if (evRows.length === 0) throw AppError.notFound("Summit event not found.");

      const existingCountRows = await db
        .select({ count: sql<number>`count(*)` })
        .from(eventSchedules)
        .where(eq(eventSchedules.eventId, id));
      const nextOrder = parsed.data.orderIndex ?? Number(existingCountRows[0]?.count || 0);

      const [created] = await db
        .insert(eventSchedules)
        .values({
          eventId: id,
          timeSlot: sanitizeText(parsed.data.timeSlot, 40),
          title: sanitizeText(parsed.data.title, 200),
          location: sanitizeText(parsed.data.location || "Grand Hall", 120),
          dayNumber: parsed.data.dayNumber,
          orderIndex: nextOrder,
        })
        .returning();

      await db
        .update(events)
        .set({ liveSessionsCount: Number(existingCountRows[0]?.count || 0) + 1, updatedAt: new Date() })
        .where(eq(events.id, id));

      await db
        .insert(auditLogs)
        .values({
          userId: (req as any).user?.id || null,
          action: "EVENT_SCHEDULE_CREATED",
          entity: "event_schedules",
          entityId: created.id,
          details: JSON.stringify({ eventId: id, title: created.title, timeSlot: created.timeSlot }),
        })
        .catch(() => {});

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      return sendSuccess(res, created, "Program session added to summit.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit a Program Schedule entry for a specific Summit (Admin)
   */
  static async updateEventSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      const scheduleId = String(req.params.scheduleId || "").trim();
      if (!UUID_RE.test(id) || !UUID_RE.test(scheduleId)) {
        throw AppError.badRequest("Valid event UUID and schedule UUID are required.");
      }

      const parsed = scheduleEntrySchema.partial().safeParse(req.body || {});
      if (!parsed.success) {
        throw AppError.badRequest(parsed.error.issues[0]?.message || "Invalid schedule entry.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const updateFields: Record<string, any> = {};
      if (parsed.data.timeSlot !== undefined) updateFields.timeSlot = sanitizeText(parsed.data.timeSlot, 40);
      if (parsed.data.title !== undefined) updateFields.title = sanitizeText(parsed.data.title, 200);
      if (parsed.data.location !== undefined) updateFields.location = sanitizeText(parsed.data.location, 120);
      if (parsed.data.dayNumber !== undefined) updateFields.dayNumber = parsed.data.dayNumber;
      if (parsed.data.orderIndex !== undefined) updateFields.orderIndex = parsed.data.orderIndex;

      if (Object.keys(updateFields).length === 0) {
        throw AppError.badRequest("No schedule fields provided to update.");
      }

      const [updated] = await db
        .update(eventSchedules)
        .set(updateFields)
        .where(and(eq(eventSchedules.id, scheduleId), eq(eventSchedules.eventId, id)))
        .returning();

      if (!updated) throw AppError.notFound("Program session not found for this summit.");

      await db.update(events).set({ updatedAt: new Date() }).where(eq(events.id, id));

      await db
        .insert(auditLogs)
        .values({
          userId: (req as any).user?.id || null,
          action: "EVENT_SCHEDULE_UPDATED",
          entity: "event_schedules",
          entityId: scheduleId,
          details: JSON.stringify({ eventId: id, ...updateFields }),
        })
        .catch(() => {});

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      return sendSuccess(res, updated, "Program session updated.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete a Program Schedule entry from a specific Summit (Admin)
   */
  static async deleteEventSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      const scheduleId = String(req.params.scheduleId || "").trim();
      if (!UUID_RE.test(id) || !UUID_RE.test(scheduleId)) {
        throw AppError.badRequest("Valid event UUID and schedule UUID are required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db
        .delete(eventSchedules)
        .where(and(eq(eventSchedules.id, scheduleId), eq(eventSchedules.eventId, id)))
        .returning();

      if (!deleted) throw AppError.notFound("Program session not found for this summit.");

      const remaining = await db
        .select({ count: sql<number>`count(*)` })
        .from(eventSchedules)
        .where(eq(eventSchedules.eventId, id));

      await db
        .update(events)
        .set({ liveSessionsCount: Number(remaining[0]?.count || 0), updatedAt: new Date() })
        .where(eq(events.id, id));

      await db
        .insert(auditLogs)
        .values({
          userId: (req as any).user?.id || null,
          action: "EVENT_SCHEDULE_DELETED",
          entity: "event_schedules",
          entityId: scheduleId,
          details: JSON.stringify({ eventId: id, title: deleted.title }),
        })
        .catch(() => {});

      await Promise.all([
        redisClient.incr("cache:v:admin"),
        redisClient.incr("cache:v:events"),
      ]).catch(() => {});

      return sendSuccess(res, { id: deleted.id }, "Program session deleted.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List registered exhibitors for review and approval
   */
  static async listExhibitors(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const rows = await db
          .select({
            id: exhibitorProfiles.id,
            organizationId: organizations.id,
            ownerId: organizations.ownerId,
            name: organizations.name,
            email: organizations.email,
            phone: organizations.phone,
            website: organizations.website,
            category: businessCategories.name,
            city: organizations.city,
            logoUrl: organizations.logoUrl,
            pitch: exhibitorProfiles.pitch,
            story: exhibitorProfiles.story,
            status: exhibitorProfiles.verificationStatus,
            isPublished: exhibitorProfiles.isPublished,
            description: exhibitorProfiles.story,
            createdAt: organizations.createdAt,
          })
          .from(exhibitorProfiles)
          .innerJoin(organizations, eq(exhibitorProfiles.organizationId, organizations.id))
          .leftJoin(businessCategories, eq(exhibitorProfiles.categoryId, businessCategories.id))
          .orderBy(desc(organizations.createdAt));

        return sendSuccess(
          res,
          rows.map((r) => ({ ...r, category: r.category || "General Business" })),
        );
      }

      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Approve an exhibitor application and sync owner's EXHIBITOR account role
   */
  static async approveExhibitor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const isConnected = await checkDatabaseConnection();
      let ownerId: string | null = null;

      if (isConnected) {
        const existing = await db
          .select({
            profileId: exhibitorProfiles.id,
            orgId: organizations.id,
            ownerId: organizations.ownerId,
            name: organizations.name,
            email: organizations.email,
            city: organizations.city,
            pitch: exhibitorProfiles.pitch,
          })
          .from(exhibitorProfiles)
          .innerJoin(organizations, eq(exhibitorProfiles.organizationId, organizations.id))
          .where(eq(exhibitorProfiles.id, id))
          .limit(1);

        if (existing.length === 0) throw AppError.notFound("Exhibitor record not found.");
        ownerId = existing[0].ownerId;

        await Promise.all([
          db
            .update(exhibitorProfiles)
            .set({ verificationStatus: "verified", isPublished: true, updatedAt: new Date() })
            .where(eq(exhibitorProfiles.id, id)),
          db
            .update(organizations)
            .set({ isVerified: true, status: "active", updatedAt: new Date() })
            .where(eq(organizations.id, existing[0].orgId)),
        ]);

        await RolesService.syncDomainLifecycleToUserAccount({
          userId: ownerId,
          email: existing[0].email,
          roleName: "EXHIBITOR",
          lifecycle: "approve",
          organization: existing[0].name,
          city: existing[0].city,
          profileData: { pitch: existing[0].pitch },
          actorUserId: req.user?.id,
          ipAddress: req.ip,
        });

        await AdminController.bumpPlatformCaches(ownerId);
      }

      return sendSuccess(res, { id, status: "verified", ownerId }, "Exhibitor application approved and synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Reject an exhibitor application and sync owner's account
   */
  static async rejectExhibitor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const isConnected = await checkDatabaseConnection();
      let ownerId: string | null = null;

      if (isConnected) {
        const existing = await db
          .select({
            profileId: exhibitorProfiles.id,
            orgId: organizations.id,
            ownerId: organizations.ownerId,
            name: organizations.name,
            email: organizations.email,
            city: organizations.city,
          })
          .from(exhibitorProfiles)
          .innerJoin(organizations, eq(exhibitorProfiles.organizationId, organizations.id))
          .where(eq(exhibitorProfiles.id, id))
          .limit(1);

        if (existing.length === 0) throw AppError.notFound("Exhibitor record not found.");
        ownerId = existing[0].ownerId;

        await Promise.all([
          db
            .update(exhibitorProfiles)
            .set({ verificationStatus: "rejected", isPublished: false, updatedAt: new Date() })
            .where(eq(exhibitorProfiles.id, id)),
          db
            .update(organizations)
            .set({ isVerified: false, updatedAt: new Date() })
            .where(eq(organizations.id, existing[0].orgId)),
        ]);

        await RolesService.syncDomainLifecycleToUserAccount({
          userId: ownerId,
          email: existing[0].email,
          roleName: "EXHIBITOR",
          lifecycle: "reject",
          organization: existing[0].name,
          city: existing[0].city,
          actorUserId: req.user?.id,
          ipAddress: req.ip,
        });

        await AdminController.bumpPlatformCaches(ownerId);
      }

      return sendSuccess(res, { id, status: "rejected", ownerId }, "Exhibitor application rejected and synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit exhibitor profile & organization details + sync owner user account
   */
  static async updateExhibitor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid exhibitor UUID is required.");

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db
        .select({
          profileId: exhibitorProfiles.id,
          organizationId: organizations.id,
          ownerId: organizations.ownerId,
          name: organizations.name,
          email: organizations.email,
          phone: organizations.phone,
          website: organizations.website,
          city: organizations.city,
          logoUrl: organizations.logoUrl,
          pitch: exhibitorProfiles.pitch,
          story: exhibitorProfiles.story,
          status: exhibitorProfiles.verificationStatus,
          isPublished: exhibitorProfiles.isPublished,
        })
        .from(exhibitorProfiles)
        .innerJoin(organizations, eq(exhibitorProfiles.organizationId, organizations.id))
        .where(eq(exhibitorProfiles.id, id))
        .limit(1);

      if (existing.length === 0) throw AppError.notFound("Exhibitor record not found.");
      const cur = existing[0];

      const { name, city, email, phone, website, logoUrl, pitch, story, description, status, isPublished } = req.body;
      const nextStatus = status !== undefined ? String(status).toLowerCase() : cur.status;
      if (!["pending", "verified", "rejected"].includes(nextStatus)) {
        throw AppError.badRequest("status must be 'pending', 'verified', or 'rejected'.");
      }

      const nextName = name !== undefined ? String(name).trim() || cur.name : cur.name;
      const nextCity = city !== undefined ? String(city).trim() || cur.city : cur.city;
      const nextEmail = email !== undefined ? String(email).trim().toLowerCase() || cur.email : cur.email;
      const nextPhone = phone !== undefined ? String(phone).trim() || null : cur.phone;
      const nextWebsite = website !== undefined ? sanitizeExternalUrl(website, "Website URL") : cur.website;
      const nextLogoUrl = logoUrl !== undefined ? sanitizeMediaUrl(logoUrl, "Exhibitor logo") : cur.logoUrl;
      const nextPitch = pitch !== undefined ? String(pitch).trim() : cur.pitch;
      const nextStory = (story ?? description) !== undefined ? String(story ?? description).trim() : cur.story;
      const nextIsPublished =
        isPublished !== undefined
          ? Boolean(isPublished)
          : nextStatus === "rejected"
            ? false
            : nextStatus === "verified" && status !== undefined
              ? true
              : cur.isPublished;

      await Promise.all([
        db
          .update(organizations)
          .set({
            name: nextName,
            city: nextCity,
            email: nextEmail,
            phone: nextPhone,
            website: nextWebsite,
            logoUrl: nextLogoUrl,
            bio: nextStory,
            isVerified: nextStatus === "verified",
            status: nextStatus === "rejected" ? "suspended" : "active",
            updatedAt: new Date(),
          })
          .where(eq(organizations.id, cur.organizationId)),
        db
          .update(exhibitorProfiles)
          .set({
            pitch: nextPitch,
            story: nextStory,
            verificationStatus: nextStatus,
            isPublished: nextIsPublished,
            updatedAt: new Date(),
          })
          .where(eq(exhibitorProfiles.id, id)),
      ]);

      await RolesService.syncDomainLifecycleToUserAccount({
        userId: cur.ownerId,
        email: nextEmail,
        roleName: "EXHIBITOR",
        lifecycle: nextStatus === "verified" ? "approve" : nextStatus === "rejected" ? "reject" : "update",
        organization: nextName,
        city: nextCity,
        profileData: { pitch: nextPitch, story: nextStory },
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(cur.ownerId);

      return sendSuccess(
        res,
        {
          id,
          organizationId: cur.organizationId,
          ownerId: cur.ownerId,
          name: nextName,
          category: nextCity,
          city: nextCity,
          email: nextEmail,
          phone: nextPhone,
          website: nextWebsite,
          logoUrl: nextLogoUrl,
          pitch: nextPitch,
          story: nextStory,
          description: nextStory,
          status: nextStatus,
          isPublished: nextIsPublished,
        },
        "Exhibitor updated and synced to user account.",
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a new Exhibitor organization & profile from Admin Dashboard and sync owner account
   */
  static async createExhibitor(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const {
        name,
        ownerName,
        email,
        phone,
        city = "Port-au-Prince",
        website,
        logoUrl,
        pitch,
        story,
        description,
        status = "verified",
        isPublished = true,
      } = req.body || {};

      const cleanName = String(name || "").trim();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!cleanName || !cleanEmail) {
        throw AppError.badRequest("Organization name and email are required to add an exhibitor.");
      }
      const nextStatus = ["pending", "verified", "rejected"].includes(String(status).toLowerCase())
        ? String(status).toLowerCase()
        : "verified";
      const safeWebsite = sanitizeExternalUrl(website, "Website URL");
      const safeLogo = sanitizeMediaUrl(logoUrl, "Exhibitor logo");
      const cleanCity = String(city || "Port-au-Prince").trim();
      const cleanStory = String(story || description || `${cleanName} exhibits at Haitian Business Summit.`).trim();
      const cleanPitch = String(pitch || `${cleanName} — HBS Featured Exhibitor`).trim();

      let ownerId = await RolesService.findUserIdByUserOrEmail(undefined, cleanEmail);
      if (!ownerId) {
        ownerId = `usr_${crypto.randomUUID()}`;
        const tempPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
        await db.insert(users).values({
          id: ownerId,
          name: String(ownerName || cleanName).trim(),
          email: cleanEmail,
          role: "EXHIBITOR",
          status: "active",
          phone: phone ? String(phone).trim() : null,
          preferredLanguage: "en",
        });
        await Promise.all([
          db.insert(accounts).values({
            id: `acc_${crypto.randomUUID()}`,
            accountId: cleanEmail,
            providerId: "credential",
            userId: ownerId,
            password: tempPasswordHash,
          }),
          RolesService.ensureUserRoleRecord(ownerId, "VISITOR", req.user?.id),
          RolesService.ensureUserRoleRecord(ownerId, "EXHIBITOR", req.user?.id),
        ]);
      }

      const [org] = await db
        .insert(organizations)
        .values({
          name: cleanName,
          slug: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-5)}`,
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          website: safeWebsite,
          city: cleanCity,
          logoUrl: safeLogo,
          bio: cleanStory,
          isVerified: nextStatus === "verified",
          status: nextStatus === "rejected" ? "suspended" : "active",
          ownerId,
        })
        .returning();

      const [profile] = await db
        .insert(exhibitorProfiles)
        .values({
          organizationId: org.id,
          pitch: cleanPitch,
          story: cleanStory,
          verificationStatus: nextStatus,
          isPublished: nextStatus === "rejected" ? false : Boolean(isPublished),
        })
        .returning();

      await RolesService.syncDomainLifecycleToUserAccount({
        userId: ownerId,
        email: cleanEmail,
        name: String(ownerName || cleanName).trim(),
        roleName: "EXHIBITOR",
        lifecycle: nextStatus === "verified" ? "approve" : nextStatus === "rejected" ? "reject" : "update",
        organization: cleanName,
        city: cleanCity,
        profileData: { pitch: cleanPitch, story: cleanStory },
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(ownerId);

      return sendSuccess(
        res,
        {
          id: profile.id,
          organizationId: org.id,
          ownerId,
          name: org.name,
          category: "General Business",
          city: org.city,
          email: org.email,
          phone: org.phone,
          website: org.website,
          logoUrl: org.logoUrl,
          pitch: profile.pitch,
          story: profile.story,
          description: profile.story,
          status: profile.verificationStatus,
          isPublished: profile.isPublished,
          createdAt: org.createdAt,
        },
        "Exhibitor added and synced with owner account.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete exhibitor profile & organization permanently and revoke EXHIBITOR role on owner account
   */
  static async deleteExhibitor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid exhibitor UUID is required.");

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db
        .select({
          profileId: exhibitorProfiles.id,
          organizationId: organizations.id,
          ownerId: organizations.ownerId,
          name: organizations.name,
          email: organizations.email,
        })
        .from(exhibitorProfiles)
        .innerJoin(organizations, eq(exhibitorProfiles.organizationId, organizations.id))
        .where(eq(exhibitorProfiles.id, id))
        .limit(1);

      if (existing.length === 0) throw AppError.notFound("Exhibitor record not found.");
      const cur = existing[0];

      await pool.query(
        `WITH
          del_hist AS (DELETE FROM public.booth_reservation_history WHERE reservation_id IN (SELECT id FROM public.booth_reservations WHERE organization_id = $1::uuid)),
          del_bres AS (DELETE FROM public.booth_reservations WHERE organization_id = $1::uuid),
          del_prods AS (DELETE FROM public.products WHERE organization_id = $1::uuid),
          del_docs AS (DELETE FROM public.exhibitor_documents WHERE organization_id = $1::uuid),
          del_mem AS (DELETE FROM public.organization_members WHERE organization_id = $1::uuid),
          del_prof AS (DELETE FROM public.exhibitor_profiles WHERE id = $2::uuid)
        DELETE FROM public.organizations WHERE id = $1::uuid`,
        [cur.organizationId, id],
      );

      await RolesService.syncDomainLifecycleToUserAccount({
        userId: cur.ownerId,
        email: cur.email,
        roleName: "EXHIBITOR",
        lifecycle: "delete",
        organization: cur.name,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(cur.ownerId);

      return sendSuccess(res, { deleted: true, id, name: cur.name }, "Exhibitor deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all registered participants / visitors (with role & status info)
   */
  static async listVisitors(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const [allUsers, allAssigned] = await Promise.all([
          db
            .select({
              id: users.id,
              name: users.name,
              email: users.email,
              phone: users.phone,
              role: users.role,
              status: users.status,
              createdAt: users.createdAt,
            })
            .from(users)
            .orderBy(desc(users.createdAt)),
          db
            .select({
              userId: userRoles.userId,
              roleName: roles.name,
            })
            .from(userRoles)
            .innerJoin(roles, eq(userRoles.roleId, roles.id)),
        ]);

        const rolesByUser = new Map<string, string[]>();
        for (const r of allAssigned) {
          const arr = rolesByUser.get(r.userId) || [];
          arr.push(r.roleName);
          rolesByUser.set(r.userId, arr);
        }

        const participantList = allUsers
          .filter((u) => !isSingleAdminEmail(u.email))
          .map((u) => {
            const sanitizedRoles = RolesService.sanitizeAssignedRoles(u.email, u.role, rolesByUser.get(u.id) || []);
            return {
              ...u,
              roles: sanitizedRoles,
            };
          });

        return sendSuccess(res, participantList);
      }

      const memVisitors = Array.from(memoryUserStore.values())
        .filter((u) => !isSingleAdminEmail(u.email))
        .map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone || null,
          role: u.role || "VISITOR",
          roles: u.roles || [u.role || "VISITOR"],
          status: u.status || "active",
          createdAt: u.createdAt,
        }));

      return sendSuccess(res, memVisitors);
    } catch (err) {
      next(err);
    }
  }

  /**
   * List issued tickets
   */
  static async listTickets(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const ticketList = await db
          .select({
            id: tickets.id,
            ticketCode: tickets.ticketCode,
            status: tickets.status,
            attendeeName: users.name,
            attendeeEmail: users.email,
            eventTitle: events.title,
            price: events.priceDisplay,
            createdAt: tickets.createdAt,
          })
          .from(tickets)
          .leftJoin(users, eq(tickets.userId, users.id))
          .leftJoin(events, eq(tickets.eventId, events.id))
          .orderBy(desc(tickets.createdAt));

        return sendSuccess(res, ticketList);
      }

      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  /**
   * List payment orders
   */
  static async listPayments(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const orders = await db
          .select({
            id: paymentOrders.id,
            referenceId: paymentOrders.referenceId,
            orderType: paymentOrders.orderType,
            amount: paymentOrders.amount,
            currency: paymentOrders.currency,
            status: paymentOrders.status,
            provider: paymentOrders.provider,
            metadata: paymentOrders.metadata,
            customerName: users.name,
            customerEmail: users.email,
            createdAt: paymentOrders.createdAt,
          })
          .from(paymentOrders)
          .leftJoin(users, eq(paymentOrders.userId, users.id))
          .orderBy(desc(paymentOrders.createdAt));

        return sendSuccess(res, orders);
      }

      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all speaker applications
   */
  static async listSpeakers(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select()
          .from(speakerApplications)
          .orderBy(desc(speakerApplications.createdAt));
        return sendSuccess(res, list);
      }
      return sendSuccess(res, Array.from(memorySpeakersStore.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a speaker from Admin Dashboard (published immediately by default) & sync user account
   */
  static async createSpeaker(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const fullName = String(b.fullName || "").trim();
      const email = String(b.email || "").trim().toLowerCase();
      const phone = String(b.phone || "+509 3000 0000").trim();
      const city = String(b.city || "Port-au-Prince").trim();
      const organization = String(b.organization || "").trim();
      const position = String(b.position || "Keynote Speaker").trim();
      const proposedTopic = String(b.proposedTopic || "").trim();
      const biography = String(b.biography || b.presentationSummary || "").trim();
      const presentationSummary = String(b.presentationSummary || biography || proposedTopic).trim();

      if (!fullName || !email || !organization || !proposedTopic) {
        throw AppError.badRequest("Full name, email, organization, and topic are required.");
      }

      const safePhotoUrl = sanitizeMediaUrl(b.photoUrl, "Professional headshot photo");
      const safeLinkedinUrl = sanitizeExternalUrl(b.linkedinUrl, "LinkedIn / Portfolio URL");
      const nextStatus = b.status ? String(b.status).toLowerCase() : "approved";
      const nextIsPublished =
        b.isPublished !== undefined ? Boolean(b.isPublished) : nextStatus === "approved" || nextStatus === "assigned";

      const linkedUserId = await RolesService.findUserIdByUserOrEmail(undefined, email);

      const [created] = await db
        .insert(speakerApplications)
        .values({
          userId: linkedUserId,
          fullName,
          email,
          phone,
          country: String(b.country || "Haiti").trim(),
          city,
          organization,
          position,
          biography,
          expertise: String(b.expertise || position).trim(),
          proposedTopic,
          presentationSummary,
          preferredCities: Array.isArray(b.preferredCities) ? b.preferredCities : [city],
          speakingFormat: String(b.speakingFormat || "keynote").trim(),
          photoUrl: safePhotoUrl,
          linkedinUrl: safeLinkedinUrl,
          availability: b.availability || "Confirmed by HBS Admin",
          status: nextStatus,
          isPublished: nextIsPublished,
          adminNotes: b.adminNotes || null,
        })
        .returning();

      memorySpeakersStore.set(created.id, created);

      if (linkedUserId) {
        const lifecycle = nextStatus === "approved" || nextStatus === "assigned" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: linkedUserId,
          email,
          name: fullName,
          roleName: "SPEAKER",
          lifecycle,
          organization,
          city,
          profileData: { proposedTopic, speakingFormat: created.speakingFormat, position, photoUrl: created.photoUrl },
          actorUserId: req.user?.id,
          reviewNotes: created.adminNotes,
          ipAddress: req.ip,
        });
      }

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, created, "Speaker added and synced.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update speaker application status & assignment
   */
  static async updateSpeakerStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { status, adminNotes, assignedEventId, assignedSessionId, isPublished } = req.body;
      const isConnected = await checkDatabaseConnection();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      let targetRecord: any;
      if (isConnected && isUuid) {
        try {
          const curRows = await db.select().from(speakerApplications).where(eq(speakerApplications.id, id)).limit(1);
          const curStatus = String(curRows[0]?.status || "submitted").toLowerCase();
          const nextStatus = status
            ? status.toLowerCase()
            : isPublished === true && ["submitted", "under_review", "shortlisted"].includes(curStatus)
              ? "approved"
              : curStatus;
          const nextPublished =
            isPublished !== undefined
              ? Boolean(isPublished)
              : nextStatus === "approved"
                ? true
                : nextStatus === "rejected"
                  ? false
                  : Boolean(curRows[0]?.isPublished);

          const [updated] = await db
            .update(speakerApplications)
            .set({
              status: nextStatus,
              isPublished: nextPublished,
              adminNotes: adminNotes !== undefined ? adminNotes : undefined,
              assignedEventId: assignedEventId !== undefined ? assignedEventId || null : undefined,
              assignedSessionId: assignedSessionId !== undefined ? assignedSessionId || null : undefined,
              updatedAt: new Date(),
            })
            .where(eq(speakerApplications.id, id))
            .returning();
          if (updated) targetRecord = updated;
        } catch (dbErr) {
          // fallback to memory
        }
      }

      if (!targetRecord) {
        const mem = memorySpeakersStore.get(id);
        if (mem) {
          if (status) mem.status = status;
          if (adminNotes !== undefined) mem.adminNotes = adminNotes;
          if (isPublished !== undefined) mem.isPublished = Boolean(isPublished);
          targetRecord = mem;
        }
      }

      if (!targetRecord) {
        throw AppError.notFound("Speaker application not found.");
      }

      const normalizedStatus = String(status || targetRecord.status || "approved").toLowerCase();
      const enriched = {
        ...targetRecord,
        status: status || targetRecord.status || "APPROVED",
        isPublished: isPublished !== undefined ? Boolean(isPublished) : Boolean(targetRecord.isPublished ?? (normalizedStatus === "approved")),
      };
      memorySpeakersStore.set(id, enriched);
      if (isConnected) {
        const lifecycle = normalizedStatus === "approved" ? "approve" : normalizedStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: targetRecord?.userId,
          email: targetRecord?.email,
          name: targetRecord?.fullName,
          roleName: "SPEAKER",
          lifecycle,
          organization: targetRecord?.organization,
          city: targetRecord?.city,
          profileData: {
            proposedTopic: targetRecord?.proposedTopic,
            speakingFormat: targetRecord?.speakingFormat,
            position: targetRecord?.position,
          },
          actorUserId: req.user?.id,
          reviewNotes: adminNotes,
          ipAddress: req.ip,
        });
        await AdminController.bumpPlatformCaches(targetRecord?.userId);
      }

      return sendSuccess(res, enriched, `Speaker updated successfully.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit speaker application fields permanently and sync user account
   */
  static async updateSpeaker(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid speaker UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(speakerApplications).where(eq(speakerApplications.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Speaker application not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextStatus = b.status !== undefined ? String(b.status).toLowerCase() : cur.status;
      const nextPhotoUrl = b.photoUrl !== undefined ? sanitizeMediaUrl(b.photoUrl, "Professional headshot photo") : cur.photoUrl;
      const nextLinkedinUrl = b.linkedinUrl !== undefined ? sanitizeExternalUrl(b.linkedinUrl, "LinkedIn URL") : cur.linkedinUrl;
      const nextPublished =
        b.isPublished !== undefined
          ? Boolean(b.isPublished)
          : nextStatus === "rejected"
            ? false
            : nextStatus === "approved" && b.status !== undefined && cur.status !== "approved"
              ? true
              : cur.isPublished;

      const [updated] = await db
        .update(speakerApplications)
        .set({
          fullName: b.fullName !== undefined ? String(b.fullName).trim() || cur.fullName : cur.fullName,
          email: b.email !== undefined ? String(b.email).trim().toLowerCase() || cur.email : cur.email,
          phone: b.phone !== undefined ? String(b.phone).trim() || cur.phone : cur.phone,
          country: b.country !== undefined ? String(b.country).trim() || cur.country : cur.country,
          city: b.city !== undefined ? String(b.city).trim() || cur.city : cur.city,
          organization: b.organization !== undefined ? String(b.organization).trim() || cur.organization : cur.organization,
          position: b.position !== undefined ? String(b.position).trim() || cur.position : cur.position,
          biography: b.biography !== undefined ? String(b.biography).trim() : cur.biography,
          expertise: b.expertise !== undefined ? String(b.expertise).trim() : cur.expertise,
          proposedTopic: b.proposedTopic !== undefined ? String(b.proposedTopic).trim() || cur.proposedTopic : cur.proposedTopic,
          presentationSummary: b.presentationSummary !== undefined ? String(b.presentationSummary).trim() : cur.presentationSummary,
          speakingFormat: b.speakingFormat !== undefined ? String(b.speakingFormat).trim() || cur.speakingFormat : cur.speakingFormat,
          photoUrl: nextPhotoUrl,
          linkedinUrl: nextLinkedinUrl,
          isPublished: nextPublished,
          status: nextStatus,
          adminNotes: b.adminNotes !== undefined ? b.adminNotes : cur.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(speakerApplications.id, id))
        .returning();

      memorySpeakersStore.set(id, updated);

      const lifecycle =
        nextStatus === "approved" || nextStatus === "assigned"
          ? "approve"
          : nextStatus === "rejected"
            ? "reject"
            : "update";
      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: updated.userId,
        email: updated.email,
        name: updated.fullName,
        roleName: "SPEAKER",
        lifecycle,
        organization: updated.organization,
        city: updated.city,
        profileData: {
          proposedTopic: updated.proposedTopic,
          speakingFormat: updated.speakingFormat,
          position: updated.position,
        },
        actorUserId: req.user?.id,
        reviewNotes: updated.adminNotes,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, updated, "Speaker application updated and synced to user account.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete speaker application permanently and revoke SPEAKER role/profile on user account
   */
  static async deleteSpeaker(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid speaker UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(speakerApplications).where(eq(speakerApplications.id, id)).returning();
      if (!deleted) throw AppError.notFound("Speaker application not found.");
      memorySpeakersStore.delete(id);

      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: deleted.userId,
        email: deleted.email,
        name: deleted.fullName,
        roleName: "SPEAKER",
        lifecycle: "delete",
        organization: deleted.organization,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, { deleted: true, id }, "Speaker application deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List partner applications
   */
  static async listPartners(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select()
          .from(partnerApplications)
          .orderBy(desc(partnerApplications.createdAt));
        return sendSuccess(res, list);
      }
      return sendSuccess(res, Array.from(memoryPartnersStore.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a Partner from Admin Dashboard (published immediately by default) & sync user account
   */
  static async createPartner(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const organizationName = String(b.organizationName || "").trim();
      const contactName = String(b.contactName || organizationName).trim();
      const email = String(b.email || "").trim().toLowerCase();

      if (!organizationName || !email) {
        throw AppError.badRequest("Organization name and email are required to add a partner.");
      }

      const safeLogoUrl = sanitizeMediaUrl(b.logoUrl, "Organization logo");
      const safeWebsiteUrl = sanitizeExternalUrl(b.websiteUrl, "Website URL");
      const nextStatus = b.status ? String(b.status).toLowerCase() : "approved";
      const nextIsPublished = b.isPublished !== undefined ? Boolean(b.isPublished) : nextStatus === "approved";
      const city = String(b.city || "Port-au-Prince").trim();

      const linkedUserId = await RolesService.findUserIdByUserOrEmail(undefined, email);

      const [created] = await db
        .insert(partnerApplications)
        .values({
          userId: linkedUserId,
          organizationName,
          organizationType: String(b.organizationType || "corporate").trim(),
          websiteUrl: safeWebsiteUrl,
          contactName,
          email,
          phone: String(b.phone || "+509 3000 0000").trim(),
          city,
          description: String(b.description || `${organizationName} — Official HBS Strategic Partner.`).trim(),
          partnershipObjectives: String(b.partnershipObjectives || "Strategic ecosystem collaboration across Haiti.").trim(),
          proposedContribution: String(b.proposedContribution || "Institutional backing and business network engagement.").trim(),
          preferredCities: Array.isArray(b.preferredCities) ? b.preferredCities : [city],
          logoUrl: safeLogoUrl,
          status: nextStatus,
          isPublished: nextIsPublished,
          adminNotes: b.adminNotes || null,
        })
        .returning();

      memoryPartnersStore.set(created.id, created);

      if (linkedUserId) {
        const lifecycle = nextStatus === "approved" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: linkedUserId,
          email,
          name: contactName,
          roleName: "PARTNER",
          lifecycle,
          organization: organizationName,
          city,
          profileData: {
            organizationType: created.organizationType,
            partnershipObjectives: created.partnershipObjectives,
            logoUrl: created.logoUrl,
          },
          actorUserId: req.user?.id,
          reviewNotes: created.adminNotes,
          ipAddress: req.ip,
        });
      }

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, created, "Partner added and synced.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update partner application lifecycle
   */
  static async updatePartnerStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { status, adminNotes, isPublished } = req.body;
      const isConnected = await checkDatabaseConnection();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      let targetRecord: any;
      if (isConnected && isUuid) {
        try {
          const curRows = await db.select().from(partnerApplications).where(eq(partnerApplications.id, id)).limit(1);
          const curStatus = String(curRows[0]?.status || "submitted").toLowerCase();
          const nextStatus = status
            ? status.toLowerCase()
            : isPublished === true && ["submitted", "under_review", "more_info_needed"].includes(curStatus)
              ? "approved"
              : curStatus;
          const nextPublished =
            isPublished !== undefined
              ? Boolean(isPublished)
              : nextStatus === "approved"
                ? true
                : nextStatus === "rejected"
                  ? false
                  : Boolean(curRows[0]?.isPublished);

          const [updated] = await db
            .update(partnerApplications)
            .set({
              status: nextStatus,
              adminNotes: adminNotes !== undefined ? adminNotes : undefined,
              isPublished: nextPublished,
              updatedAt: new Date(),
            })
            .where(eq(partnerApplications.id, id))
            .returning();
          if (updated) targetRecord = updated;
        } catch (dbErr) {
          // fallback to memory
        }
      }

      if (!targetRecord) {
        const mem = memoryPartnersStore.get(id);
        if (mem) {
          if (status) mem.status = status;
          if (isPublished !== undefined) mem.isPublished = Boolean(isPublished);
          targetRecord = mem;
        }
      }

      if (!targetRecord) {
        throw AppError.notFound("Partner application not found.");
      }

      const normalizedStatus = String(status || targetRecord.status || "approved").toLowerCase();
      const enriched = {
        ...targetRecord,
        status: status || targetRecord.status || "APPROVED",
        isPublished: isPublished !== undefined ? Boolean(isPublished) : Boolean(targetRecord.isPublished ?? (normalizedStatus === "approved")),
      };
      memoryPartnersStore.set(id, enriched);
      if (isConnected) {
        const lifecycle = normalizedStatus === "approved" ? "approve" : normalizedStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: targetRecord?.userId,
          email: targetRecord?.email,
          name: targetRecord?.contactName,
          roleName: "PARTNER",
          lifecycle,
          organization: targetRecord?.organizationName,
          city: targetRecord?.city,
          profileData: {
            organizationType: targetRecord?.organizationType,
            partnershipObjectives: targetRecord?.partnershipObjectives,
          },
          actorUserId: req.user?.id,
          reviewNotes: adminNotes,
          ipAddress: req.ip,
        });
        await AdminController.bumpPlatformCaches(targetRecord?.userId);
      }

      return sendSuccess(res, enriched, `Partner application updated successfully.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit partner proposal permanently and sync user account
   */
  static async updatePartner(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid partner UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(partnerApplications).where(eq(partnerApplications.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Partner application not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextStatus = b.status !== undefined ? String(b.status).toLowerCase() : cur.status;
      const nextLogoUrl = b.logoUrl !== undefined ? sanitizeMediaUrl(b.logoUrl, "Organization logo") : cur.logoUrl;
      const nextWebsiteUrl = b.websiteUrl !== undefined ? sanitizeExternalUrl(b.websiteUrl, "Website URL") : cur.websiteUrl;
      const nextIsPublished =
        b.isPublished !== undefined
          ? Boolean(b.isPublished)
          : nextStatus === "rejected"
            ? false
            : nextStatus === "approved" && b.status !== undefined && cur.status !== "approved"
              ? true
              : cur.isPublished;

      const [updated] = await db
        .update(partnerApplications)
        .set({
          organizationName: b.organizationName !== undefined ? String(b.organizationName).trim() || cur.organizationName : cur.organizationName,
          organizationType: b.organizationType !== undefined ? String(b.organizationType).trim() || cur.organizationType : cur.organizationType,
          websiteUrl: nextWebsiteUrl,
          logoUrl: nextLogoUrl,
          contactName: b.contactName !== undefined ? String(b.contactName).trim() || cur.contactName : cur.contactName,
          email: b.email !== undefined ? String(b.email).trim().toLowerCase() || cur.email : cur.email,
          phone: b.phone !== undefined ? String(b.phone).trim() || cur.phone : cur.phone,
          city: b.city !== undefined ? String(b.city).trim() || cur.city : cur.city,
          description: b.description !== undefined ? String(b.description).trim() : cur.description,
          partnershipObjectives: b.partnershipObjectives !== undefined ? String(b.partnershipObjectives).trim() : cur.partnershipObjectives,
          proposedContribution: b.proposedContribution !== undefined ? String(b.proposedContribution).trim() : cur.proposedContribution,
          isPublished: nextIsPublished,
          status: nextStatus,
          adminNotes: b.adminNotes !== undefined ? b.adminNotes : cur.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(partnerApplications.id, id))
        .returning();

      memoryPartnersStore.set(id, updated);

      const lifecycle = nextStatus === "approved" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: updated.userId,
        email: updated.email,
        name: updated.contactName,
        roleName: "PARTNER",
        lifecycle,
        organization: updated.organizationName,
        city: updated.city,
        profileData: {
          organizationType: updated.organizationType,
          partnershipObjectives: updated.partnershipObjectives,
        },
        actorUserId: req.user?.id,
        reviewNotes: updated.adminNotes,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, updated, "Partner application updated and synced to user account.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete partner proposal permanently and sync PARTNER role on user account
   */
  static async deletePartner(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid partner UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(partnerApplications).where(eq(partnerApplications.id, id)).returning();
      if (!deleted) throw AppError.notFound("Partner application not found.");
      memoryPartnersStore.delete(id);

      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: deleted.userId,
        email: deleted.email,
        name: deleted.contactName,
        roleName: "PARTNER",
        lifecycle: "delete",
        organization: deleted.organizationName,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, { deleted: true, id }, "Partner application deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List sponsorship applications
   */
  static async listSponsors(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: sponsorshipApplications.id,
            userId: sponsorshipApplications.userId,
            companyName: sponsorshipApplications.companyName,
            contactName: sponsorshipApplications.contactName,
            email: sponsorshipApplications.email,
            phone: sponsorshipApplications.phone,
            tierName: sponsorshipApplications.tierName,
            budgetUsd: sponsorshipApplications.budgetUsd,
            status: sponsorshipApplications.status,
            isPublished: sponsorshipApplications.isPublished,
            logoUrl: sponsorshipApplications.logoUrl,
            websiteUrl: sponsorshipApplications.websiteUrl,
            customProposalRequested: sponsorshipApplications.customProposalRequested,
            brandingAssetsUrl: sponsorshipApplications.brandingAssetsUrl,
            adminNotes: sponsorshipApplications.adminNotes,
            createdAt: sponsorshipApplications.createdAt,
            packageName: sponsorshipPackages.name,
            packagePrice: sponsorshipPackages.priceUsd,
          })
          .from(sponsorshipApplications)
          .leftJoin(sponsorshipPackages, eq(sponsorshipApplications.packageId, sponsorshipPackages.id))
          .orderBy(desc(sponsorshipApplications.createdAt));
        return sendSuccess(res, list);
      }
      return sendSuccess(res, Array.from(memorySponsorsStore.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a Sponsor from Admin Dashboard & sync user account
   */
  static async createSponsor(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const companyName = String(b.companyName || "").trim();
      const contactName = String(b.contactName || companyName).trim();
      const email = String(b.email || "").trim().toLowerCase();
      if (!companyName || !email) {
        throw AppError.badRequest("Company name and email are required to add a sponsor.");
      }

      const nextStatus = b.status ? String(b.status).toLowerCase() : "approved";
      const nextIsPublished = b.isPublished !== undefined ? Boolean(b.isPublished) : ["approved", "paid"].includes(nextStatus);
      const safeLogoUrl = sanitizeMediaUrl(b.logoUrl, "Sponsor logo");
      const safeWebsiteUrl = sanitizeExternalUrl(b.websiteUrl, "Website URL");
      const linkedUserId = await RolesService.findUserIdByUserOrEmail(undefined, email);

      const [created] = await db
        .insert(sponsorshipApplications)
        .values({
          userId: linkedUserId,
          companyName,
          contactName,
          email,
          phone: String(b.phone || "+509 3000 0000").trim(),
          tierName: String(b.tierName || "Gold Sponsor").trim(),
          budgetUsd: b.budgetUsd !== undefined ? Number(b.budgetUsd) || 0 : 10000,
          brandingAssetsUrl: b.brandingAssetsUrl || safeLogoUrl || null,
          logoUrl: safeLogoUrl,
          websiteUrl: safeWebsiteUrl,
          status: nextStatus,
          isPublished: nextIsPublished,
          adminNotes: b.adminNotes || null,
        })
        .returning();

      memorySponsorsStore.set(created.id, created);
      if (linkedUserId) {
        const lifecycle = ["approved", "paid"].includes(nextStatus) ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: linkedUserId,
          email,
          name: contactName,
          roleName: "SPONSOR",
          lifecycle,
          organization: companyName,
          profileData: { tierName: created.tierName, budgetUsd: created.budgetUsd, logoUrl: created.logoUrl },
          actorUserId: req.user?.id,
          reviewNotes: created.adminNotes,
          ipAddress: req.ip,
        });
      }
      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, created, "Sponsor added and synced.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update sponsorship status
   */
  static async updateSponsorStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { status, reviewStatus, paymentStatus, adminNotes, isPublished } = req.body;
      const isConnected = await checkDatabaseConnection();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      let targetRecord: any;
      if (isConnected && isUuid) {
        try {
          const curRows = await db.select().from(sponsorshipApplications).where(eq(sponsorshipApplications.id, id)).limit(1);
          const curStatus = String(curRows[0]?.status || "submitted").toLowerCase();
          const nextStatus = (reviewStatus || status || (isPublished === true && ["submitted", "under_review"].includes(curStatus) ? "approved" : curStatus)).toLowerCase();
          const nextPublished =
            isPublished !== undefined
              ? Boolean(isPublished)
              : ["approved", "paid"].includes(nextStatus)
                ? true
                : nextStatus === "rejected"
                  ? false
                  : Boolean(curRows[0]?.isPublished);

          const [updated] = await db
            .update(sponsorshipApplications)
            .set({
              status: nextStatus,
              isPublished: nextPublished,
              adminNotes: adminNotes !== undefined ? adminNotes : undefined,
              updatedAt: new Date(),
            })
            .where(eq(sponsorshipApplications.id, id))
            .returning();
          if (updated) targetRecord = updated;
        } catch (dbErr) {
          // fallback to memory
        }
      }

      if (!targetRecord) {
        const mem = memorySponsorsStore.get(id);
        if (mem) {
          mem.status = reviewStatus || status;
          targetRecord = mem;
        }
      }

      if (!targetRecord) {
        throw AppError.notFound("Sponsor application not found.");
      }

      const effectiveStatus = String(reviewStatus || paymentStatus || status || targetRecord?.status || "").toLowerCase();
      const enriched = {
        ...targetRecord,
        status: effectiveStatus || "approved",
        reviewStatus: reviewStatus || status || "APPROVED",
        paymentStatus: paymentStatus || targetRecord?.paymentStatus || "PAID",
      };
      memorySponsorsStore.set(id, enriched);
      if (isConnected) {
        const lifecycle = ["approved", "paid"].includes(effectiveStatus) ? "approve" : effectiveStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: targetRecord?.userId,
          email: targetRecord?.email,
          name: targetRecord?.contactName,
          roleName: "SPONSOR",
          lifecycle,
          organization: targetRecord?.companyName,
          profileData: { tierName: targetRecord?.tierName, budgetUsd: targetRecord?.budgetUsd },
          actorUserId: req.user?.id,
          reviewNotes: adminNotes,
          ipAddress: req.ip,
        });
        await AdminController.bumpPlatformCaches(targetRecord?.userId);
      }

      return sendSuccess(res, enriched, `Sponsor application updated.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit sponsorship application permanently and sync user account
   */
  static async updateSponsor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid sponsor UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(sponsorshipApplications).where(eq(sponsorshipApplications.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Sponsor application not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextStatus = b.status !== undefined ? String(b.status).toLowerCase() : cur.status;
      const nextLogoUrl = b.logoUrl !== undefined ? sanitizeMediaUrl(b.logoUrl, "Sponsor logo") : cur.logoUrl;
      const nextWebsiteUrl = b.websiteUrl !== undefined ? sanitizeExternalUrl(b.websiteUrl, "Website URL") : cur.websiteUrl;
      const nextIsPublished =
        b.isPublished !== undefined
          ? Boolean(b.isPublished)
          : nextStatus === "rejected"
            ? false
            : ["approved", "paid"].includes(nextStatus) && b.status !== undefined
              ? true
              : cur.isPublished;

      const [updated] = await db
        .update(sponsorshipApplications)
        .set({
          companyName: b.companyName !== undefined ? String(b.companyName).trim() || cur.companyName : cur.companyName,
          contactName: b.contactName !== undefined ? String(b.contactName).trim() || cur.contactName : cur.contactName,
          email: b.email !== undefined ? String(b.email).trim().toLowerCase() || cur.email : cur.email,
          phone: b.phone !== undefined ? String(b.phone).trim() || cur.phone : cur.phone,
          tierName: b.tierName !== undefined ? String(b.tierName).trim() || cur.tierName : cur.tierName,
          budgetUsd: b.budgetUsd !== undefined ? Number(b.budgetUsd) || 0 : cur.budgetUsd,
          brandingAssetsUrl: b.brandingAssetsUrl !== undefined ? b.brandingAssetsUrl : cur.brandingAssetsUrl,
          logoUrl: nextLogoUrl,
          websiteUrl: nextWebsiteUrl,
          isPublished: nextIsPublished,
          status: nextStatus,
          adminNotes: b.adminNotes !== undefined ? b.adminNotes : cur.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(sponsorshipApplications.id, id))
        .returning();

      memorySponsorsStore.set(id, updated);

      const lifecycle = ["approved", "paid"].includes(nextStatus) ? "approve" : nextStatus === "rejected" ? "reject" : "update";
      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: updated.userId,
        email: updated.email,
        name: updated.contactName,
        roleName: "SPONSOR",
        lifecycle,
        organization: updated.companyName,
        profileData: { tierName: updated.tierName, budgetUsd: updated.budgetUsd },
        actorUserId: req.user?.id,
        reviewNotes: updated.adminNotes,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, updated, "Sponsor application updated and synced to user account.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete sponsorship application permanently and sync SPONSOR role on user account
   */
  static async deleteSponsor(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid sponsor UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(sponsorshipApplications).where(eq(sponsorshipApplications.id, id)).returning();
      if (!deleted) throw AppError.notFound("Sponsor application not found.");
      memorySponsorsStore.delete(id);

      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: deleted.userId,
        email: deleted.email,
        name: deleted.contactName,
        roleName: "SPONSOR",
        lifecycle: "delete",
        organization: deleted.companyName,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, { deleted: true, id }, "Sponsor application deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List volunteer applications (New Feature)
   */
  static async listVolunteers(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select()
          .from(volunteerApplications)
          .orderBy(volunteerApplications.orderIndex, desc(volunteerApplications.createdAt));
        return sendSuccess(res, list);
      }
      return sendSuccess(res, Array.from(memoryVolunteersStore.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a Volunteer / Field Staff member from Admin Dashboard & sync user account
   */
  static async createVolunteer(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const fullName = String(b.fullName || "").trim();
      const email = String(b.email || "").trim().toLowerCase();
      if (!fullName || !email) {
        throw AppError.badRequest("Full name and email are required to add a volunteer.");
      }

      const safePhotoUrl = sanitizeMediaUrl(b.photoUrl, "Volunteer photo");
      const preferredCity = String(b.preferredCity || b.assignedCity || "Cap-Haïtien").trim();
      const nextStatus = b.status ? String(b.status).toLowerCase() : "approved";
      const nextIsPublished = b.isPublished !== undefined ? Boolean(b.isPublished) : nextStatus === "approved";
      const linkedUserId = await RolesService.findUserIdByUserOrEmail(undefined, email);

      const [created] = await db
        .insert(volunteerApplications)
        .values({
          userId: linkedUserId,
          fullName,
          email,
          phone: String(b.phone || "+509 3000 0000").trim(),
          cityOfResidence: String(b.cityOfResidence || preferredCity).trim(),
          preferredCity,
          assignedCity: b.assignedCity || preferredCity,
          assignedRole: b.assignedRole || "coordination",
          assignedShift: b.assignedShift || null,
          skills: String(b.skills || "Event operations & delegate assistance").trim(),
          experience: String(b.experience || "Added directly by HBS Admin").trim(),
          availability: String(b.availability || "Full Summit").trim(),
          motivation: String(b.motivation || "Community and summit support").trim(),
          biography: b.biography ? sanitizeText(b.biography, 1200) : null,
          preferredRoles: Array.isArray(b.preferredRoles) ? b.preferredRoles : [b.assignedRole || "coordination"],
          languages: Array.isArray(b.languages) ? b.languages : ["fr", "ht"],
          photoUrl: safePhotoUrl,
          attendanceStatus: String(b.attendanceStatus || "registered").trim(),
          status: nextStatus,
          orderIndex: b.orderIndex !== undefined && Number.isFinite(Number(b.orderIndex)) ? Math.max(0, Math.round(Number(b.orderIndex))) : 0,
          isPublished: nextIsPublished,
          adminNotes: b.adminNotes || null,
        })
        .returning();

      memoryVolunteersStore.set(created.id, created);
      if (linkedUserId) {
        const lifecycle = nextStatus === "approved" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: linkedUserId,
          email,
          name: fullName,
          roleName: "VOLUNTEER",
          lifecycle,
          city: created.assignedCity || created.preferredCity,
          profileData: { assignedRole: created.assignedRole, assignedShift: created.assignedShift, skills: created.skills },
          actorUserId: req.user?.id,
          reviewNotes: created.adminNotes,
          ipAddress: req.ip,
        });
      }
      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, created, "Volunteer added and synced.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update volunteer status, role, shift, and instructions
   */
  static async updateVolunteerStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { status, assignedTrack, assignedCity, assignedRole, assignedShift, instructions, adminNotes, attendanceStatus, isPublished } = req.body;
      const isConnected = await checkDatabaseConnection();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      let targetRecord: any;
      if (isConnected && isUuid) {
        try {
          const curRows = await db.select().from(volunteerApplications).where(eq(volunteerApplications.id, id)).limit(1);
          const curStatus = String(curRows[0]?.status || "submitted").toLowerCase();
          const nextSt = status ? status.toLowerCase() : curStatus;
          const nextPublished =
            isPublished !== undefined
              ? Boolean(isPublished)
              : nextSt === "approved" && status !== undefined
                ? true
                : nextSt === "rejected"
                  ? false
                  : Boolean(curRows[0]?.isPublished);

          const [updated] = await db
            .update(volunteerApplications)
            .set({
              status: nextSt,
              isPublished: nextPublished,
              assignedCity: assignedCity !== undefined ? assignedCity : undefined,
              assignedRole: (assignedRole || assignedTrack) !== undefined ? (assignedRole || assignedTrack) : undefined,
              assignedShift: assignedShift !== undefined ? assignedShift : undefined,
              instructions: instructions !== undefined ? instructions : undefined,
              adminNotes: adminNotes !== undefined ? adminNotes : undefined,
              attendanceStatus: attendanceStatus || undefined,
              updatedAt: new Date(),
            })
            .where(eq(volunteerApplications.id, id))
            .returning();
          if (updated) targetRecord = updated;
        } catch (dbErr) {
          // fallback to memory
        }
      }

      if (!targetRecord) {
        const mem = memoryVolunteersStore.get(id);
        if (mem) {
          targetRecord = mem;
        }
      }

      if (!targetRecord) {
        throw AppError.notFound("Volunteer application not found.");
      }

      const nextStatus = status ? status.toLowerCase() : "approved";
      const enriched = {
        ...targetRecord,
        status: status || "APPROVED",
        assignedTrack: assignedTrack || assignedRole || targetRecord?.assignedRole || "Event Coordination",
      };
      memoryVolunteersStore.set(id, enriched);
      if (isConnected) {
        const lifecycle = nextStatus === "approved" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: targetRecord?.userId,
          email: targetRecord?.email,
          name: targetRecord?.fullName,
          roleName: "VOLUNTEER",
          lifecycle,
          city: targetRecord?.assignedCity || targetRecord?.preferredCity,
          profileData: {
            assignedRole: enriched.assignedRole || enriched.assignedTrack,
            assignedShift: enriched.assignedShift,
            skills: targetRecord?.skills,
          },
          actorUserId: req.user?.id,
          reviewNotes: adminNotes,
          ipAddress: req.ip,
        });
        await AdminController.bumpPlatformCaches(targetRecord?.userId);
      }

      return sendSuccess(res, enriched, `Volunteer assignment updated.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit volunteer application permanently and sync user account
   */
  static async updateVolunteer(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid volunteer UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(volunteerApplications).where(eq(volunteerApplications.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Volunteer application not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextStatus = b.status !== undefined ? String(b.status).toLowerCase() : cur.status;
      const safePhotoUrl = b.photoUrl !== undefined ? sanitizeMediaUrl(b.photoUrl, "Volunteer photo") : cur.photoUrl;
      const nextIsPublished =
        b.isPublished !== undefined
          ? Boolean(b.isPublished)
          : nextStatus === "rejected"
            ? false
            : nextStatus === "approved" && b.status !== undefined
              ? true
              : cur.isPublished;

      const [updated] = await db
        .update(volunteerApplications)
        .set({
          fullName: b.fullName !== undefined ? String(b.fullName).trim() || cur.fullName : cur.fullName,
          email: b.email !== undefined ? String(b.email).trim().toLowerCase() || cur.email : cur.email,
          phone: b.phone !== undefined ? String(b.phone).trim() || cur.phone : cur.phone,
          cityOfResidence: b.cityOfResidence !== undefined ? String(b.cityOfResidence).trim() || cur.cityOfResidence : cur.cityOfResidence,
          preferredCity: b.preferredCity !== undefined ? String(b.preferredCity).trim() || cur.preferredCity : cur.preferredCity,
          assignedCity: b.assignedCity !== undefined ? b.assignedCity : cur.assignedCity,
          assignedRole: b.assignedRole !== undefined ? b.assignedRole : cur.assignedRole,
          assignedShift: b.assignedShift !== undefined ? b.assignedShift : cur.assignedShift,
          availability: b.availability !== undefined ? String(b.availability).trim() || cur.availability : cur.availability,
          skills: b.skills !== undefined ? String(b.skills).trim() || cur.skills : cur.skills,
          biography: b.biography !== undefined ? (b.biography ? sanitizeText(b.biography, 1200) : null) : cur.biography,
          photoUrl: safePhotoUrl,
          orderIndex: b.orderIndex !== undefined && Number.isFinite(Number(b.orderIndex)) ? Math.max(0, Math.round(Number(b.orderIndex))) : cur.orderIndex,
          isPublished: nextIsPublished,
          attendanceStatus: b.attendanceStatus !== undefined ? String(b.attendanceStatus).trim() || cur.attendanceStatus : cur.attendanceStatus,
          status: nextStatus,
          adminNotes: b.adminNotes !== undefined ? b.adminNotes : cur.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(volunteerApplications.id, id))
        .returning();

      memoryVolunteersStore.set(id, updated);

      const lifecycle = nextStatus === "approved" ? "approve" : nextStatus === "rejected" ? "reject" : "update";
      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: updated.userId,
        email: updated.email,
        name: updated.fullName,
        roleName: "VOLUNTEER",
        lifecycle,
        city: updated.assignedCity || updated.preferredCity,
        profileData: {
          assignedRole: updated.assignedRole,
          assignedShift: updated.assignedShift,
          skills: updated.skills,
        },
        actorUserId: req.user?.id,
        reviewNotes: updated.adminNotes,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, updated, "Volunteer application updated and synced to user account.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete volunteer application permanently and sync VOLUNTEER role on user account
   */
  static async deleteVolunteer(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid volunteer UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(volunteerApplications).where(eq(volunteerApplications.id, id)).returning();
      if (!deleted) throw AppError.notFound("Volunteer application not found.");
      memoryVolunteersStore.delete(id);

      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: deleted.userId,
        email: deleted.email,
        name: deleted.fullName,
        roleName: "VOLUNTEER",
        lifecycle: "delete",
        city: deleted.preferredCity,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, { deleted: true, id }, "Volunteer application deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List pitch project submissions
   */
  static async listProjects(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select()
          .from(projectSubmissions)
          .orderBy(desc(projectSubmissions.createdAt));
        return sendSuccess(res, list);
      }
      return sendSuccess(res, Array.from(memoryProjectsStore.values()));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually add a Project Submission from Admin Dashboard & sync founder account
   */
  static async createProject(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const projectName = String(b.projectName || "").trim();
      const founderName = String(b.founderName || "").trim();
      const founderEmail = String(b.founderEmail || "").trim().toLowerCase();
      if (!projectName || !founderName || !founderEmail) {
        throw AppError.badRequest("Project name, founder name, and founder email are required.");
      }

      const nextStatus = b.status ? String(b.status).toLowerCase() : "approved";
      const nextIsPublished = b.isPublished !== undefined ? Boolean(b.isPublished) : ["approved", "shortlisted"].includes(nextStatus);
      const safeImageUrl = sanitizeMediaUrl(b.imageUrl, "Project image");
      const linkedUserId = await RolesService.findUserIdByUserOrEmail(undefined, founderEmail);

      const submissionFeeUsd =
        b.submissionFeeUsd !== undefined && Number.isFinite(Number(b.submissionFeeUsd))
          ? Math.max(0, Math.round(Number(b.submissionFeeUsd)))
          : await SettingsService.getPitchFeeUsd();
      const paymentStatus = b.paymentStatus
        ? String(b.paymentStatus).toLowerCase()
        : submissionFeeUsd <= 0
          ? "waived"
          : "paid";

      const [created] = await db
        .insert(projectSubmissions)
        .values({
          userId: linkedUserId,
          projectName,
          founderName,
          founderEmail,
          founderPhone: String(b.founderPhone || "+509 3000 0000").trim(),
          companyName: b.companyName || projectName,
          industry: String(b.industry || "Technology").trim(),
          city: String(b.city || "Port-au-Prince").trim(),
          businessDescription: String(b.businessDescription || `${projectName} business submission`).trim(),
          problem: String(b.problem || "Market infrastructure gap").trim(),
          proposedSolution: String(b.proposedSolution || "Scalable enterprise solution").trim(),
          targetMarket: String(b.targetMarket || "Haiti & Caribbean Diaspora").trim(),
          revenueModel: String(b.revenueModel || "B2B & B2C Revenue").trim(),
          developmentStage: String(b.developmentStage || "mvp").trim(),
          financingPreference: String(b.financingPreference || "equity").trim(),
          investmentRequestedUsd: b.investmentRequestedUsd !== undefined ? Number(b.investmentRequestedUsd) || 0 : 25000,
          useOfFunds: String(b.useOfFunds || "Operations and growth").trim(),
          submissionFeeUsd,
          paymentStatus,
          imageUrl: safeImageUrl,
          score: b.score !== undefined && b.score !== "" ? Number(b.score) : null,
          evaluatorNotes: b.evaluatorNotes || null,
          status: nextStatus,
          isPublished: nextIsPublished,
        })
        .returning();

      memoryProjectsStore.set(created.id, created);
      if (linkedUserId) {
        const lifecycle = ["approved", "shortlisted"].includes(nextStatus) ? "approve" : nextStatus === "rejected" ? "reject" : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: linkedUserId,
          email: founderEmail,
          name: founderName,
          roleName: "FOUNDER",
          lifecycle,
          organization: created.projectName,
          city: created.city,
          profileData: { industry: created.industry, investmentRequestedUsd: created.investmentRequestedUsd, score: created.score },
          actorUserId: req.user?.id,
          reviewNotes: created.evaluatorNotes,
          ipAddress: req.ip,
        });
      }
      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, created, "Project submission added and synced.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Score and evaluate project pitch
   */
  static async updateProjectScore(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { score, evaluationScore, status, evaluatorNotes, feedbackNotes, isPublished } = req.body;
      const isConnected = await checkDatabaseConnection();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      const hasExplicitScore = score !== undefined || evaluationScore !== undefined;
      const finalScore = score !== undefined ? Number(score) : (evaluationScore !== undefined ? Number(evaluationScore) : undefined);
      const finalNotes = evaluatorNotes || feedbackNotes;
      const nextSt = status ? status.toLowerCase() : undefined;
      const nextPublished =
        isPublished !== undefined
          ? Boolean(isPublished)
          : nextSt && ["approved", "shortlisted"].includes(nextSt)
            ? true
            : nextSt === "rejected"
              ? false
              : undefined;

      let targetRecord: any;
      if (isConnected && isUuid) {
        try {
          const [updated] = await db
            .update(projectSubmissions)
            .set({
              ...(hasExplicitScore && Number.isFinite(finalScore) ? { score: finalScore } : {}),
              status: nextSt,
              ...(nextPublished !== undefined ? { isPublished: nextPublished } : {}),
              evaluatorNotes: finalNotes !== undefined ? finalNotes : undefined,
              updatedAt: new Date(),
            })
            .where(eq(projectSubmissions.id, id))
            .returning();
          if (updated) targetRecord = updated;
        } catch (dbErr) {
          // fallback to memory
        }
      }

      if (!targetRecord) {
        const mem = memoryProjectsStore.get(id);
        if (mem) {
          targetRecord = mem;
        }
      }

      if (!targetRecord) {
        throw AppError.notFound("Project submission not found.");
      }

      const normalizedStatus = status ? status.toLowerCase() : "approved";
      const enriched = {
        ...targetRecord,
        score: finalScore,
        evaluationScore: finalScore,
        status: status || "ACCEPTED",
        feedbackNotes: finalNotes,
      };
      memoryProjectsStore.set(id, enriched);
      if (isConnected) {
        const lifecycle = ["approved", "accepted", "shortlisted"].includes(normalizedStatus)
          ? "approve"
          : normalizedStatus === "rejected"
            ? "reject"
            : "update";
        await RolesService.syncDomainLifecycleToUserAccount({
          userId: targetRecord?.userId,
          email: targetRecord?.founderEmail,
          name: targetRecord?.founderName,
          roleName: "FOUNDER",
          lifecycle,
          organization: targetRecord?.companyName || targetRecord?.projectName,
          city: targetRecord?.city,
          profileData: { projectName: targetRecord?.projectName, industry: targetRecord?.industry, score: finalScore },
          actorUserId: req.user?.id,
          reviewNotes: finalNotes,
          ipAddress: req.ip,
        });
        await AdminController.bumpPlatformCaches(targetRecord?.userId);
      }

      return sendSuccess(res, enriched, `Project evaluation updated.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit project pitch submission permanently and sync user account
   */
  static async updateProject(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid project UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(projectSubmissions).where(eq(projectSubmissions.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Project submission not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextStatus = b.status !== undefined ? String(b.status).toLowerCase() : cur.status;
      const nextScore = b.score !== undefined && b.score !== "" && b.score !== null ? Number(b.score) : cur.score;
      const nextFee =
        b.submissionFeeUsd !== undefined && Number.isFinite(Number(b.submissionFeeUsd))
          ? Math.max(0, Math.round(Number(b.submissionFeeUsd)))
          : cur.submissionFeeUsd;
      const nextPaymentStatus = b.paymentStatus !== undefined ? String(b.paymentStatus).toLowerCase() : cur.paymentStatus;
      const nextImageUrl = b.imageUrl !== undefined ? sanitizeMediaUrl(b.imageUrl, "Project image") : cur.imageUrl;
      const nextIsPublished =
        b.isPublished !== undefined
          ? Boolean(b.isPublished)
          : ["approved", "shortlisted"].includes(nextStatus)
            ? cur.isPublished || b.status !== undefined
            : nextStatus === "rejected"
              ? false
              : cur.isPublished;
      const [updated] = await db
        .update(projectSubmissions)
        .set({
          projectName: b.projectName !== undefined ? String(b.projectName).trim() || cur.projectName : cur.projectName,
          founderName: b.founderName !== undefined ? String(b.founderName).trim() || cur.founderName : cur.founderName,
          founderEmail: b.founderEmail !== undefined ? String(b.founderEmail).trim().toLowerCase() || cur.founderEmail : cur.founderEmail,
          founderPhone: b.founderPhone !== undefined ? String(b.founderPhone).trim() || cur.founderPhone : cur.founderPhone,
          companyName: b.companyName !== undefined ? String(b.companyName).trim() : cur.companyName,
          industry: b.industry !== undefined ? String(b.industry).trim() || cur.industry : cur.industry,
          city: b.city !== undefined ? String(b.city).trim() || cur.city : cur.city,
          developmentStage: b.developmentStage !== undefined ? String(b.developmentStage).trim() || cur.developmentStage : cur.developmentStage,
          financingPreference: b.financingPreference !== undefined ? String(b.financingPreference).trim() || cur.financingPreference : cur.financingPreference,
          investmentRequestedUsd: b.investmentRequestedUsd !== undefined ? Math.max(0, Number(b.investmentRequestedUsd) || 0) : cur.investmentRequestedUsd,
          useOfFunds: b.useOfFunds !== undefined ? String(b.useOfFunds).trim() || cur.useOfFunds : cur.useOfFunds,
          businessDescription: b.businessDescription !== undefined ? String(b.businessDescription).trim() : cur.businessDescription,
          problem: b.problem !== undefined ? String(b.problem).trim() : cur.problem,
          proposedSolution: b.proposedSolution !== undefined ? String(b.proposedSolution).trim() : cur.proposedSolution,
          targetMarket: b.targetMarket !== undefined ? String(b.targetMarket).trim() : cur.targetMarket,
          revenueModel: b.revenueModel !== undefined ? String(b.revenueModel).trim() : cur.revenueModel,
          submissionFeeUsd: nextFee,
          paymentStatus: nextPaymentStatus,
          imageUrl: nextImageUrl,
          isPublished: nextIsPublished,
          score: nextScore !== null && !Number.isNaN(nextScore) ? nextScore : cur.score,
          status: nextStatus,
          evaluatorNotes: b.evaluatorNotes !== undefined ? b.evaluatorNotes : cur.evaluatorNotes,
          updatedAt: new Date(),
        })
        .where(eq(projectSubmissions.id, id))
        .returning();

      memoryProjectsStore.set(id, updated);

      const lifecycle = ["approved", "accepted", "shortlisted"].includes(nextStatus)
        ? "approve"
        : nextStatus === "rejected"
          ? "reject"
          : "update";
      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: updated.userId,
        email: updated.founderEmail,
        name: updated.founderName,
        roleName: "FOUNDER",
        lifecycle,
        organization: updated.companyName || updated.projectName,
        city: updated.city,
        profileData: { projectName: updated.projectName, industry: updated.industry, score: updated.score },
        actorUserId: req.user?.id,
        reviewNotes: updated.evaluatorNotes,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, updated, "Project submission updated and synced to user account.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete project submission permanently and sync FOUNDER role on user account
   */
  static async deleteProject(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid project UUID is required.");
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(projectSubmissions).where(eq(projectSubmissions.id, id)).returning();
      if (!deleted) throw AppError.notFound("Project submission not found.");
      memoryProjectsStore.delete(id);

      const linkedUserId = await RolesService.syncDomainLifecycleToUserAccount({
        userId: deleted.userId,
        email: deleted.founderEmail,
        name: deleted.founderName,
        roleName: "FOUNDER",
        lifecycle: "delete",
        organization: deleted.companyName || deleted.projectName,
        actorUserId: req.user?.id,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(linkedUserId);
      return sendSuccess(res, { deleted: true, id }, "Project submission deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * List platform audit logs
   */
  static async listAuditLogs(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const logs = await db
          .select()
          .from(auditLogs)
          .orderBy(desc(auditLogs.createdAt))
          .limit(100);
        return sendSuccess(res, logs);
      }
      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // MULTI-ROLE APPLICATIONS & USER GOVERNANCE (SINGLE ADMIN ONLY)
  // ==========================================

  static async listRoleApplications(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, role } = req.query as Record<string, string>;
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) return sendSuccess(res, []);

      let rows = await db
        .select()
        .from(roleApplications)
        .orderBy(desc(roleApplications.createdAt));

      if (status && status !== "all") {
        rows = rows.filter((r) => r.status.toLowerCase() === status.toLowerCase());
      }
      if (role && role !== "all") {
        rows = rows.filter((r) => r.requestedRole.toUpperCase() === role.toUpperCase());
      }

      return sendSuccess(res, rows);
    } catch (err) {
      next(err);
    }
  }

  static async decideRoleApplication(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can approve or reject role applications.");
      }
      const id = String(req.params.id);
      const decision = String(req.body?.decision || req.body?.status || "").toLowerCase();
      const reviewNotes = req.body?.reviewNotes;

      if (!["approved", "rejected", "under_review"].includes(decision)) {
        throw AppError.badRequest("decision must be 'approved', 'rejected', or 'under_review'.");
      }

      const updated = await RolesService.reviewApplication({
        applicationId: id,
        decision: decision as "approved" | "rejected" | "under_review",
        reviewNotes,
        adminUser: req.user,
        ipAddress: req.ip,
      });

      await AdminController.bumpPlatformCaches(updated?.userId);
      return sendSuccess(res, updated, `Role application ${decision}.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit a role application directly and synchronize roles, role_profiles & auth cache on user account
   */
  static async updateRoleApplication(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can edit role applications.");
      }
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid role application UUID is required.");

      const existingRows = await db.select().from(roleApplications).where(eq(roleApplications.id, id)).limit(1);
      if (existingRows.length === 0) throw AppError.notFound("Role application not found.");
      const cur = existingRows[0];

      const { requestedRole, organization, city, status, reviewNotes } = req.body || {};
      const nextRole = requestedRole ? String(requestedRole).trim().toUpperCase() : cur.requestedRole.toUpperCase();
      if (nextRole === "ADMIN" || nextRole === "SUPER_ADMIN") {
        throw AppError.forbidden("ADMIN role cannot be assigned through role applications.");
      }
      const nextStatus = status ? String(status).trim().toLowerCase() : cur.status.toLowerCase();
      if (!["pending", "under_review", "approved", "rejected", "withdrawn"].includes(nextStatus)) {
        throw AppError.badRequest("Invalid role application status.");
      }

      const [updated] = await db
        .update(roleApplications)
        .set({
          requestedRole: nextRole,
          organization: organization !== undefined ? (String(organization).trim() || null) : cur.organization,
          city: city !== undefined ? (String(city).trim() || null) : cur.city,
          status: nextStatus,
          reviewNotes: reviewNotes !== undefined ? reviewNotes : cur.reviewNotes,
          reviewerId: req.user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(roleApplications.id, id))
        .returning();

      const oldRole = cur.requestedRole.toUpperCase();
      const wasApproved = cur.status.toLowerCase() === "approved";

      // Revoke old role if it was approved and either status left approved or role changed
      if (wasApproved && (nextStatus !== "approved" || oldRole !== nextRole) && oldRole !== "VISITOR") {
        const otherApproved = await db
          .select({ id: roleApplications.id })
          .from(roleApplications)
          .where(
            and(
              eq(roleApplications.userId, cur.userId),
              eq(roleApplications.requestedRole, oldRole),
              eq(roleApplications.status, "approved"),
              ne(roleApplications.id, id),
            ),
          )
          .limit(1);
        if (otherApproved.length === 0) {
          const oldRoleRows = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, oldRole)).limit(1);
          if (oldRoleRows.length > 0) {
            await db.delete(userRoles).where(and(eq(userRoles.userId, cur.userId), eq(userRoles.roleId, oldRoleRows[0].id)));
          }
          await db
            .update(roleProfiles)
            .set({ verificationStatus: nextStatus === "rejected" ? "rejected" : "inactive", isPublic: false, updatedAt: new Date() })
            .where(and(eq(roleProfiles.userId, cur.userId), eq(roleProfiles.roleName, oldRole)));
          const uRows = await db.select({ role: users.role }).from(users).where(eq(users.id, cur.userId)).limit(1);
          if (uRows[0]?.role?.toUpperCase() === oldRole) {
            await db.update(users).set({ role: "VISITOR", updatedAt: new Date() }).where(eq(users.id, cur.userId));
          }
        }
      }

      if (nextStatus === "approved") {
        await RolesService.ensureUserRoleRecord(cur.userId, nextRole, req.user.id);
        await db
          .insert(roleProfiles)
          .values({
            userId: cur.userId,
            roleName: nextRole,
            profileData: {
              organization: updated.organization,
              city: updated.city,
              ...(updated.applicationData || {}),
            },
            isPublic: ["SPEAKER", "EXHIBITOR", "PARTNER", "SPONSOR", "INVESTOR"].includes(nextRole),
            verificationStatus: "active",
          })
          .onConflictDoUpdate({
            target: [roleProfiles.userId, roleProfiles.roleName],
            set: {
              profileData: {
                organization: updated.organization,
                city: updated.city,
                ...(updated.applicationData || {}),
              },
              verificationStatus: "active",
              updatedAt: new Date(),
            },
          });
      }

      await Promise.all([
        AdminController.bumpPlatformCaches(cur.userId),
        RolesService.recordAudit({
          actorUserId: req.user.id,
          targetUserId: cur.userId,
          roleName: nextRole,
          action: "ROLE_APPLICATION_EDITED",
          applicationId: id,
          details: { status: nextStatus, organization: updated.organization, city: updated.city },
          ipAddress: req.ip,
        }),
        RolesService.notifyUser(
          cur.userId,
          "Role Application Updated",
          `Your ${nextRole} application details and status (${nextStatus}) were updated by an administrator.`,
          "info",
          "/dashboard/visitor",
        ),
      ]);

      return sendSuccess(res, updated, "Role application updated and account synced.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete a role application and automatically sync/revoke role on user account if needed
   */
  static async deleteRoleApplication(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can delete role applications.");
      }
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid role application UUID is required.");

      const [deleted] = await db.delete(roleApplications).where(eq(roleApplications.id, id)).returning();
      if (!deleted) throw AppError.notFound("Role application not found.");

      const upperRole = deleted.requestedRole.toUpperCase();
      if (deleted.status.toLowerCase() === "approved" && upperRole !== "VISITOR" && upperRole !== "ADMIN") {
        const otherApproved = await db
          .select({ id: roleApplications.id })
          .from(roleApplications)
          .where(
            and(
              eq(roleApplications.userId, deleted.userId),
              eq(roleApplications.requestedRole, upperRole),
              eq(roleApplications.status, "approved"),
            ),
          )
          .limit(1);

        if (otherApproved.length === 0) {
          const rRows = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, upperRole)).limit(1);
          if (rRows.length > 0) {
            await db.delete(userRoles).where(and(eq(userRoles.userId, deleted.userId), eq(userRoles.roleId, rRows[0].id)));
          }
          await db.delete(roleProfiles).where(and(eq(roleProfiles.userId, deleted.userId), eq(roleProfiles.roleName, upperRole)));
          const uRows = await db.select({ role: users.role }).from(users).where(eq(users.id, deleted.userId)).limit(1);
          if (uRows[0]?.role?.toUpperCase() === upperRole) {
            await db.update(users).set({ role: "VISITOR", updatedAt: new Date() }).where(eq(users.id, deleted.userId));
          }
        }
      }

      await Promise.all([
        AdminController.bumpPlatformCaches(deleted.userId),
        RolesService.recordAudit({
          actorUserId: req.user.id,
          targetUserId: deleted.userId,
          roleName: upperRole,
          action: "ROLE_APPLICATION_DELETED",
          details: { organization: deleted.organization },
          ipAddress: req.ip,
        }),
        RolesService.notifyUser(
          deleted.userId,
          "Role Application Removed",
          `Your ${upperRole} role application record was removed by an administrator.`,
          "alert",
          "/dashboard/visitor",
        ),
      ]);

      return sendSuccess(res, { deleted: true, id }, "Role application deleted and account synced.");
    } catch (err) {
      next(err);
    }
  }

  static async listUsersWithRoles(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) return sendSuccess(res, []);

      const [allUsers, allAssigned] = await Promise.all([
        db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            status: users.status,
            phone: users.phone,
            createdAt: users.createdAt,
          })
          .from(users)
          .orderBy(desc(users.createdAt)),
        db
          .select({
            userId: userRoles.userId,
            roleName: roles.name,
          })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id)),
      ]);

      const rolesByUser = new Map<string, string[]>();
      for (const row of allAssigned) {
        const list = rolesByUser.get(row.userId) || [];
        list.push(row.roleName);
        rolesByUser.set(row.userId, list);
      }

      const enriched = allUsers.map((u) => ({
        ...u,
        roles: RolesService.sanitizeAssignedRoles(u.email, u.role, rolesByUser.get(u.id) || []),
      }));

      return sendSuccess(res, enriched);
    } catch (err) {
      next(err);
    }
  }

  static async grantUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can grant roles.");
      }
      const userId = String(req.params.userId);
      const roleName = String(req.body?.role || "").trim().toUpperCase();
      const reason = req.body?.reason;

      await RolesService.grantDirectRole({
        targetUserId: userId,
        roleName,
        adminUser: req.user,
        reason,
        ipAddress: req.ip,
      });

      return sendSuccess(res, { userId, role: roleName }, `Role ${roleName} granted.`);
    } catch (err) {
      next(err);
    }
  }

  static async revokeUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can revoke roles.");
      }
      const userId = String(req.params.userId);
      const roleName = String(req.body?.role || "").trim().toUpperCase();
      const reason = req.body?.reason;

      await RolesService.revokeUserRole({
        targetUserId: userId,
        roleName,
        adminUser: req.user,
        reason,
        ipAddress: req.ip,
      });

      return sendSuccess(res, { userId, revokedRole: roleName }, `Role ${roleName} revoked.`);
    } catch (err) {
      next(err);
    }
  }

  static async updateUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can suspend or activate accounts.");
      }
      const userId = String(req.params.userId);
      const status = String(req.body?.status || "").toLowerCase();
      if (!["active", "suspended"].includes(status)) {
        throw AppError.badRequest("status must be 'active' or 'suspended'.");
      }

      const target = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
      if (target.length === 0) throw AppError.notFound("User not found.");
      if (isSingleAdminEmail(target[0].email)) {
        throw AppError.forbidden("The designated Platform Administrator account cannot be suspended.");
      }

      await db.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, userId));
      await Promise.all([
        RolesService.invalidateUserAuthCache(userId),
        RolesService.recordAudit({
          actorUserId: req.user.id,
          targetUserId: userId,
          roleName: "ACCOUNT",
          action: status === "suspended" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_ACTIVATED",
          details: { reason: req.body?.reason || null },
          ipAddress: req.ip,
        }),
      ]);

      return sendSuccess(res, { userId, status }, `User account status set to ${status}.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Edit participant / user profile, status, primary role, and multi-role assignments with instant account sync
   */
  static async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can edit participant accounts.");
      }
      const userId = String(req.params.userId || "").trim();
      if (!userId) throw AppError.badRequest("Valid userId is required.");

      const existingRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (existingRows.length === 0) throw AppError.notFound("User account not found.");
      const cur = existingRows[0];

      const isTargetAdmin = isSingleAdminEmail(cur.email);
      const { name, email, phone, status, role, roles: nextRolesInput } = req.body || {};

      const nextName = name !== undefined ? String(name).trim() || cur.name : cur.name;
      const nextEmail = email !== undefined ? String(email).trim().toLowerCase() || cur.email : cur.email;
      const nextPhone = phone !== undefined ? (String(phone).trim() || null) : cur.phone;

      if (isTargetAdmin && nextEmail !== cur.email.toLowerCase()) {
        throw AppError.forbidden("The designated Single Admin email cannot be modified.");
      }

      if (nextEmail !== cur.email.toLowerCase()) {
        const dup = await db
          .select({ id: users.id })
          .from(users)
          .where(and(sql`LOWER(${users.email}) = ${nextEmail}`, ne(users.id, userId)))
          .limit(1);
        if (dup.length > 0) throw AppError.conflict("Another account already uses this email address.");
      }

      const nextStatus = status !== undefined ? String(status).toLowerCase() : cur.status;
      if (!["active", "suspended"].includes(nextStatus)) {
        throw AppError.badRequest("status must be 'active' or 'suspended'.");
      }
      if (isTargetAdmin && nextStatus === "suspended") {
        throw AppError.forbidden("The designated Platform Administrator account cannot be suspended.");
      }

      let targetRolesList: string[] | null = null;
      if (Array.isArray(nextRolesInput)) {
        const cleaned = Array.from(
          new Set(
            nextRolesInput
              .map((r: any) => String(r || "").trim().toUpperCase())
              .filter((r) => Boolean(r) && !["ADMIN", "SUPER_ADMIN"].includes(r)),
          ),
        );
        if (!cleaned.includes("VISITOR") && !isTargetAdmin) cleaned.unshift("VISITOR");
        if (isTargetAdmin) {
          targetRolesList = ["ADMIN", ...cleaned.filter((r) => r !== "ADMIN")];
        } else {
          if (nextRolesInput.some((r: any) => ["ADMIN", "SUPER_ADMIN"].includes(String(r || "").toUpperCase()))) {
            throw AppError.forbidden("ADMIN role cannot be granted to any other account.");
          }
          targetRolesList = cleaned;
        }
      }

      let nextPrimaryRole = role !== undefined ? String(role).trim().toUpperCase() : cur.role.toUpperCase();
      if (!isTargetAdmin && ["ADMIN", "SUPER_ADMIN"].includes(nextPrimaryRole)) {
        throw AppError.forbidden("ADMIN role cannot be assigned to another user.");
      }
      if (isTargetAdmin) nextPrimaryRole = "ADMIN";

      if (targetRolesList) {
        if (!targetRolesList.includes(nextPrimaryRole)) {
          nextPrimaryRole = isTargetAdmin ? "ADMIN" : targetRolesList[0] || "VISITOR";
        }
        // Reconcile user_roles table
        const existingRoleRows = await db
          .select({ roleId: userRoles.roleId, roleName: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, userId));
        const currentRoleNames = new Set(existingRoleRows.map((r) => r.roleName.toUpperCase()));

        for (const rName of targetRolesList) {
          if (!currentRoleNames.has(rName)) {
            await RolesService.ensureUserRoleRecord(userId, rName, req.user.id);
            await db
              .insert(roleProfiles)
              .values({ userId, roleName: rName, profileData: {}, verificationStatus: "active" })
              .onConflictDoNothing();
          }
        }
        for (const row of existingRoleRows) {
          const upper = row.roleName.toUpperCase();
          if (upper !== "VISITOR" && upper !== "ADMIN" && !targetRolesList.includes(upper)) {
            await db.delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, row.roleId)));
          }
        }
      } else if (nextPrimaryRole && nextPrimaryRole !== "VISITOR" && nextPrimaryRole !== "ADMIN") {
        await RolesService.ensureUserRoleRecord(userId, nextPrimaryRole, req.user.id);
      }

      const [updatedUser] = await db
        .update(users)
        .set({
          name: nextName,
          email: nextEmail,
          phone: nextPhone,
          status: nextStatus,
          role: nextPrimaryRole,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          status: users.status,
          createdAt: users.createdAt,
        });

      // Keep role_applications applicant identity synced with user account
      if (nextName !== cur.name || nextEmail !== cur.email) {
        await db
          .update(roleApplications)
          .set({ applicantName: nextName, applicantEmail: nextEmail, updatedAt: new Date() })
          .where(eq(roleApplications.userId, userId));
      }

      // Sync freshly resolved roles from DB
      await AdminController.bumpPlatformCaches(userId);
      const resolvedAuth = await RolesService.resolveUserAuthFromDb(userId);

      await Promise.all([
        RolesService.recordAudit({
          actorUserId: req.user.id,
          targetUserId: userId,
          roleName: updatedUser.role,
          action: "USER_ACCOUNT_UPDATED",
          details: { name: nextName, email: nextEmail, status: nextStatus, roles: resolvedAuth?.roles || [updatedUser.role] },
          ipAddress: req.ip,
        }),
        RolesService.notifyUser(
          userId,
          "Account Profile Updated",
          "Your HBS account profile and role permissions were updated by an administrator.",
          "info",
          "/dashboard/visitor",
        ),
      ]);

      return sendSuccess(
        res,
        {
          ...updatedUser,
          roles: resolvedAuth?.roles || [updatedUser.role],
        },
        "Participant account updated and synced.",
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Permanently delete a participant / user account and clean all dependent records + active sessions
   */
  static async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can delete user accounts.");
      }
      const userId = String(req.params.userId || "").trim();
      if (!userId) throw AppError.badRequest("Valid userId is required.");

      const existing = await db.select({ id: users.id, email: users.email, name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
      if (existing.length === 0) throw AppError.notFound("User account not found.");
      const target = existing[0];

      if (isSingleAdminEmail(target.email)) {
        throw AppError.forbidden("The designated Single Admin account cannot be deleted.");
      }

      // Clean all FK & child references in safe order inside PostgreSQL CTEs
      await pool.query(
        `WITH
          null_docs AS (UPDATE public.exhibitor_documents SET reviewed_by = NULL WHERE reviewed_by = $1),
          null_bhist AS (UPDATE public.booth_reservation_history SET actor_id = NULL WHERE actor_id = $1),
          null_tix_staff AS (UPDATE public.tickets SET redeemed_by_staff_id = NULL WHERE redeemed_by_staff_id = $1),
          null_scans_staff AS (UPDATE public.ticket_scans SET scanned_by_staff_id = NULL WHERE scanned_by_staff_id = $1),
          null_refunds_staff AS (UPDATE public.refunds SET processed_by_user_id = NULL WHERE processed_by_user_id = $1),
          null_audit AS (UPDATE public.audit_logs SET user_id = NULL WHERE user_id = $1),
          del_org_bhist AS (DELETE FROM public.booth_reservation_history WHERE reservation_id IN (SELECT id FROM public.booth_reservations WHERE user_id = $1 OR organization_id IN (SELECT id FROM public.organizations WHERE owner_id = $1))),
          del_bres AS (DELETE FROM public.booth_reservations WHERE user_id = $1 OR organization_id IN (SELECT id FROM public.organizations WHERE owner_id = $1)),
          del_exp AS (DELETE FROM public.experience_bookings WHERE user_id = $1),
          del_b2b AS (DELETE FROM public.b2b_meetings WHERE requester_user_id = $1 OR target_user_id = $1),
          del_scans AS (DELETE FROM public.ticket_scans WHERE ticket_id IN (SELECT id FROM public.tickets WHERE user_id = $1)),
          del_tix AS (DELETE FROM public.tickets WHERE user_id = $1),
          del_inv AS (DELETE FROM public.invoices WHERE user_id = $1),
          del_spk AS (UPDATE public.speaker_applications SET user_id = NULL WHERE user_id = $1),
          del_prt AS (UPDATE public.partner_applications SET user_id = NULL WHERE user_id = $1),
          del_spn AS (UPDATE public.sponsorship_applications SET user_id = NULL WHERE user_id = $1),
          del_vol AS (UPDATE public.volunteer_applications SET user_id = NULL WHERE user_id = $1),
          del_prj AS (UPDATE public.project_submissions SET user_id = NULL WHERE user_id = $1),
          del_yth AS (UPDATE public.youth_applications SET user_id = NULL WHERE user_id = $1),
          del_com AS (UPDATE public.community_submissions SET user_id = NULL WHERE user_id = $1)
        DELETE FROM public.users WHERE id = $1`,
        [userId],
      );

      // Immediately revoke active tokens & purge all server caches
      await Promise.all([
        redisClient.set(`auth:deleted:${userId}`, "1", "EX", 86400 * 7),
        AdminController.bumpPlatformCaches(userId),
      ]).catch(() => {});

      memoryUserStore.delete(target.email.toLowerCase());

      return sendSuccess(res, { deleted: true, userId, email: target.email }, "Participant account deleted permanently.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Read & Update platform-wide Pitch Submission Fee (USD)
   */
  static async getPitchFeeSetting(_req: Request, res: Response, next: NextFunction) {
    try {
      const feeUsd = await SettingsService.getPitchFeeUsd();
      return sendSuccess(res, { feeUsd, currency: "USD" });
    } catch (err) {
      next(err);
    }
  }

  static async updatePitchFeeSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const { feeUsd } = req.body || {};
      const updatedUsd = await SettingsService.setPitchFeeUsd(feeUsd, req.user?.id);
      await AdminController.bumpPlatformCaches(req.user?.id);
      return sendSuccess(res, { feeUsd: updatedUsd, currency: "USD" }, `Project pitch fee updated to $${updatedUsd} USD.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Manually create a Participant / User account from Admin Dashboard with assigned roles
   */
  static async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !isSingleAdminEmail(req.user.email)) {
        throw AppError.forbidden("Only the designated HBS Platform Administrator can create member accounts.");
      }

      const b = req.body || {};
      const name = String(b.name || "").trim();
      const email = String(b.email || "").trim().toLowerCase();
      if (!name || !email) {
        throw AppError.badRequest("Full name and email are required.");
      }

      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing.length > 0) {
        throw AppError.conflict("A user with this email already exists.");
      }

      const requestedRoles = Array.isArray(b.roles)
        ? b.roles.map((r: any) => String(r).trim().toUpperCase()).filter((r: string) => r && r !== "ADMIN" && r !== "SUPER_ADMIN")
        : [];
      const sanitizedRoles = Array.from(new Set(["VISITOR", ...requestedRoles]));
      const primaryRole = b.role && sanitizedRoles.includes(String(b.role).toUpperCase())
        ? String(b.role).toUpperCase()
        : (requestedRoles[0] || "VISITOR");

      const userId = `usr_${crypto.randomUUID()}`;
      const rawPassword = typeof b.password === "string" && b.password.length >= 8
        ? b.password
        : crypto.randomBytes(18).toString("hex");
      const passwordHash = await bcrypt.hash(rawPassword, 10);

      await db.insert(users).values({
        id: userId,
        name,
        email,
        role: primaryRole,
        status: b.status === "suspended" ? "suspended" : "active",
        phone: b.phone ? String(b.phone).trim() : null,
        preferredLanguage: "en",
      });

      await db.insert(accounts).values({
        id: `acc_${crypto.randomUUID()}`,
        accountId: email,
        providerId: "credential",
        userId,
        password: passwordHash,
      });

      for (const rCode of sanitizedRoles) {
        await RolesService.ensureUserRoleRecord(userId, rCode, req.user.id);
      }

      await AdminController.bumpPlatformCaches(userId);
      return sendSuccess(
        res,
        {
          id: userId,
          name,
          email,
          phone: b.phone ? String(b.phone).trim() : null,
          role: primaryRole,
          roles: sanitizedRoles,
          status: b.status === "suspended" ? "suspended" : "active",
        },
        "Participant account created and roles assigned.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  static async listRoleAuditLogs(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) return sendSuccess(res, []);

      const logs = await db
        .select()
        .from(roleAuditLogs)
        .orderBy(desc(roleAuditLogs.createdAt))
        .limit(100);
      return sendSuccess(res, logs);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // STAFF / WORKER MANAGEMENT (ABOUT PAGE SYNC)
  // ==========================================
  static async listStaff(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) return sendSuccess(res, []);

      const rows = await db
        .select()
        .from(staffMembers)
        .orderBy(staffMembers.orderIndex, desc(staffMembers.createdAt));
      return sendSuccess(res, rows);
    } catch (err) {
      next(err);
    }
  }

  static async createStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const b = req.body || {};
      const fullName = sanitizeText(b.fullName, 140);
      const roleTitle = sanitizeText(b.roleTitle, 140);
      const email = String(b.email || "").trim().toLowerCase();
      const phone = sanitizeText(b.phone, 40);
      if (!fullName || !roleTitle || !email || !phone) {
        throw AppError.badRequest("Full name, role title, email, and contact phone are required.");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw AppError.badRequest("Valid email address is required.");
      }

      const safePhotoUrl = sanitizeMediaUrl(b.photoUrl, "Staff photo");
      const [created] = await db
        .insert(staffMembers)
        .values({
          fullName,
          roleTitle,
          department: b.department ? sanitizeText(b.department, 120) : null,
          email,
          phone,
          photoUrl: safePhotoUrl,
          bio: b.bio ? sanitizeText(b.bio, 1000) : null,
          orderIndex: Number.isFinite(Number(b.orderIndex)) ? Number(b.orderIndex) : 0,
          isPublished: b.isPublished !== undefined ? Boolean(b.isPublished) : true,
        })
        .returning();

      await db
        .insert(auditLogs)
        .values({
          userId: req.user?.id || null,
          action: "STAFF_CREATED",
          entity: "staff_members",
          entityId: created.id,
          details: JSON.stringify({ fullName, roleTitle, email }),
        })
        .catch(() => {});

      await AdminController.bumpPlatformCaches(req.user?.id);
      return sendSuccess(res, created, "Staff member added and published.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async updateStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid staff UUID is required.");

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const existing = await db.select().from(staffMembers).where(eq(staffMembers.id, id)).limit(1);
      if (existing.length === 0) throw AppError.notFound("Staff member not found.");
      const cur = existing[0];

      const b = req.body || {};
      const nextEmail = b.email !== undefined ? String(b.email).trim().toLowerCase() : cur.email;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        throw AppError.badRequest("Valid email address is required.");
      }

      const [updated] = await db
        .update(staffMembers)
        .set({
          fullName: b.fullName !== undefined ? sanitizeText(b.fullName, 140) || cur.fullName : cur.fullName,
          roleTitle: b.roleTitle !== undefined ? sanitizeText(b.roleTitle, 140) || cur.roleTitle : cur.roleTitle,
          department: b.department !== undefined ? (b.department ? sanitizeText(b.department, 120) : null) : cur.department,
          email: nextEmail,
          phone: b.phone !== undefined ? sanitizeText(b.phone, 40) || cur.phone : cur.phone,
          photoUrl: b.photoUrl !== undefined ? sanitizeMediaUrl(b.photoUrl, "Staff photo") : cur.photoUrl,
          bio: b.bio !== undefined ? (b.bio ? sanitizeText(b.bio, 1000) : null) : cur.bio,
          orderIndex: b.orderIndex !== undefined && Number.isFinite(Number(b.orderIndex)) ? Number(b.orderIndex) : cur.orderIndex,
          isPublished: b.isPublished !== undefined ? Boolean(b.isPublished) : cur.isPublished,
          updatedAt: new Date(),
        })
        .where(eq(staffMembers.id, id))
        .returning();

      await db
        .insert(auditLogs)
        .values({
          userId: req.user?.id || null,
          action: "STAFF_UPDATED",
          entity: "staff_members",
          entityId: id,
          details: JSON.stringify({ fullName: updated.fullName, isPublished: updated.isPublished }),
        })
        .catch(() => {});

      await AdminController.bumpPlatformCaches(req.user?.id);
      return sendSuccess(res, updated, "Staff member updated.");
    } catch (err) {
      next(err);
    }
  }

  static async deleteStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id || "").trim();
      if (!AdminController.isUuid(id)) throw AppError.badRequest("Valid staff UUID is required.");

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) throw new AppError("Database connection unavailable.", 503, "DB_UNAVAILABLE");

      const [deleted] = await db.delete(staffMembers).where(eq(staffMembers.id, id)).returning();
      if (!deleted) throw AppError.notFound("Staff member not found.");

      await db
        .insert(auditLogs)
        .values({
          userId: req.user?.id || null,
          action: "STAFF_DELETED",
          entity: "staff_members",
          entityId: id,
          details: JSON.stringify({ fullName: deleted.fullName }),
        })
        .catch(() => {});

      await AdminController.bumpPlatformCaches(req.user?.id);
      return sendSuccess(res, { deleted: true, id }, "Staff member deleted.");
    } catch (err) {
      next(err);
    }
  }
}
