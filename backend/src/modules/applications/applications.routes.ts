import { Router } from "express";
import { ApplicationsController } from "./applications.controller.js";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import { searchLimiter } from "../../middleware/rate-limiter.middleware.js";

export const applicationsRouter = Router();

// Speakers
applicationsRouter.post("/speakers/apply", optionalAuthenticate, ApplicationsController.applySpeaker);
applicationsRouter.get("/speakers", searchLimiter, ApplicationsController.getApprovedSpeakers);

// Partners
applicationsRouter.post("/partners/apply", optionalAuthenticate, ApplicationsController.applyPartner);
applicationsRouter.get("/partners", searchLimiter, ApplicationsController.getApprovedPartners);

// Sponsors
applicationsRouter.get("/sponsors/packages", ApplicationsController.getSponsorshipPackages);
applicationsRouter.get("/sponsors", searchLimiter, ApplicationsController.getApprovedSponsors);
applicationsRouter.post("/sponsors/apply", optionalAuthenticate, ApplicationsController.applySponsor);

// Volunteers
applicationsRouter.get("/volunteers", searchLimiter, ApplicationsController.getApprovedVolunteers);
applicationsRouter.post("/volunteers/apply", optionalAuthenticate, ApplicationsController.applyVolunteer);
applicationsRouter.get("/volunteers/me", authenticate, ApplicationsController.getMyVolunteerStatus);

// Projects & Pitch Your Business
applicationsRouter.get("/projects/fee", ApplicationsController.getPitchFee);
applicationsRouter.get("/projects", searchLimiter, ApplicationsController.getApprovedProjects);
applicationsRouter.get("/projects/:id", searchLimiter, ApplicationsController.getApprovedProjectById);
applicationsRouter.post("/projects/submit", optionalAuthenticate, ApplicationsController.submitProject);
applicationsRouter.get("/projects/me", authenticate, ApplicationsController.getMyProjects);

// Staff (About Page)
applicationsRouter.get("/staff", searchLimiter, ApplicationsController.getPublicStaff);

// Investor Portal
applicationsRouter.post("/investors/profile", authenticate, ApplicationsController.updateInvestorProfile);
applicationsRouter.get("/investors/projects", authenticate, ApplicationsController.getApprovedProjectsForInvestors);

// Youth & Community
applicationsRouter.post("/community/submit", optionalAuthenticate, ApplicationsController.submitCommunity);
applicationsRouter.post("/youth/apply", optionalAuthenticate, ApplicationsController.applyYouth);
