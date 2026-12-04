import { Router } from "express";
import { CheckInController } from "./checkin.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";
import { ticketScanLimiter } from "../../middleware/rate-limiter.middleware.js";

export const checkinRouter = Router();

checkinRouter.use(ticketScanLimiter);
checkinRouter.use(authenticate);
checkinRouter.use(requireRole(["CHECKIN_STAFF", "ADMIN", "SUPER_ADMIN"]));

checkinRouter.post("/verify", CheckInController.verifyTicket);
checkinRouter.post("/redeem", CheckInController.redeemTicket);

