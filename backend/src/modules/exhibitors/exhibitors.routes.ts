import { Router } from "express";
import { ExhibitorsController } from "./exhibitors.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";
import { searchLimiter } from "../../middleware/rate-limiter.middleware.js";

export const exhibitorsRouter = Router();

// Public endpoints
exhibitorsRouter.get("/", searchLimiter, ExhibitorsController.listExhibitors);
exhibitorsRouter.get("/:id", searchLimiter, ExhibitorsController.getExhibitorById);

// Authenticated exhibitor workspace endpoints
exhibitorsRouter.get(
  "/me/overview",
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  ExhibitorsController.getMyOverview,
);

exhibitorsRouter.get(
  "/me/profile",
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  ExhibitorsController.getMyProfile,
);

exhibitorsRouter.put(
  "/me/profile",
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  ExhibitorsController.updateMyProfile,
);

exhibitorsRouter.get(
  "/me/products",
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  ExhibitorsController.getMyProducts,
);

exhibitorsRouter.post(
  "/me/products",
  authenticate,
  requireRole(["EXHIBITOR", "ADMIN"]),
  ExhibitorsController.addProduct,
);

