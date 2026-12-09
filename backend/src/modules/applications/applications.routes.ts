import { Router } from "express";
import { ApplicationsController } from "./applications.controller.js";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";

export const applicationsRouter = Router();

// Speakers
applicationsRouter.post("/speakers/apply", optionalAuthenticate, ApplicationsController.applySpeaker);
applicationsRouter.get("/speakers", ApplicationsController.getApprovedSpeakers);

// Partners
applicationsRouter.post("/partners/apply", optionalAuthenticate, ApplicationsController.applyPartner);
applicationsRouter.get("/partners", ApplicationsController.getApprovedPartners);

// Sponsors
applicationsRouter.get("/sponsors/packages", ApplicationsController.getSponsorshipPackages);
applicationsRouter.get("/sponsors", ApplicationsController.getApprovedSponsors);
applicationsRouter.post("/sponsors/apply", optionalAuthenticate, ApplicationsController.applySponsor);

// Volunteers (New Feature)
applicationsRouter.post("/volunteers/apply", optionalAuthenticate, ApplicationsController.applyVolunteer);
applicationsRouter.get("/volunteers/me", authenticate, ApplicationsController.getMyVolunteerStatus);

// Projects & Pitch Your Business
applicationsRouter.get("/projects/fee", ApplicationsController.getPitchFee);
applicationsRouter.post("/projects/submit", optionalAuthenticate, ApplicationsController.submitProject);
applicationsRouter.get("/projects/me", authenticate, ApplicationsController.getMyProjects);

// Investor Portal
applicationsRouter.post("/investors/profile", authenticate, ApplicationsController.updateInvestorProfile);
applicationsRouter.get("/investors/projects", authenticate, ApplicationsController.getApprovedProjectsForInvestors);

// Youth & Community
applicationsRouter.post("/community/submit", optionalAuthenticate, ApplicationsController.submitCommunity);
applicationsRouter.post("/youth/apply", optionalAuthenticate, ApplicationsController.applyYouth);
