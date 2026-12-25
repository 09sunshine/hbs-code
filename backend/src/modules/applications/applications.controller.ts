import { Request, Response, NextFunction } from "express";
import { db, checkDatabaseConnection } from "../../config/database.js";
import {
  speakerApplications,
  partnerApplications,
  sponsorshipPackages,
  sponsorshipApplications,
  volunteerApplications,
  projectSubmissions,
  staffMembers,
  investorProfiles,
  youthApplications,
  communitySubmissions,
} from "../../database/schema/index.js";
import { eq, desc, and, inArray } from "drizzle-orm";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { logger } from "../../config/logger.js";
import { redisClient } from "../../config/redis.js";
import { RolesService } from "../../services/roles.service.js";
import { sanitizeMediaUrl, sanitizeExternalUrl } from "../../utils/url-sanitizer.js";
import { SettingsService } from "../../services/settings.service.js";

// In-memory fallback stores
export const memorySpeakersStore = new Map<string, any>();
export const memoryPartnersStore = new Map<string, any>();
export const memorySponsorsStore = new Map<string, any>();
export const memoryVolunteersStore = new Map<string, any>();
export const memoryProjectsStore = new Map<string, any>();
export const memoryYouthStore = new Map<string, any>();
export const memoryCommunityStore = new Map<string, any>();
export const memoryInvestorsStore = new Map<string, any>();

export class ApplicationsController {
  // ==========================================
  // SPEAKER APPLICATIONS
  // ==========================================
  static async applySpeaker(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        fullName,
        email,
        phone,
        country = "Haiti",
        city,
        preferredCity,
        organization,
        position,
        jobTitle,
        biography,
        bio,
        expertise,
        proposedTopic,
        topicTitle,
        presentationSummary,
        preferredCities,
        speakingFormat = "keynote",
        cvPortfolioUrl,
        photoUrl,
        linkedinUrl,
        availability,
      } = req.body;

      const spkPosition = String(position || jobTitle || "").trim();
      const spkTopic = String(proposedTopic || topicTitle || "").trim();
      const spkBiography = String(biography || bio || presentationSummary || "").trim();
      const spkSummary = String(presentationSummary || biography || bio || "").trim();
      const spkCity = String(city || preferredCity || "Port-au-Prince").trim();
      const safePhotoUrl = sanitizeMediaUrl(photoUrl, "Professional headshot photo");
      const safeLinkedinUrl = sanitizeExternalUrl(linkedinUrl, "LinkedIn / Portfolio URL");
      const safeCvUrl = sanitizeExternalUrl(cvPortfolioUrl, "CV / Credentials link");

      if (!fullName || !email || !phone || !spkCity || !organization || !spkPosition || !spkTopic || !spkSummary) {
        throw AppError.badRequest("All core speaker application fields are required.");
      }

