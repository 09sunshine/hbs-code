import { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { EmailService } from "../../services/email.service.js";
import { db, checkDatabaseConnection } from "../../config/database.js";
import { newsletterSubscribers, notifications } from "../../database/schema/index.js";
import { eq, desc } from "drizzle-orm";

const memoryNewsletterStore = new Set<string>();

const storiesData = [
  {
    slug: "building-with-conviction",
    title: "Building with conviction: the new generation of Haitian founders",
    subtitle: "How modern entrepreneurs are turning local supply chains and cultural heritage into competitive brands.",
    category: "Founder Conversations",
    readTime: "8 MIN READ",
    coverImageUrl: "/images/speaker.webp",
    quoteText: "We are not waiting for opportunity. We are creating the room where it can happen.",
    quoteAuthor: "Nadia Pierre, Founder of Kreyòl Harvest",
    content: "From agro-transformation in the North to high-tech digital products in Pétion-Ville, the Haitian Business Summit serves as the catalyst uniting Haiti's enterprise community...",
    publishedAt: "2025-07-15T09:00:00Z",
  },
  {
    slug: "crafting-for-the-world",
    title: "From Port-au-Prince to the World: Lakou Atelier's Design Journey",
    subtitle: "Taking contemporary Haitian artisan crafts onto the international stage.",
    category: "Design & Enterprise",
    readTime: "6 MIN READ",
    coverImageUrl: "/images/artisan.webp",
    quoteText: "Every stitch carries the resilience and dignity of our craftspeople.",
    quoteAuthor: "Jean-Baptiste, Creative Director",
    content: "Exploring how local materials and sustainable production create timeless value...",
    publishedAt: "2025-06-20T10:00:00Z",
  },
];

const partnersList = [
  { name: "BANQUE NATIONALE", tier: "Title Partner" },
  { name: "DIGICEL", tier: "Connectivity Partner" },
  { name: "KREYÒL MARKET", tier: "Logistics Partner" },
  { name: "AYITI TECH", tier: "Innovation Partner" },
  { name: "CARIBBEAN AIR", tier: "Official Carrier" },
];

const galleryList = [
  { imageUrl: "/images/event.webp", caption: "Opening ceremony keynote session, Grand Hall" },
  { imageUrl: "/images/network.webp", caption: "Entrepreneurs and investors networking reception" },
  { imageUrl: "/images/artisan.webp", caption: "Artisanal exhibition pavilion showcase" },
  { imageUrl: "/images/booth.webp", caption: "B2B commercial exhibition booths" },
  { imageUrl: "/images/meeting.webp", caption: "Founder roundtable strategy sessions" },
  { imageUrl: "/images/founder.webp", caption: "Pitch competition and product demo stage" },
];

const userNotificationsStore = new Map<string, Array<{
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}>>();

// Seed initial notifications for user
userNotificationsStore.set("default", [
  {
    id: "notif_1",
    title: "Event Registration Confirmed",
    message: "Your ticket for HBS Port-au-Prince 2025 has been issued.",
    type: "ticket",
    isRead: false,
    createdAt: "2025-08-14T10:00:00Z",
  },
  {
    id: "notif_2",
    title: "Summit Schedule Released",
    message: "18 live sessions and masterclasses announced for Karibe.",
    type: "event",
    isRead: false,
    createdAt: "2025-08-10T14:30:00Z",
  },
  {
    id: "notif_3",
    title: "Exhibitor Directory Live",
    message: "Explore 120+ verified Haitian companies showcasing at HBS.",
    type: "info",
    isRead: false,
    createdAt: "2025-08-05T09:15:00Z",
  },
]);

export class ContentController {
  static async listInterviews(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, storiesData);
    } catch (err) {
      next(err);
    }
  }

  static async getInterviewBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const { slug } = req.params;
      const match = storiesData.find((s) => s.slug === slug);
      if (!match) {
        throw AppError.notFound(`Story '${slug}' not found.`);
      }
      return sendSuccess(res, match);
    } catch (err) {
      next(err);
    }
  }

  static async getSponsors(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, partnersList);
    } catch (err) {
      next(err);
    }
  }

  static async getGallery(req: Request, res: Response, next: NextFunction) {
    try {
      return sendSuccess(res, galleryList);
    } catch (err) {
      next(err);
    }
  }

  static async submitContactForm(req: Request, res: Response, next: NextFunction) {
    try {
      const { fullName, email, interest, message } = req.body;

      if (!fullName || !email || !message) {
        throw AppError.badRequest("Full name, email, and message are required.");
      }

      EmailService.sendContactAcknowledgment(email, fullName).catch(() => {});

      return sendSuccess(
        res,
        { status: "received", email, reference: `MSG-${Date.now().toString().slice(-6)}` },
        "Thank you for contacting HBS. Our team will reply within two business days.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  static async subscribeNewsletter(req: Request, res: Response, next: NextFunction) {
    try {
      const rawEmail = String(req.body?.email || "").trim().toLowerCase();

      if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        throw AppError.badRequest("A valid email address is required.");
      }

      const isConnected = await checkDatabaseConnection();

      if (isConnected) {
        const existing = await db
          .select({
            id: newsletterSubscribers.id,
            email: newsletterSubscribers.email,
            isActive: newsletterSubscribers.isActive,
          })
          .from(newsletterSubscribers)
          .where(eq(newsletterSubscribers.email, rawEmail))
          .limit(1);

        if (existing.length > 0 && existing[0].isActive) {
          return sendSuccess(
            res,
            { email: rawEmail, status: "already_subscribed", alreadySubscribed: true },
            "You are already subscribed to HBS updates.",
            200,
          );
        }

        if (existing.length > 0 && !existing[0].isActive) {
          await db
            .update(newsletterSubscribers)
            .set({ isActive: true, subscribedAt: new Date() })
            .where(eq(newsletterSubscribers.id, existing[0].id));
        } else {
          await db
            .insert(newsletterSubscribers)
            .values({ email: rawEmail, isActive: true })
            .onConflictDoNothing();
        }

        memoryNewsletterStore.add(rawEmail);
        return sendSuccess(
          res,
          { email: rawEmail, status: "subscribed", alreadySubscribed: false },
          "You are now subscribed to HBS updates.",
          201,
        );
      }

      if (memoryNewsletterStore.has(rawEmail)) {
        return sendSuccess(
          res,
          { email: rawEmail, status: "already_subscribed", alreadySubscribed: true },
          "You are already subscribed to HBS updates.",
          200,
        );
      }

      memoryNewsletterStore.add(rawEmail);
      return sendSuccess(
        res,
        { email: rawEmail, status: "subscribed", alreadySubscribed: false },
        "You are now subscribed to HBS updates.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  static async getMyNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const isConnected = await checkDatabaseConnection();

      if (isConnected && userId) {
        const dbNotifs = await db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, userId))
          .orderBy(desc(notifications.createdAt))
          .limit(30);

        if (dbNotifs.length > 0) {
          return sendSuccess(res, dbNotifs);
        }
      }

      const userKey = userId || "default";
      const notifs = userNotificationsStore.get(userKey) || userNotificationsStore.get("default") || [];
      return sendSuccess(res, notifs);
    } catch (err) {
      next(err);
    }
  }

  static async markNotificationRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userKey = req.user?.id || "default";
      const notifs = userNotificationsStore.get(userKey) || userNotificationsStore.get("default") || [];

      const target = notifs.find((n) => n.id === id);
      if (target) {
        target.isRead = true;
      }

      return sendSuccess(res, { id, isRead: true });
    } catch (err) {
      next(err);
    }
  }
}

