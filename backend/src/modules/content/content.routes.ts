import { Router } from "express";
import { ContentController } from "./content.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

export const contentRouter = Router();

contentRouter.get("/interviews", ContentController.listInterviews);
contentRouter.get("/interviews/:slug", ContentController.getInterviewBySlug);
contentRouter.get("/sponsors", ContentController.getSponsors);
contentRouter.get("/gallery", ContentController.getGallery);
contentRouter.post("/contact", ContentController.submitContactForm);
contentRouter.post("/newsletter", ContentController.subscribeNewsletter);

// Authenticated user notifications
contentRouter.get("/notifications", authenticate, ContentController.getMyNotifications);
contentRouter.put("/notifications/:id/read", authenticate, ContentController.markNotificationRead);

