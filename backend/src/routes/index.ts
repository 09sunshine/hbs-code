import { Router, Request, Response } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { eventsRouter } from "../modules/events/events.routes.js";
import { exhibitorsRouter } from "../modules/exhibitors/exhibitors.routes.js";
import { boothsRouter } from "../modules/booths/booths.routes.js";
import { ticketsRouter } from "../modules/tickets/tickets.routes.js";
import { paymentsRouter } from "../modules/payments/payments.routes.js";
import { checkinRouter } from "../modules/checkin/checkin.routes.js";
import { contentRouter } from "../modules/content/content.routes.js";
import { adminRouter } from "../modules/admin/admin.routes.js";
import { uploadsRouter } from "../modules/uploads/uploads.routes.js";
import { applicationsRouter } from "../modules/applications/applications.routes.js";
import { rolesRouter } from "../modules/roles/roles.routes.js";
import { experiencesRouter } from "../modules/experiences/experiences.routes.js";
import { PaymentsController } from "../modules/payments/payments.controller.js";
import { sendSuccess } from "../utils/response.js";
import { checkDatabaseConnection } from "../config/database.js";
import { getCacheClient } from "../config/cache.js";

export const apiRouter = Router();

// Health and monitoring check
apiRouter.get("/health", async (_req: Request, res: Response) => {
  const dbStatus = await checkDatabaseConnection();
  const cache = getCacheClient();
  const cacheStatus = await cache.ping();

  return sendSuccess(res, {
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbStatus ? "connected" : "fallback_mode",
    cache: cacheStatus === "PONG" ? "connected (in_memory)" : "degraded",
    version: "1.0.0",
  });
});

// Mounted API resource modules
apiRouter.use("/auth", authRouter);
apiRouter.use("/events", eventsRouter);
apiRouter.use("/exhibitors", exhibitorsRouter);
apiRouter.use("/booths", boothsRouter);
apiRouter.use("/tickets", ticketsRouter);
apiRouter.use("/payments", paymentsRouter);
apiRouter.post("/paym/webhook", PaymentsController.handlePaymWebhook);
apiRouter.post("/webhook/paym", PaymentsController.handlePaymWebhook);
apiRouter.use("/checkin", checkinRouter);
apiRouter.use("/content", contentRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/uploads", uploadsRouter);
apiRouter.use("/experiences", experiencesRouter);
apiRouter.use("/roles", rolesRouter);
apiRouter.use("/applications", applicationsRouter);
apiRouter.use("/", applicationsRouter);
