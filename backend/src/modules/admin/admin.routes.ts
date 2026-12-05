import { Router } from "express";
import { AdminController } from "./admin.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";

export const adminRouter = Router();

adminRouter.use(authenticate);
adminRouter.use(requireRole(["ADMIN", "SUPER_ADMIN"]));

// Platform metrics & analytics
adminRouter.get("/analytics/overview", AdminController.getOverviewAnalytics);
adminRouter.get("/analytics/revenue", AdminController.getRevenueChart);

// Management resource endpoints
adminRouter.get("/events", AdminController.listEvents);
adminRouter.post("/events", AdminController.createEvent);
adminRouter.put("/events/:id", AdminController.updateEvent);
adminRouter.delete("/events/:id", AdminController.deleteEvent);

adminRouter.get("/exhibitors", AdminController.listExhibitors);
adminRouter.put("/exhibitors/:id/approve", AdminController.approveExhibitor);
adminRouter.put("/exhibitors/:id/reject", AdminController.rejectExhibitor);

adminRouter.get("/visitors", AdminController.listVisitors);
adminRouter.get("/tickets", AdminController.listTickets);
adminRouter.get("/payments", AdminController.listPayments);

// Extended Application Lifecycles
adminRouter.get("/speakers", AdminController.listSpeakers);
adminRouter.put("/speakers/:id/status", AdminController.updateSpeakerStatus);

adminRouter.get("/partners", AdminController.listPartners);
adminRouter.put("/partners/:id/status", AdminController.updatePartnerStatus);

adminRouter.get("/sponsors", AdminController.listSponsors);
adminRouter.put("/sponsors/:id/status", AdminController.updateSponsorStatus);

adminRouter.get("/volunteers", AdminController.listVolunteers);
adminRouter.put("/volunteers/:id/status", AdminController.updateVolunteerStatus);

adminRouter.get("/projects", AdminController.listProjects);
adminRouter.put("/projects/:id/score", AdminController.updateProjectScore);

adminRouter.get("/audit-logs", AdminController.listAuditLogs);

// Multi-Role Applications & User Governance
adminRouter.get("/role-applications", AdminController.listRoleApplications);
adminRouter.put("/role-applications/:id/decision", AdminController.decideRoleApplication);
adminRouter.get("/users", AdminController.listUsersWithRoles);
adminRouter.post("/users/:userId/roles/grant", AdminController.grantUserRole);
adminRouter.post("/users/:userId/roles/revoke", AdminController.revokeUserRole);
adminRouter.put("/users/:userId/status", AdminController.updateUserStatus);
adminRouter.get("/role-audit-logs", AdminController.listRoleAuditLogs);
