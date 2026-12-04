import { Router } from "express";
import { EventsController } from "./events.controller.js";
import { searchLimiter } from "../../middleware/rate-limiter.middleware.js";

export const eventsRouter = Router();

eventsRouter.get("/", searchLimiter, EventsController.listEvents);
eventsRouter.get("/:slug", EventsController.getEventBySlug);
eventsRouter.get("/:slug/schedules", EventsController.getEventSchedules);
eventsRouter.get("/:slug/booth-types", EventsController.getEventBoothTypes);

