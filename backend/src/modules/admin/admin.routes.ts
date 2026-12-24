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
adminRouter.get("/events/:id/program", AdminController.getEventProgram);
adminRouter.put("/events/:id/venue", AdminController.updateEventVenue);
adminRouter.post("/events/:id/schedules", AdminController.createEventSchedule);
adminRouter.put("/events/:id/schedules/:scheduleId", AdminController.updateEventSchedule);
adminRouter.delete("/events/:id/schedules/:scheduleId", AdminController.deleteEventSchedule);

adminRouter.get("/exhibitors", AdminController.listExhibitors);
adminRouter.post("/exhibitors", AdminController.createExhibitor);
adminRouter.put("/exhibitors/:id/approve", AdminController.approveExhibitor);
adminRouter.put("/exhibitors/:id/reject", AdminController.rejectExhibitor);
adminRouter.put("/exhibitors/:id", AdminController.updateExhibitor);
adminRouter.delete("/exhibitors/:id", AdminController.deleteExhibitor);

adminRouter.get("/visitors", AdminController.listVisitors);
adminRouter.post("/visitors", AdminController.createUser);
adminRouter.put("/visitors/:userId", AdminController.updateUser);
adminRouter.delete("/visitors/:userId", AdminController.deleteUser);
adminRouter.get("/tickets", AdminController.listTickets);
adminRouter.get("/payments", AdminController.listPayments);

// Extended Application Lifecycles (Full CRUD + Manual Create + Publish/Hide + Account Sync)
adminRouter.get("/speakers", AdminController.listSpeakers);
adminRouter.post("/speakers", AdminController.createSpeaker);
adminRouter.put("/speakers/:id/status", AdminController.updateSpeakerStatus);
adminRouter.put("/speakers/:id", AdminController.updateSpeaker);
adminRouter.delete("/speakers/:id", AdminController.deleteSpeaker);

adminRouter.get("/partners", AdminController.listPartners);
adminRouter.post("/partners", AdminController.createPartner);
adminRouter.put("/partners/:id/status", AdminController.updatePartnerStatus);
adminRouter.put("/partners/:id", AdminController.updatePartner);
adminRouter.delete("/partners/:id", AdminController.deletePartner);

adminRouter.get("/sponsors", AdminController.listSponsors);
adminRouter.post("/sponsors", AdminController.createSponsor);
adminRouter.put("/sponsors/:id/status", AdminController.updateSponsorStatus);
adminRouter.put("/sponsors/:id", AdminController.updateSponsor);
adminRouter.delete("/sponsors/:id", AdminController.deleteSponsor);

adminRouter.get("/volunteers", AdminController.listVolunteers);
adminRouter.post("/volunteers", AdminController.createVolunteer);
adminRouter.put("/volunteers/:id/status", AdminController.updateVolunteerStatus);
adminRouter.put("/volunteers/:id", AdminController.updateVolunteer);
adminRouter.delete("/volunteers/:id", AdminController.deleteVolunteer);

adminRouter.get("/projects", AdminController.listProjects);
adminRouter.post("/projects", AdminController.createProject);
adminRouter.put("/projects/:id/score", AdminController.updateProjectScore);
adminRouter.put("/projects/:id", AdminController.updateProject);
adminRouter.delete("/projects/:id", AdminController.deleteProject);

adminRouter.get("/staff", AdminController.listStaff);
adminRouter.post("/staff", AdminController.createStaff);
adminRouter.put("/staff/:id", AdminController.updateStaff);
adminRouter.delete("/staff/:id", AdminController.deleteStaff);

adminRouter.get("/settings/pitch-fee", AdminController.getPitchFeeSetting);
adminRouter.put("/settings/pitch-fee", AdminController.updatePitchFeeSetting);

adminRouter.get("/audit-logs", AdminController.listAuditLogs);

// Multi-Role Applications & User Governance
adminRouter.get("/role-applications", AdminController.listRoleApplications);
adminRouter.put("/role-applications/:id/decision", AdminController.decideRoleApplication);
adminRouter.put("/role-applications/:id", AdminController.updateRoleApplication);
adminRouter.delete("/role-applications/:id", AdminController.deleteRoleApplication);
adminRouter.get("/users", AdminController.listUsersWithRoles);
adminRouter.post("/users", AdminController.createUser);
adminRouter.put("/users/:userId", AdminController.updateUser);
adminRouter.delete("/users/:userId", AdminController.deleteUser);
adminRouter.post("/users/:userId/roles/grant", AdminController.grantUserRole);
adminRouter.post("/users/:userId/roles/revoke", AdminController.revokeUserRole);
adminRouter.put("/users/:userId/status", AdminController.updateUserStatus);
adminRouter.get("/role-audit-logs", AdminController.listRoleAuditLogs);