      if (!safePhotoUrl) {
        throw AppError.badRequest("Professional headshot photo is mandatory for speaker applications.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        const [inserted] = await db
          .insert(speakerApplications)
          .values({
            userId: req.user?.id || null,
            fullName: String(fullName).trim(),
            email: email.toLowerCase().trim(),
            phone: String(phone).trim(),
            country: String(country || "Haiti").trim(),
            city: spkCity,
            organization: String(organization).trim(),
            position: spkPosition,
            biography: spkBiography,
            expertise: expertise ? String(expertise).trim() : "",
            proposedTopic: spkTopic,
            presentationSummary: spkSummary,
            preferredCities: preferredCities || [spkCity],
            speakingFormat,
            cvPortfolioUrl: safeCvUrl,
            photoUrl: safePhotoUrl,
            linkedinUrl: safeLinkedinUrl,
            availability,
            status: "submitted",
            isPublished: false,
          })
          .returning();
        record = inserted;
      } else {
        record = {
          id: `spk_${Date.now()}`,
          userId: req.user?.id || null,
          fullName: String(fullName).trim(),
          email: email.toLowerCase().trim(),
          phone: String(phone).trim(),
          country: String(country || "Haiti").trim(),
          city: spkCity,
          organization: String(organization).trim(),
          position: spkPosition,
          biography: spkBiography,
          expertise,
          proposedTopic: spkTopic,
          presentationSummary: spkSummary,
          preferredCities: preferredCities || [spkCity],
          speakingFormat,
          cvPortfolioUrl: safeCvUrl,
          photoUrl: safePhotoUrl,
          linkedinUrl: safeLinkedinUrl,
          availability,
          status: "submitted",
          isPublished: false,
          createdAt: new Date(),
        };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memorySpeakersStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email,
          name: fullName,
          requestedRole: "SPEAKER",
          organization,
          city: spkCity,
          applicationData: { proposedTopic: spkTopic, speakingFormat, position: spkPosition, summary: spkSummary },
          ipAddress: req.ip,
        });
      }
      logger.info({ id: record.id, email: record.email }, "Speaker application submitted");
      return sendSuccess(res, enriched, "Speaker application submitted successfully. The HBS curation committee will review your proposal.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async getApprovedSpeakers(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: speakerApplications.id,
            fullName: speakerApplications.fullName,
            country: speakerApplications.country,
            city: speakerApplications.city,
            organization: speakerApplications.organization,
            position: speakerApplications.position,
            biography: speakerApplications.biography,
            expertise: speakerApplications.expertise,
            proposedTopic: speakerApplications.proposedTopic,
            presentationSummary: speakerApplications.presentationSummary,
            preferredCities: speakerApplications.preferredCities,
            speakingFormat: speakerApplications.speakingFormat,
            photoUrl: speakerApplications.photoUrl,
            linkedinUrl: speakerApplications.linkedinUrl,
            status: speakerApplications.status,
            isPublished: speakerApplications.isPublished,
            createdAt: speakerApplications.createdAt,
          })
          .from(speakerApplications)
          .where(and(eq(speakerApplications.status, "approved"), eq(speakerApplications.isPublished, true)))
          .orderBy(desc(speakerApplications.createdAt));
        return sendSuccess(res, list);
      }

      const memList = Array.from(memorySpeakersStore.values()).filter(
        (s) => String(s.status || "").toLowerCase() === "approved" && s.isPublished !== false,
      );
      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // PARTNER APPLICATIONS
  // ==========================================
  static async applyPartner(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        organizationName,
        organizationType = "corporate",
        websiteUrl,
        contactName,
        email,
        contactEmail,
        phone,
        contactPhone,
        city = "Port-au-Prince",
        description,
        scopeOfCollaboration,
        partnershipObjectives,
        proposedContribution,
        preferredCities,
        logoUrl,
        documentsUrl,
      } = req.body;

      const pEmail = (email || contactEmail || "").toLowerCase().trim();
      const pPhone = phone || contactPhone || "+509 3000 0000";
      const pDesc = description || scopeOfCollaboration || "Institutional partnership proposal";
      const pObjectives = partnershipObjectives || scopeOfCollaboration || "Collaboration and growth";
      const pContribution = proposedContribution || scopeOfCollaboration || "Co-hosting sessions and regional support";
      const safeLogoUrl = sanitizeMediaUrl(logoUrl, "Organization logo");
      const safeWebsiteUrl = sanitizeExternalUrl(websiteUrl, "Website URL");
      const safeDocumentsUrl = sanitizeExternalUrl(documentsUrl, "Documents URL");

      if (!organizationName || !contactName || !pEmail || !pPhone) {
        throw AppError.badRequest("All core partnership application fields are required.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        const [inserted] = await db
          .insert(partnerApplications)
          .values({
            userId: req.user?.id || null,
            organizationName: String(organizationName).trim(),
            organizationType,
            websiteUrl: safeWebsiteUrl,
            contactName: String(contactName).trim(),
            email: pEmail,
            phone: pPhone,
            city: String(city || "Port-au-Prince").trim(),
            description: pDesc,
            partnershipObjectives: pObjectives,
            proposedContribution: pContribution,
            preferredCities: preferredCities || [city],
            logoUrl: safeLogoUrl,
            documentsUrl: safeDocumentsUrl,
            status: "submitted",
            isPublished: false,
          })
          .returning();
        record = inserted;
      } else {
        record = {
          id: `prt_${Date.now()}`,
          userId: req.user?.id || null,
          organizationName: String(organizationName).trim(),
          organizationType,
          websiteUrl: safeWebsiteUrl,
          contactName: String(contactName).trim(),
          email: pEmail,
          phone: pPhone,
          city: String(city || "Port-au-Prince").trim(),
          description: pDesc,
          partnershipObjectives: pObjectives,
          proposedContribution: pContribution,
          preferredCities: preferredCities || [city],
          logoUrl: safeLogoUrl,
          documentsUrl: safeDocumentsUrl,
          status: "submitted",
          isPublished: false,
          createdAt: new Date(),
        };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memoryPartnersStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email: pEmail,
          name: contactName,
          requestedRole: "PARTNER",
          organization: organizationName,
          city,
          applicationData: { organizationType, objectives: pObjectives, contribution: pContribution },
          ipAddress: req.ip,
        });
      }
      logger.info({ id: record.id, organizationName }, "Partner application submitted");
      return sendSuccess(res, enriched, "Partnership application received. Our national partnership team will review and reply within 48 hours.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async getApprovedPartners(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: partnerApplications.id,
            organizationName: partnerApplications.organizationName,
            organizationType: partnerApplications.organizationType,
            websiteUrl: partnerApplications.websiteUrl,
            city: partnerApplications.city,
            description: partnerApplications.description,
            partnershipObjectives: partnerApplications.partnershipObjectives,
            proposedContribution: partnerApplications.proposedContribution,
            preferredCities: partnerApplications.preferredCities,
            logoUrl: partnerApplications.logoUrl,
            status: partnerApplications.status,
            isPublished: partnerApplications.isPublished,
            createdAt: partnerApplications.createdAt,
          })
          .from(partnerApplications)
          .where(and(eq(partnerApplications.isPublished, true), eq(partnerApplications.status, "approved")))
          .orderBy(desc(partnerApplications.createdAt));
        return sendSuccess(res, list);
      }

      const memList = Array.from(memoryPartnersStore.values()).filter(
        (p) => p.isPublished && String(p.status || "").toLowerCase() === "approved",
      );
      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  static async getApprovedSponsors(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: sponsorshipApplications.id,
            companyName: sponsorshipApplications.companyName,
            tierName: sponsorshipApplications.tierName,
            logoUrl: sponsorshipApplications.logoUrl,
            brandingAssetsUrl: sponsorshipApplications.brandingAssetsUrl,
            websiteUrl: sponsorshipApplications.websiteUrl,
            status: sponsorshipApplications.status,
            isPublished: sponsorshipApplications.isPublished,
            createdAt: sponsorshipApplications.createdAt,
          })
          .from(sponsorshipApplications)
          .where(
            and(
              eq(sponsorshipApplications.isPublished, true),
              inArray(sponsorshipApplications.status, ["approved", "paid"]),
            ),
          )
          .orderBy(desc(sponsorshipApplications.createdAt));
        return sendSuccess(res, list);
      }

      const memList = Array.from(memorySponsorsStore.values()).filter((s) => s.isPublished);
      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // SPONSORSHIP PACKAGES & APPLICATIONS
  // ==========================================
  static async getSponsorshipPackages(_req: Request, res: Response, next: NextFunction) {
    try {
      const cacheKey = "sponsors:packages";
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return sendSuccess(res, JSON.parse(cached));
      }

      const isConnected = await checkDatabaseConnection();
      let packagesList: any[] = [];
      if (isConnected) {
        packagesList = await db
          .select()
          .from(sponsorshipPackages)
          .where(eq(sponsorshipPackages.isActive, true))
          .orderBy(sponsorshipPackages.orderIndex);
      }

      if (packagesList.length === 0) {
        // Default packages fallback
        packagesList = [
          { tier: "TITLE_SPONSOR", name: "Title Sponsor (Official Presenting Partner)", priceUsd: 25000, description: "Maximum brand integration, VIP summit naming rights, premier exhibition island, and keynote session.", benefits: ["Title logo placement", "10 VIP roadshow passes", "Keynote address", "Island pavilion booth", "National media campaign"], capacity: 1, availableCount: 1 },
          { tier: "PLATINUM_SPONSOR", name: "Platinum Sponsor", priceUsd: 15000, description: "High-visibility leadership partner with prime exhibition space, panel participation, and full roadshow exposure.", benefits: ["Platinum logo placement", "6 VIP passes", "Executive panel seat", "Prime corner booth", "Press release feature"], capacity: 2, availableCount: 2 },
          { tier: "GOLD_SPONSOR", name: "Gold Sponsor", priceUsd: 10000, description: "Strategic partner with prominent brand positioning, exhibition booth, and B2B lounge branding.", benefits: ["Gold logo placement", "4 VIP passes", "Standard plus booth", "B2B meeting sponsor credit"], capacity: 4, availableCount: 4 },
          { tier: "SILVER_SPONSOR", name: "Silver Sponsor", priceUsd: 5000, description: "Corporate supporter with exhibition presence and official program directory profile.", benefits: ["Silver logo placement", "2 VIP passes", "Standard booth", "Program directory profile"], capacity: 6, availableCount: 6 },
          { tier: "BRONZE_SPONSOR", name: "Bronze Sponsor", priceUsd: 2500, description: "Entry-level corporate patron supporting entrepreneurship development in Haiti.", benefits: ["Bronze logo placement", "2 Standard passes", "Directory listing"], capacity: 10, availableCount: 10 },
          { tier: "CITY_SPONSOR", name: "City Sponsor (Host City Partner)", priceUsd: 3500, description: "Exclusive naming co-sponsor for a specific host city summit edition.", benefits: ["Host city banner branding", "3 VIP passes", "City opening remarks", "Preferred local booth"], capacity: 5, availableCount: 5 },
          { tier: "YOUTH_SPONSOR", name: "Youth Entrepreneurship Sponsor", priceUsd: 4000, description: "Dedicated sponsor supporting young founders, student passes, and youth pitch prizes.", benefits: ["Youth stage naming rights", "Student ticket grant credit", "Pitch judging seat"], capacity: 3, availableCount: 3 },
          { tier: "INNOVATION_SPONSOR", name: "Innovation Sponsor", priceUsd: 3000, description: "Showcase partner for the Tech Pavilion and digital transformation zone.", benefits: ["Tech Pavilion branding", "Demo stage speaking slot", "Tech track signage"], capacity: 4, availableCount: 4 }
        ];
      }

      await redisClient.set(cacheKey, JSON.stringify(packagesList), "EX", 60);
      return sendSuccess(res, packagesList);
    } catch (err) {
      next(err);
    }
  }

  static async applySponsor(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        companyName,
        contactName,
        email,
        contactEmail,
        phone,
        contactPhone,
        tierName,
        packageTier,
        packageId,
        customProposalRequested = false,
        budgetUsd,
        amountUsd,
        brandingAssetsUrl,
      } = req.body;

      const sEmail = (email || contactEmail || "").toLowerCase().trim();
      const sPhone = phone || contactPhone || "+509 3000 0000";
      const sTier = tierName || packageTier || "Custom Sponsor";
      const sBudget = budgetUsd !== undefined ? Number(budgetUsd) : (amountUsd !== undefined ? Number(amountUsd) : null);

      if (!companyName || !contactName || !sEmail || !sTier) {
        throw AppError.badRequest("Company name, contact name, email, phone, and tier name are required.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        const [inserted] = await db
          .insert(sponsorshipApplications)
          .values({
            userId: req.user?.id || null,
            packageId: packageId || null,
            companyName,
            contactName,
            email: sEmail,
            phone: sPhone,
            tierName: sTier,
            customProposalRequested: Boolean(customProposalRequested),
            budgetUsd: sBudget,
            brandingAssetsUrl,
            status: "submitted",
          })
          .returning();
        record = inserted;
      } else {
        record = {
          id: `spn_${Date.now()}`,
          userId: req.user?.id || null,
          companyName,
          contactName,
          email: sEmail,
          phone: sPhone,
          tierName: sTier,
          customProposalRequested: Boolean(customProposalRequested),
          budgetUsd: sBudget,
          brandingAssetsUrl,
          status: "submitted",
          createdAt: new Date(),
        };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
        reviewStatus: "SUBMITTED",
        paymentStatus: "PENDING",
      };

      memorySponsorsStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email: sEmail,
          name: contactName,
          requestedRole: "SPONSOR",
          organization: companyName,
          applicationData: { tier: sTier, budgetUsd: sBudget },
          ipAddress: req.ip,
        });
      }
      logger.info({ id: record.id, companyName, tierName: sTier }, "Sponsorship application submitted");
      return sendSuccess(res, enriched, "Sponsorship application submitted successfully. An HBS executive director will contact you.", 201);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // VOLUNTEER MANAGEMENT (NEW FEATURE)
  // ==========================================
  static async applyVolunteer(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        fullName,
        email,
        phone,
        cityOfResidence,
        city,
        preferredCity,
        skills,
        preferredTrack,
        experience,
        languages = ["fr", "ht", "en"],
        preferredRoles,
        availability = "Full summit",
        motivation = "Contributing to economic empowerment in Haiti",
        biography,
        cvUrl,
        photoUrl,
      } = req.body;

      const vCityRes = cityOfResidence || city || "Port-au-Prince";
      const vCityPref = preferredCity || city || vCityRes;
      const vSkills = skills || preferredTrack || "General Operations";
      const safePhotoUrl = sanitizeMediaUrl(photoUrl, "Volunteer photo");

      if (!fullName || !email || !phone) {
        throw AppError.badRequest("All volunteer required fields must be filled.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        const [inserted] = await db
          .insert(volunteerApplications)
          .values({
            userId: req.user?.id || null,
            fullName,
            email: email.toLowerCase().trim(),
            phone,
            cityOfResidence: vCityRes,
            preferredCity: vCityPref,
            skills: vSkills,
            experience: experience || "",
            languages: Array.isArray(languages) ? languages : [languages],
            preferredRoles: Array.isArray(preferredRoles) ? preferredRoles : ["coordination"],
            availability,
            motivation,
            biography: biography ? String(biography).trim() : null,
            cvUrl,
            photoUrl: safePhotoUrl,
            status: "submitted",
            attendanceStatus: "registered",
            isPublished: false,
          })
          .returning();
        record = inserted;
      } else {
        record = {
          id: `vol_${Date.now()}`,
          userId: req.user?.id || null,
          fullName,
          email: email.toLowerCase().trim(),
          phone,
          cityOfResidence: vCityRes,
          preferredCity: vCityPref,
          skills: vSkills,
          experience: experience || "",
          languages: Array.isArray(languages) ? languages : [languages],
          preferredRoles: Array.isArray(preferredRoles) ? preferredRoles : ["coordination"],
          availability,
          motivation,
          biography: biography ? String(biography).trim() : null,
          cvUrl,
          photoUrl: safePhotoUrl,
          status: "submitted",
          attendanceStatus: "registered",
          isPublished: false,
          createdAt: new Date(),
        };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memoryVolunteersStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email,
          name: fullName,
          requestedRole: "VOLUNTEER",
          city: vCityPref,
          applicationData: { skills: vSkills, availability, preferredRoles },
          ipAddress: req.ip,
        });
      }
      logger.info({ id: record.id, email: record.email, city: vCityPref }, "Volunteer application submitted");
      return sendSuccess(res, enriched, "Thank you for volunteering with HBS! The volunteer coordinator will contact you with orientation details.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async getMyVolunteerStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const userEmail = req.user?.email;
      const userId = req.user?.id;

      if (!userEmail && !userId) {
        throw AppError.unauthorized("Authentication required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select()
          .from(volunteerApplications)
          .where(userId ? eq(volunteerApplications.userId, userId) : eq(volunteerApplications.email, userEmail!))
          .limit(1);
        if (list.length > 0) return sendSuccess(res, list[0]);
      }

      const memList = Array.from(memoryVolunteersStore.values()).find(
        (v) => (userId && v.userId === userId) || (userEmail && v.email === userEmail)
      );
      return sendSuccess(res, memList || null);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // PITCH YOUR BUSINESS / PROJECT SUBMISSIONS
  // ==========================================
  static async getPitchFee(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const feeUsd = await SettingsService.getPitchFeeUsd();
      return sendSuccess(res, { feeUsd, currency: "USD" });
    } catch (err) {
      next(err);
    }
  }

  static async submitProject(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        projectName,
        projectTitle,
        founderName,
        founderEmail,
        contactEmail,
        founderPhone,
        companyName,
        industry,
        sector,
        city,
        targetCity,
        businessDescription,
        pitchSummary,
        problem,
        proposedSolution,
        targetMarket,
        revenueModel,
        developmentStage = "mvp",
        achievements,
        teamSummary,
        investmentRequestedUsd,
        fundingGoalUsd,
        useOfFunds = "Scaling operations, product engineering and market distribution",
        financingPreference = "equity",
        pitchDeckUrl,
        businessPlanUrl,
        financialProjectionsUrl,
        videoUrl,
        imageUrl,
      } = req.body;

      const pName = projectName || projectTitle;
      const pEmail = (founderEmail || contactEmail || "").toLowerCase().trim();
      const pPhone = founderPhone || "+509 3000 0000";
      const pIndustry = industry || sector || "Technology";
      const pCity = city || targetCity || "Port-au-Prince";
      const pDesc = businessDescription || pitchSummary || "Innovative venture in Haiti";
      const pInvestment = Number(investmentRequestedUsd || fundingGoalUsd || 10000);
      const safeImageUrl = sanitizeMediaUrl(imageUrl, "Project cover image");

      if (!pName || !founderName || !pEmail) {
        throw AppError.badRequest("All mandatory pitch and investment proposal fields are required.");
      }

      const submissionFeeUsd = await SettingsService.getPitchFeeUsd();
      const initialPaymentStatus = submissionFeeUsd <= 0 ? "waived" : "pending";

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        try {
          const [inserted] = await db
            .insert(projectSubmissions)
            .values({
              userId: req.user?.id || null,
              projectName: pName,
              founderName,
              founderEmail: pEmail,
              founderPhone: pPhone,
              companyName: companyName || pName,
              industry: pIndustry,
              city: pCity,
              businessDescription: pDesc,
              problem: problem || pDesc,
              proposedSolution: proposedSolution || pDesc,
              targetMarket: targetMarket || "National & Diaspora",
              revenueModel: revenueModel || "Subscription / Sales",
              developmentStage,
              achievements,
              teamSummary,
              investmentRequestedUsd: Math.max(1000, pInvestment),
              useOfFunds,
              financingPreference,
              submissionFeeUsd,
              paymentStatus: initialPaymentStatus,
              pitchDeckUrl,
              businessPlanUrl,
              financialProjectionsUrl,
              videoUrl,
              imageUrl: safeImageUrl,
              status: "submitted",
              isPublished: false,
            })
            .returning();
          record = inserted;
        } catch (dbErr) {
          logger.warn({ err: dbErr }, "Database insert for project submission failed, falling back to memory");
        }
      }

      if (!record) {
        record = {
          id: `prj_${Date.now()}`,
          userId: req.user?.id || null,
          projectName: pName,
          founderName,
          founderEmail: pEmail,
          founderPhone: pPhone,
          companyName: companyName || pName,
          industry: pIndustry,
          city: pCity,
          businessDescription: pDesc,
          problem: problem || pDesc,
          proposedSolution: proposedSolution || pDesc,
          targetMarket: targetMarket || "National & Diaspora",
          revenueModel: revenueModel || "Subscription / Sales",
          developmentStage,
          achievements,
          teamSummary,
          investmentRequestedUsd: pInvestment,
          useOfFunds,
          financingPreference,
          submissionFeeUsd,
          paymentStatus: initialPaymentStatus,
          pitchDeckUrl,
          businessPlanUrl,
          financialProjectionsUrl,
          videoUrl,
          imageUrl: safeImageUrl,
          status: "submitted",
          isPublished: false,
          createdAt: new Date(),
        };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memoryProjectsStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email: pEmail,
          name: founderName,
          requestedRole: "FOUNDER",
          organization: companyName || pName,
          city: pCity,
          applicationData: { projectName: pName, industry: pIndustry, stage: developmentStage, investmentRequestedUsd: pInvestment },
          ipAddress: req.ip,
        });
      }
      logger.info({ id: record.id, projectName: pName }, "Project pitch submitted for investment review");
      return sendSuccess(res, enriched, "Project successfully submitted to the HBS Investment & Pitch Committee.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async getMyProjects(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const userEmail = req.user?.email;

      if (!userId && !userEmail) {
        throw AppError.unauthorized("Authentication required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected && userId) {
        const list = await db
          .select()
          .from(projectSubmissions)
          .where(eq(projectSubmissions.userId, userId))
          .orderBy(desc(projectSubmissions.createdAt));
        return sendSuccess(res, list);
      }

      const memList = Array.from(memoryProjectsStore.values()).filter(
        (p) => (userId && p.userId === userId) || (userEmail && p.founderEmail === userEmail)
      );
      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // INVESTOR PORTAL
  // ==========================================
  static async updateInvestorProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) throw AppError.unauthorized("Authentication required.");

      const {
        organizationName,
        investorType = "Angel",
        investmentStages,
        preferredIndustries,
        ticketSizeMinUsd = 5000,
        ticketSizeMaxUsd = 250000,
        geographicFocus,
        bio,
        websiteUrl,
        linkedinUrl,
      } = req.body;

      if (!organizationName) {
        throw AppError.badRequest("Organization or entity name is required.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;

      if (isConnected) {
        const [upserted] = await db
          .insert(investorProfiles)
          .values({
            userId,
            organizationName,
            investorType,
            investmentStages: Array.isArray(investmentStages) ? investmentStages : ["Seed", "Early Stage"],
            preferredIndustries: Array.isArray(preferredIndustries) ? preferredIndustries : ["Tech", "Agriculture"],
            ticketSizeMinUsd: Number(ticketSizeMinUsd),
            ticketSizeMaxUsd: Number(ticketSizeMaxUsd),
            geographicFocus: Array.isArray(geographicFocus) ? geographicFocus : ["Haiti", "Caribbean"],
            bio,
            websiteUrl,
            linkedinUrl,
            isVerified: false,
            verificationStatus: "pending",
          })
          .onConflictDoUpdate({
            target: investorProfiles.userId,
            set: {
              organizationName,
              investorType,
              investmentStages: Array.isArray(investmentStages) ? investmentStages : ["Seed", "Early Stage"],
              preferredIndustries: Array.isArray(preferredIndustries) ? preferredIndustries : ["Tech", "Agriculture"],
              ticketSizeMinUsd: Number(ticketSizeMinUsd),
              ticketSizeMaxUsd: Number(ticketSizeMaxUsd),
              geographicFocus: Array.isArray(geographicFocus) ? geographicFocus : ["Haiti", "Caribbean"],
              bio,
              websiteUrl,
              linkedinUrl,
              updatedAt: new Date(),
            },
          })
          .returning();
        record = upserted;
      } else {
        record = {
          userId,
          organizationName,
          investorType,
          investmentStages,
          preferredIndustries,
          ticketSizeMinUsd,
          ticketSizeMaxUsd,
          geographicFocus,
          bio,
          websiteUrl,
          linkedinUrl,
          isVerified: false,
          verificationStatus: "pending",
        };
      }

      memoryInvestorsStore.set(userId, record);
      return sendSuccess(res, record, "Investor profile updated. Credentials under verification by HBS dealflow.");
    } catch (err) {
      next(err);
    }
  }

  static async getApprovedProjectsForInvestors(_req: Request, res: Response, next: NextFunction) {
    try {
      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: projectSubmissions.id,
            projectName: projectSubmissions.projectName,
            founderName: projectSubmissions.founderName,
            companyName: projectSubmissions.companyName,
            industry: projectSubmissions.industry,
            city: projectSubmissions.city,
            businessDescription: projectSubmissions.businessDescription,
            problem: projectSubmissions.problem,
            proposedSolution: projectSubmissions.proposedSolution,
            developmentStage: projectSubmissions.developmentStage,
            investmentRequestedUsd: projectSubmissions.investmentRequestedUsd,
            financingPreference: projectSubmissions.financingPreference,
            score: projectSubmissions.score,
            status: projectSubmissions.status,
          })
          .from(projectSubmissions)
          .where(eq(projectSubmissions.status, "approved"))
          .orderBy(desc(projectSubmissions.score));
        return sendSuccess(res, list);
      }

      const memList = Array.from(memoryProjectsStore.values()).filter((p) => p.status === "approved" || p.status === "shortlisted");
      return sendSuccess(res, memList);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Public confirmed Volunteers directory (Redis cached, sub-50ms)
   */
  static async getApprovedVolunteers(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const cacheVersion = (await redisClient.get("cache:v:public")) || "1";
      const cacheKey = `public:volunteers:v${cacheVersion}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) return sendSuccess(res, JSON.parse(cached));

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: volunteerApplications.id,
            fullName: volunteerApplications.fullName,
            city: volunteerApplications.preferredCity,
            assignedCity: volunteerApplications.assignedCity,
            assignedRole: volunteerApplications.assignedRole,
            skills: volunteerApplications.skills,
            experience: volunteerApplications.experience,
            languages: volunteerApplications.languages,
            availability: volunteerApplications.availability,
            motivation: volunteerApplications.motivation,
            biography: volunteerApplications.biography,
            photoUrl: volunteerApplications.photoUrl,
            orderIndex: volunteerApplications.orderIndex,
            createdAt: volunteerApplications.createdAt,
          })
          .from(volunteerApplications)
          .where(and(eq(volunteerApplications.status, "approved"), eq(volunteerApplications.isPublished, true)))
          .orderBy(volunteerApplications.orderIndex, desc(volunteerApplications.createdAt));

        await redisClient.set(cacheKey, JSON.stringify(list), "EX", 60);
        return sendSuccess(res, list);
      }

      const mem = Array.from(memoryVolunteersStore.values()).filter(
        (v) => String(v.status || "").toLowerCase() === "approved" && v.isPublished !== false,
      );
      return sendSuccess(res, mem);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Public confirmed Pitching Projects directory (Redis cached, sub-50ms)
   */
  static async getApprovedProjects(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const cacheVersion = (await redisClient.get("cache:v:public")) || "1";
      const cacheKey = `public:projects:v${cacheVersion}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) return sendSuccess(res, JSON.parse(cached));

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: projectSubmissions.id,
            projectName: projectSubmissions.projectName,
            founderName: projectSubmissions.founderName,
            companyName: projectSubmissions.companyName,
            industry: projectSubmissions.industry,
            city: projectSubmissions.city,
            businessDescription: projectSubmissions.businessDescription,
            developmentStage: projectSubmissions.developmentStage,
            investmentRequestedUsd: projectSubmissions.investmentRequestedUsd,
            financingPreference: projectSubmissions.financingPreference,
            imageUrl: projectSubmissions.imageUrl,
            status: projectSubmissions.status,
            createdAt: projectSubmissions.createdAt,
          })
          .from(projectSubmissions)
          .where(
            and(
              inArray(projectSubmissions.status, ["approved", "shortlisted"]),
              eq(projectSubmissions.isPublished, true),
            ),
          )
          .orderBy(desc(projectSubmissions.createdAt));

        await redisClient.set(cacheKey, JSON.stringify(list), "EX", 60);
        return sendSuccess(res, list);
      }

      const mem = Array.from(memoryProjectsStore.values()).filter(
        (p) => ["approved", "shortlisted"].includes(String(p.status || "").toLowerCase()) && p.isPublished !== false,
      );
      return sendSuccess(res, mem);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Public Pitching Project detail by UUID (Redis cached, sub-50ms)
   */
  static async getApprovedProjectById(req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const id = String(req.params.id || "").trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

      const cacheVersion = (await redisClient.get("cache:v:public")) || "1";
      const cacheKey = `public:project:v${cacheVersion}:${id}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) return sendSuccess(res, JSON.parse(cached));

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        if (!isUuid) throw AppError.notFound(`Project '${id}' not found.`);

        const rows = await db
          .select({
            id: projectSubmissions.id,
            projectName: projectSubmissions.projectName,
            founderName: projectSubmissions.founderName,
            companyName: projectSubmissions.companyName,
            industry: projectSubmissions.industry,
            city: projectSubmissions.city,
            businessDescription: projectSubmissions.businessDescription,
            problem: projectSubmissions.problem,
            proposedSolution: projectSubmissions.proposedSolution,
            targetMarket: projectSubmissions.targetMarket,
            revenueModel: projectSubmissions.revenueModel,
            developmentStage: projectSubmissions.developmentStage,
            achievements: projectSubmissions.achievements,
            teamSummary: projectSubmissions.teamSummary,
            investmentRequestedUsd: projectSubmissions.investmentRequestedUsd,
            useOfFunds: projectSubmissions.useOfFunds,
            financingPreference: projectSubmissions.financingPreference,
            imageUrl: projectSubmissions.imageUrl,
            videoUrl: projectSubmissions.videoUrl,
            status: projectSubmissions.status,
            createdAt: projectSubmissions.createdAt,
          })
          .from(projectSubmissions)
          .where(
            and(
              eq(projectSubmissions.id, id),
              inArray(projectSubmissions.status, ["approved", "shortlisted"]),
              eq(projectSubmissions.isPublished, true),
            ),
          )
          .limit(1);

        if (rows.length === 0) throw AppError.notFound(`Project '${id}' not found.`);

        await redisClient.set(cacheKey, JSON.stringify(rows[0]), "EX", 60);
        return sendSuccess(res, rows[0]);
      }

      const mem = memoryProjectsStore.get(id);
      if (mem && ["approved", "shortlisted"].includes(String(mem.status || "").toLowerCase()) && mem.isPublished !== false) {
        return sendSuccess(res, mem);
      }
      throw AppError.notFound(`Project '${id}' not found.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Public HBS Staff & Team directory for About page (Redis cached, sub-50ms)
   */
  static async getPublicStaff(_req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const cacheVersion = (await redisClient.get("cache:v:public")) || "1";
      const cacheKey = `public:staff:v${cacheVersion}`;
      const cached = await redisClient.get(cacheKey);
      if (cached) return sendSuccess(res, JSON.parse(cached));

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        const list = await db
          .select({
            id: staffMembers.id,
            fullName: staffMembers.fullName,
            roleTitle: staffMembers.roleTitle,
            department: staffMembers.department,
            email: staffMembers.email,
            phone: staffMembers.phone,
            photoUrl: staffMembers.photoUrl,
            bio: staffMembers.bio,
            orderIndex: staffMembers.orderIndex,
          })
          .from(staffMembers)
          .where(eq(staffMembers.isPublished, true))
          .orderBy(staffMembers.orderIndex, desc(staffMembers.createdAt));

        await redisClient.set(cacheKey, JSON.stringify(list), "EX", 60);
        return sendSuccess(res, list);
      }

      return sendSuccess(res, []);
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // COMMUNITY & YOUTH
  // ==========================================
  static async submitCommunity(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        city = "Port-de-Paix",
        category = "Environmental Sanitation",
        title,
        initiativeTitle,
        problemDescription,
        description,
        communityImpact,
        proposedSolution,
        requiredResources,
        businessOpportunities,
      } = req.body;

      const cTitle = title || initiativeTitle;
      const cProblem = problemDescription || description || "Community infrastructure need";
      const cImpact = communityImpact || description || "Significant regional civic benefit";
      const cSolution = proposedSolution || description || "Collaborative municipal and private initiative";
      const cResources = requiredResources || "Volunteers, technical tooling and sponsorship";

      if (!cTitle) {
        throw AppError.badRequest("All community development submission fields are required.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;
      if (isConnected) {
        const [inserted] = await db
          .insert(communitySubmissions)
          .values({
            userId: req.user?.id || null,
            city,
            category,
            title: cTitle,
            problemDescription: cProblem,
            communityImpact: cImpact,
            proposedSolution: cSolution,
            requiredResources: cResources,
            businessOpportunities,
            status: "submitted",
          })
          .returning();
        record = inserted;
      } else {
        record = { id: `com_${Date.now()}`, city, category, title: cTitle, problemDescription: cProblem, communityImpact: cImpact, proposedSolution: cSolution, requiredResources: cResources, businessOpportunities, status: "submitted", createdAt: new Date() };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memoryCommunityStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email: req.user.email,
          name: req.user.name,
          requestedRole: "COMMUNITY_REP",
          city,
          applicationData: { category, title: cTitle, proposedSolution: cSolution },
          ipAddress: req.ip,
        });
      }
      return sendSuccess(res, enriched, "Community initiative submitted for HBS local summit discussion.", 201);
    } catch (err) {
      next(err);
    }
  }

  static async applyYouth(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        fullName,
        leadName,
        email,
        leadEmail,
        phone,
        leadPhone,
        city = "Cap-Haïtien",
        age,
        leadAge,
        track = "PITCH_COMPETITION",
        projectTitle,
        description,
        projectSummary,
      } = req.body;

      const yName = fullName || leadName;
      const yEmail = (email || leadEmail || "").toLowerCase().trim();
      const yPhone = phone || leadPhone || "+509 3000 0000";
      const yAge = Number(age || leadAge || 21);
      const yTitle = projectTitle || "Youth Innovation Project";
      const yDesc = description || projectSummary || "Youth community entrepreneurship initiative";

      if (!yName || !yEmail) {
        throw AppError.badRequest("All youth program application fields are required.");
      }

      const isConnected = await checkDatabaseConnection();
      let record: any;
      if (isConnected) {
        const [inserted] = await db
          .insert(youthApplications)
          .values({
            userId: req.user?.id || null,
            fullName: yName,
            email: yEmail,
            phone: yPhone,
            city,
            age: yAge,
            track,
            projectTitle: yTitle,
            description: yDesc,
            status: "submitted",
          })
          .returning();
        record = inserted;
      } else {
        record = { id: `yth_${Date.now()}`, fullName: yName, email: yEmail, phone: yPhone, city, age: yAge, track, projectTitle: yTitle, description: yDesc, status: "submitted", createdAt: new Date() };
      }

      const enriched = {
        ...record,
        status: "SUBMITTED",
      };

      memoryYouthStore.set(record.id, enriched);
      if (isConnected && req.user?.id) {
        await RolesService.syncDomainSubmissionIfAuthenticated({
          userId: req.user.id,
          email: yEmail,
          name: yName,
          requestedRole: "YOUTH",
          city,
          applicationData: { age: yAge, track, projectTitle: yTitle, description: yDesc },
          ipAddress: req.ip,
        });
      }
      return sendSuccess(res, enriched, "HBS Youth application submitted successfully.", 201);
    } catch (err) {
      next(err);
    }
  }
}
