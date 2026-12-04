import { Request, Response, NextFunction } from "express";
import { db, checkDatabaseConnection } from "../../config/database.js";
import {
  roleApplications,
  roleProfiles,
  users,
} from "../../database/schema/index.js";
import { eq, and, desc } from "drizzle-orm";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { ROLE_CATALOG, APPLICABLE_ROLES } from "../../config/roles.js";
import { RolesService } from "../../services/roles.service.js";
import { AuthController } from "../auth/auth.controller.js";
import { getSessionCookieOptions } from "../../config/env.js";

export class RolesController {
  /**
   * Public catalog of applicable community/business roles (Admin strictly excluded).
   */
  static async getCatalog(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = APPLICABLE_ROLES.map((code) => ROLE_CATALOG[code]).filter(Boolean);
      return sendSuccess(res, items);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get authenticated user's assigned roles, pending/historical applications, and role profiles.
   */
  static async getMyRolesAndApplications(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw AppError.unauthorized("Authentication required.");
      const isConnected = await checkDatabaseConnection();

      let applications: any[] = [];
      let profiles: any[] = [];

      if (isConnected) {
        const [appsRows, profRows] = await Promise.all([
          db
            .select()
            .from(roleApplications)
            .where(eq(roleApplications.userId, req.user.id))
            .orderBy(desc(roleApplications.createdAt)),
          db
            .select()
            .from(roleProfiles)
            .where(eq(roleProfiles.userId, req.user.id)),
        ]);
        applications = appsRows;
        profiles = profRows;
      }

      return sendSuccess(res, {
        activeRole: req.user.role,
        roles: req.user.roles,
        status: req.user.status || "active",
        applications,
        profiles,
        catalog: APPLICABLE_ROLES.map((code) => ROLE_CATALOG[code]).filter(Boolean),
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Submit a multi-role application for any supported role (Exhibitor, Speaker, Founder, Investor, etc.).
   */
  static async applyForRole(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw AppError.unauthorized("Authentication required.");
      const { requestedRole, organization, city, applicationData } = req.body;

      if (!requestedRole) {
        throw AppError.badRequest("requestedRole is required.");
      }

      const isConnected = await checkDatabaseConnection();
      if (!isConnected) {
        throw AppError.badRequest("Database connection required to submit role applications.");
      }

      const created = await RolesService.applyForRole({
        user: req.user,
        requestedRole,
        organization,
        city,
        applicationData: applicationData || {},
        ipAddress: req.ip,
      });

      return sendSuccess(res, created, "Role application submitted successfully.", 201);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Withdraw a pending or under_review application owned by the caller.
   */
  static async withdrawApplication(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw AppError.unauthorized("Authentication required.");
      const id = String(req.params.id);

      const existing = await db
        .select()
        .from(roleApplications)
        .where(eq(roleApplications.id, id))
        .limit(1);

      if (existing.length === 0) {
        throw AppError.notFound("Application not found.");
      }
      if (existing[0].userId !== req.user.id) {
        throw AppError.forbidden("You may only withdraw your own applications.");
      }
      if (!["pending", "under_review", "draft"].includes(existing[0].status)) {
        throw AppError.badRequest(`Cannot withdraw an application in '${existing[0].status}' status.`);
      }

      const [updated] = await db
        .update(roleApplications)
        .set({ status: "withdrawn", updatedAt: new Date() })
        .where(eq(roleApplications.id, id))
        .returning();

      await RolesService.recordAudit({
        actorUserId: req.user.id,
        targetUserId: req.user.id,
        roleName: existing[0].requestedRole,
        action: "ROLE_APPLICATION_WITHDRAWN",
        applicationId: id,
        ipAddress: req.ip,
      });

      return sendSuccess(res, updated, "Role application withdrawn.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update role-specific profile details for a role the user currently holds.
   */
  static async updateMyRoleProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw AppError.unauthorized("Authentication required.");
      const roleName = String(req.params.roleName || "").toUpperCase();

      if (!req.user.roles.includes(roleName)) {
        throw AppError.forbidden(`You do not hold the approved '${roleName}' role.`);
      }

      const { profileData = {}, isPublic } = req.body;

      const [saved] = await db
        .insert(roleProfiles)
        .values({
          userId: req.user.id,
          roleName,
          profileData,
          isPublic: isPublic !== undefined ? Boolean(isPublic) : false,
          verificationStatus: "active",
        })
        .onConflictDoUpdate({
          target: [roleProfiles.userId, roleProfiles.roleName],
          set: {
            profileData,
            isPublic: isPublic !== undefined ? Boolean(isPublic) : undefined,
            updatedAt: new Date(),
          },
        })
        .returning();

      return sendSuccess(res, saved, `${ROLE_CATALOG[roleName]?.label || roleName} profile saved.`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Switch active workspace role (strictly restricted to roles already assigned to caller).
   */
  static async switchActiveRole(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw AppError.unauthorized("Authentication required.");
      const targetRole = String(req.body?.role || "").trim().toUpperCase();

      if (!targetRole || !req.user.roles.includes(targetRole)) {
        throw AppError.forbidden(`You do not have permission to switch into '${targetRole || "unknown"}'.`);
      }

      const isConnected = await checkDatabaseConnection();
      if (isConnected) {
        await db
          .update(users)
          .set({ role: targetRole, updatedAt: new Date() })
          .where(eq(users.id, req.user.id));
        await RolesService.invalidateUserAuthCache(req.user.id);
      }

      const updatedUser = {
        ...req.user,
        role: targetRole,
      };
      const token = AuthController.generateToken(updatedUser);

      res.cookie("hbs_token", token, getSessionCookieOptions());

      return sendSuccess(res, { token, user: updatedUser }, `Switched active workspace to ${ROLE_CATALOG[targetRole]?.label || targetRole}.`);
    } catch (err) {
      next(err);
    }
  }
}
