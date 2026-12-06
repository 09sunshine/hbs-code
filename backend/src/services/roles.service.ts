import { db, checkDatabaseConnection } from "../config/database.js";
import { redisClient } from "../config/redis.js";
import {
  users,
  roles,
  userRoles,
  roleApplications,
  roleProfiles,
  roleAuditLogs,
  notifications,
  auditLogs,
} from "../database/schema/index.js";
import { eq, and, desc, inArray, sql } from "drizzle-orm";
import { AppError } from "../errors/app-error.js";
import {
  SINGLE_ADMIN_EMAIL,
  ROLE_CATALOG,
  ALL_SYSTEM_ROLES,
  isSingleAdminEmail,
  isValidApplicableRole,
} from "../config/roles.js";
import { logger } from "../config/logger.js";

export interface ResolvedUserAuth {
  id: string;
  email: string;
  name: string;
  role: string;
  roles: string[];
  status?: string;
  phone?: string | null;
  image?: string | null;
  preferredLanguage?: string;
}

export class RolesService {
  static userAuthCacheKey(userId: string) {
    return `auth:user:${userId}`;
  }

  static async invalidateUserAuthCache(userId: string) {
    try {
      await redisClient.del(RolesService.userAuthCacheKey(userId));
    } catch {}
  }

  static sanitizeAssignedRoles(email: string, primaryRole: string, dbRoles: string[]): string[] {
    const isSingleAdmin = isSingleAdminEmail(email);
    const merged = new Set<string>();

    const normalize = (r?: string | null) => String(r || "").trim().toUpperCase();

    const p = normalize(primaryRole);
    if (p) {
      if ((p === "ADMIN" || p === "SUPER_ADMIN") && !isSingleAdmin) {
        merged.add("VISITOR");
      } else {
        merged.add(p === "SUPER_ADMIN" ? "ADMIN" : p);
      }
    }

    for (const r of dbRoles) {
      const upper = normalize(r);
      if (!upper) continue;
      if ((upper === "ADMIN" || upper === "SUPER_ADMIN") && !isSingleAdmin) {
        continue;
      }
      merged.add(upper === "SUPER_ADMIN" ? "ADMIN" : upper);
    }

    if (merged.size === 0) {
      merged.add(isSingleAdmin ? "ADMIN" : "VISITOR");
    }

    // Single admin always keeps ADMIN
    if (isSingleAdmin) {
      merged.add("ADMIN");
    }

    return Array.from(merged);
  }

  static async resolveUserAuthFromDb(userId: string): Promise<ResolvedUserAuth | null> {
    const cacheKey = RolesService.userAuthCacheKey(userId);
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as ResolvedUserAuth;
      } catch {}
    }

    const [userRows, assignedRows] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          status: users.status,
          phone: users.phone,
          image: users.image,
          preferredLanguage: users.preferredLanguage,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1),
      db
        .select({ roleName: roles.name })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(userRoles.userId, userId)),
    ]);

    if (userRows.length === 0) return null;

    const u = userRows[0];
    const resolvedRoles = RolesService.sanitizeAssignedRoles(
      u.email,
      u.role,
      assignedRows.map((r) => r.roleName),
    );

    const activeRole =
      u.role && resolvedRoles.includes(u.role.toUpperCase())
        ? u.role.toUpperCase()
        : resolvedRoles[0];

    const resolved: ResolvedUserAuth = {
      id: u.id,
      email: u.email,
      name: u.name,
      role: activeRole,
      roles: resolvedRoles,
      status: (u.status || "active").toLowerCase(),
      phone: u.phone,
      image: u.image,
      preferredLanguage: u.preferredLanguage || "en",
    };

    await redisClient.set(cacheKey, JSON.stringify(resolved), "EX", 45);
    return resolved;
  }

  static async ensureUserRoleRecord(userId: string, roleName: string, assignedBy?: string) {
    const upper = roleName.toUpperCase();
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;

    const targetRows = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
    if (targetRows.length === 0) return;

    let safeAssignedBy: string | null = null;
    if (assignedBy) {
      const assignerRows = await db.select({ id: users.id }).from(users).where(eq(users.id, assignedBy)).limit(1);
      if (assignerRows.length > 0) safeAssignedBy = assignedBy;
    }

    const roleRows = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, upper))
      .limit(1);

    let roleId = roleRows[0]?.id;
    if (!roleId && (ALL_SYSTEM_ROLES as readonly string[]).includes(upper)) {
      const meta = ROLE_CATALOG[upper];
      const [insertedRole] = await db
        .insert(roles)
        .values({ name: upper, description: meta?.seedDescription || upper })
        .onConflictDoNothing()
        .returning({ id: roles.id });
      roleId = insertedRole?.id;
      if (!roleId) {
        const retry = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, upper)).limit(1);
        roleId = retry[0]?.id;
      }
    }

    if (roleId) {
      await db
        .insert(userRoles)
        .values({
          userId,
          roleId,
          assignedBy: safeAssignedBy,
        })
        .onConflictDoNothing();
    }
  }

  static async recordAudit(params: {
    actorUserId?: string | null;
    targetUserId: string;
    roleName: string;
    action: string;
    applicationId?: string | null;
    details?: Record<string, any>;
    ipAddress?: string | null;
  }) {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;

    try {
      await Promise.all([
        db.insert(roleAuditLogs).values({
          actorUserId: params.actorUserId || null,
          targetUserId: params.targetUserId,
          roleName: params.roleName.toUpperCase(),
          action: params.action,
          applicationId: params.applicationId || null,
          details: params.details || {},
          ipAddress: params.ipAddress || null,
        }),
        db.insert(auditLogs).values({
          userId: params.actorUserId || params.targetUserId,
          action: params.action,
          entity: "role",
          entityId: params.applicationId || params.targetUserId,
          details: JSON.stringify({ roleName: params.roleName, targetUserId: params.targetUserId, ...(params.details || {}) }),
          ipAddress: params.ipAddress || null,
        }),
      ]);
    } catch (err: any) {
      logger.warn({ err: err?.message }, "Failed to persist role audit log");
    }
  }

  static async notifyUser(userId: string, title: string, message: string, type = "info", link = "/dashboard/visitor") {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;
    try {
      await db.insert(notifications).values({
        userId,
        title,
        message,
        type,
        link,
      });
    } catch {}
  }

  static async applyForRole(params: {
    user: ResolvedUserAuth;
    requestedRole: string;
    organization?: string;
    city?: string;
    applicationData?: Record<string, any>;
    ipAddress?: string;
  }) {
    const upperRole = String(params.requestedRole || "").trim().toUpperCase();

    if (upperRole === "ADMIN" || upperRole === "SUPER_ADMIN") {
      await RolesService.recordAudit({
        actorUserId: params.user.id,
        targetUserId: params.user.id,
        roleName: upperRole,
        action: "PRIVILEGE_ESCALATION_BLOCKED",
        details: { reason: "Attempted application for ADMIN role" },
        ipAddress: params.ipAddress,
      });
      throw AppError.forbidden("Administrator accounts cannot be requested or created through role applications.");
    }

    if (!isValidApplicableRole(upperRole)) {
      throw AppError.badRequest(`Unsupported role application: '${params.requestedRole}'.`);
    }

    if (params.user.status === "suspended" || params.user.status === "disabled") {
      throw AppError.forbidden("Suspended or disabled accounts cannot submit role applications.");
    }

    if (params.user.roles.includes(upperRole)) {
      throw AppError.conflict(`You already hold the approved ${ROLE_CATALOG[upperRole]?.label || upperRole} role.`);
    }

    const existingActive = await db
      .select({ id: roleApplications.id, status: roleApplications.status })
      .from(roleApplications)
      .where(
        and(
          eq(roleApplications.userId, params.user.id),
          eq(roleApplications.requestedRole, upperRole),
          inArray(roleApplications.status, ["pending", "under_review"]),
        ),
      )
      .limit(1);

    if (existingActive.length > 0) {
      throw AppError.conflict(
        `You already have an active (${existingActive[0].status}) application for ${ROLE_CATALOG[upperRole]?.label || upperRole}.`,
      );
    }

    const [created] = await db
      .insert(roleApplications)
      .values({
        userId: params.user.id,
        requestedRole: upperRole,
        status: "pending",
        applicantName: params.user.name,
        applicantEmail: params.user.email,
        organization: params.organization?.trim() || null,
        city: params.city?.trim() || null,
        applicationData: params.applicationData || {},
      })
      .returning();

    await Promise.all([
      RolesService.recordAudit({
        actorUserId: params.user.id,
        targetUserId: params.user.id,
        roleName: upperRole,
        action: "ROLE_APPLICATION_SUBMITTED",
        applicationId: created.id,
        details: { organization: created.organization, city: created.city },
        ipAddress: params.ipAddress,
      }),
      RolesService.notifyUser(
        params.user.id,
        `${ROLE_CATALOG[upperRole]?.label || upperRole} Application Submitted`,
        `Your request for ${ROLE_CATALOG[upperRole]?.label || upperRole} access has been received and is pending administrator review.`,
        "info",
        "/dashboard/visitor",
      ),
    ]);

    return created;
  }

  /**
   * Synchronize a public module form submission (Speaker, Partner, Sponsor, Volunteer, Pitch, Youth, Community)
   * with the unified role_applications table when submitted by an authenticated user.
   */
  static async syncDomainSubmissionIfAuthenticated(params: {
    userId?: string | null;
    email?: string | null;
    name?: string | null;
    requestedRole: string;
    organization?: string | null;
    city?: string | null;
    applicationData: Record<string, any>;
    ipAddress?: string | null;
  }) {
    if (!params.userId) return null;
    try {
      const upperRole = params.requestedRole.toUpperCase();
      if (!isValidApplicableRole(upperRole)) return null;

      const userExists = await db.select({ id: users.id }).from(users).where(eq(users.id, params.userId)).limit(1);
      if (userExists.length === 0) return null;

      const existing = await db
        .select({ id: roleApplications.id })
        .from(roleApplications)
        .where(
          and(
            eq(roleApplications.userId, params.userId),
            eq(roleApplications.requestedRole, upperRole),
            inArray(roleApplications.status, ["pending", "under_review"]),
          ),
        )
        .limit(1);

      if (existing.length > 0) return existing[0];

      const [inserted] = await db
        .insert(roleApplications)
        .values({
          userId: params.userId,
          requestedRole: upperRole,
          status: "pending",
          applicantName: params.name || "HBS Member",
          applicantEmail: (params.email || "").toLowerCase(),
          organization: params.organization || null,
          city: params.city || null,
          applicationData: params.applicationData,
        })
        .returning();

      await RolesService.recordAudit({
        actorUserId: params.userId,
        targetUserId: params.userId,
        roleName: upperRole,
        action: "ROLE_APPLICATION_SUBMITTED",
        applicationId: inserted.id,
        details: { syncedFromDomainForm: true },
        ipAddress: params.ipAddress,
      });

      return inserted;
    } catch (err: any) {
      logger.warn({ err: err?.message }, "Domain submission sync to role_applications skipped");
      return null;
    }
  }

  static async reviewApplication(params: {
    applicationId: string;
    decision: "approved" | "rejected" | "under_review";
    reviewNotes?: string;
    adminUser: ResolvedUserAuth;
    ipAddress?: string;
  }) {
    if (!isSingleAdminEmail(params.adminUser.email)) {
      throw AppError.forbidden("Only the designated HBS Platform Administrator can approve or reject role applications.");
    }

    const apps = await db
      .select()
      .from(roleApplications)
      .where(eq(roleApplications.id, params.applicationId))
      .limit(1);

    if (apps.length === 0) {
      throw AppError.notFound("Role application not found.");
    }

    const app = apps[0];
    const upperRole = app.requestedRole.toUpperCase();

    if (upperRole === "ADMIN" || upperRole === "SUPER_ADMIN") {
      throw AppError.forbidden("ADMIN role cannot be granted via role applications.");
    }

    const [updated] = await db
      .update(roleApplications)
      .set({
        status: params.decision,
        reviewerId: params.adminUser.id,
        reviewNotes: params.reviewNotes || null,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(roleApplications.id, params.applicationId))
      .returning();

    if (params.decision === "approved") {
      await RolesService.ensureUserRoleRecord(app.userId, upperRole, params.adminUser.id);
      await db
        .insert(roleProfiles)
        .values({
          userId: app.userId,
          roleName: upperRole,
          profileData: {
            organization: app.organization,
            city: app.city,
            ...(app.applicationData || {}),
          },
          isPublic: ["SPEAKER", "EXHIBITOR", "PARTNER", "SPONSOR", "INVESTOR"].includes(upperRole),
          verificationStatus: "active",
        })
        .onConflictDoUpdate({
          target: [roleProfiles.userId, roleProfiles.roleName],
          set: {
            verificationStatus: "active",
            updatedAt: new Date(),
          },
        });
    }

    await Promise.all([
      RolesService.invalidateUserAuthCache(app.userId),
      RolesService.recordAudit({
        actorUserId: params.adminUser.id,
        targetUserId: app.userId,
        roleName: upperRole,
        action:
          params.decision === "approved"
            ? "ROLE_APPROVED"
            : params.decision === "rejected"
              ? "ROLE_REJECTED"
              : "ROLE_UNDER_REVIEW",
        applicationId: app.id,
        details: { reviewNotes: params.reviewNotes || null },
        ipAddress: params.ipAddress,
      }),
      RolesService.notifyUser(
        app.userId,
        params.decision === "approved"
          ? `${ROLE_CATALOG[upperRole]?.label || upperRole} Role Approved`
          : params.decision === "rejected"
            ? `${ROLE_CATALOG[upperRole]?.label || upperRole} Application Update`
            : `${ROLE_CATALOG[upperRole]?.label || upperRole} Under Review`,
        params.decision === "approved"
          ? `Your application for ${ROLE_CATALOG[upperRole]?.label || upperRole} has been approved. You can now switch to this workspace from your dashboard.`
          : params.decision === "rejected"
            ? `Your ${ROLE_CATALOG[upperRole]?.label || upperRole} application was not approved at this time.${params.reviewNotes ? ` Note: ${params.reviewNotes}` : ""}`
            : `Your ${ROLE_CATALOG[upperRole]?.label || upperRole} application is now under review.`,
        params.decision === "approved" ? "info" : "alert",
        "/dashboard/visitor",
      ),
    ]);

    return updated;
  }

  static async grantDirectRole(params: {
    targetUserId: string;
    roleName: string;
    adminUser: ResolvedUserAuth;
    reason?: string;
    ipAddress?: string;
  }) {
    if (!isSingleAdminEmail(params.adminUser.email)) {
      throw AppError.forbidden("Only the designated HBS Platform Administrator can grant roles.");
    }

    const upperRole = params.roleName.toUpperCase();
    if (upperRole === "ADMIN" || upperRole === "SUPER_ADMIN") {
      throw AppError.forbidden(`Only ${SINGLE_ADMIN_EMAIL} may hold the ADMIN role.`);
    }
    if (!isValidApplicableRole(upperRole) && upperRole !== "VISITOR") {
      throw AppError.badRequest(`Invalid role '${params.roleName}'.`);
    }

    await RolesService.ensureUserRoleRecord(params.targetUserId, upperRole, params.adminUser.id);
    await db
      .insert(roleProfiles)
      .values({
        userId: params.targetUserId,
        roleName: upperRole,
        profileData: {},
        verificationStatus: "active",
      })
      .onConflictDoNothing();

    await Promise.all([
      RolesService.invalidateUserAuthCache(params.targetUserId),
      RolesService.recordAudit({
        actorUserId: params.adminUser.id,
        targetUserId: params.targetUserId,
        roleName: upperRole,
        action: "ROLE_GRANTED",
        details: { reason: params.reason || "Granted directly by Admin" },
        ipAddress: params.ipAddress,
      }),
    ]);
  }

  static async revokeUserRole(params: {
    targetUserId: string;
    roleName: string;
    adminUser: ResolvedUserAuth;
    reason?: string;
    ipAddress?: string;
  }) {
    if (!isSingleAdminEmail(params.adminUser.email)) {
      throw AppError.forbidden("Only the designated HBS Platform Administrator can revoke roles.");
    }

    const upperRole = params.roleName.toUpperCase();
    if (upperRole === "ADMIN" || upperRole === "VISITOR") {
      throw AppError.forbidden(`The ${upperRole} baseline role cannot be revoked.`);
    }

    const roleRows = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, upperRole)).limit(1);
    if (roleRows.length > 0) {
      await db
        .delete(userRoles)
        .where(and(eq(userRoles.userId, params.targetUserId), eq(userRoles.roleId, roleRows[0].id)));
    }

    const targetUsers = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, params.targetUserId))
      .limit(1);

    if (targetUsers[0]?.role?.toUpperCase() === upperRole) {
      await db.update(users).set({ role: "VISITOR", updatedAt: new Date() }).where(eq(users.id, params.targetUserId));
    }

    await Promise.all([
      db
        .update(roleProfiles)
        .set({ verificationStatus: "revoked", isPublic: false, updatedAt: new Date() })
        .where(and(eq(roleProfiles.userId, params.targetUserId), eq(roleProfiles.roleName, upperRole))),
      db
        .update(roleApplications)
        .set({
          status: "rejected",
          reviewNotes: params.reason || "Revoked by Administrator",
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(roleApplications.userId, params.targetUserId),
            eq(roleApplications.requestedRole, upperRole),
            eq(roleApplications.status, "approved"),
          ),
        ),
    ]);

    await Promise.all([
      RolesService.invalidateUserAuthCache(params.targetUserId),
      RolesService.recordAudit({
        actorUserId: params.adminUser.id,
        targetUserId: params.targetUserId,
        roleName: upperRole,
        action: "ROLE_REVOKED",
        details: { reason: params.reason || "Revoked by Administrator" },
        ipAddress: params.ipAddress,
      }),
      RolesService.notifyUser(
        params.targetUserId,
        `${ROLE_CATALOG[upperRole]?.label || upperRole} Role Revoked`,
        `Your ${ROLE_CATALOG[upperRole]?.label || upperRole} role access was updated by an administrator.${params.reason ? ` Reason: ${params.reason}` : ""}`,
        "alert",
      ),
    ]);
  }

  /**
   * Resolve a user ID from either explicit userId or matching email in public.users.
   */
  static async findUserIdByUserOrEmail(userId?: string | null, email?: string | null): Promise<string | null> {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return userId || null;

    if (userId) {
      const rows = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
      if (rows.length > 0) return rows[0].id;
    }

    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanEmail) {
      const rows = await db
        .select({ id: users.id })
        .from(users)
        .where(sql`LOWER(${users.email}) = ${cleanEmail}`)
        .limit(1);
      if (rows.length > 0) return rows[0].id;
    }

    return null;
  }

  /**
   * Automatically synchronizes domain application/profile mutations (Exhibitor, Speaker, Partner, Sponsor, Volunteer, Project)
   * back into the linked user's roles, role_applications, role_profiles, active role, auth cache, and notifications.
   */
  static async syncDomainLifecycleToUserAccount(params: {
    userId?: string | null;
    email?: string | null;
    name?: string | null;
    roleName: string;
    lifecycle: "approve" | "reject" | "delete" | "update";
    organization?: string | null;
    city?: string | null;
    profileData?: Record<string, any>;
    actorUserId?: string | null;
    reviewNotes?: string | null;
    ipAddress?: string | null;
  }) {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return null;

    const targetUserId = await RolesService.findUserIdByUserOrEmail(params.userId, params.email);
    if (!targetUserId) return null;

    const upperRole = params.roleName.toUpperCase();
    if (upperRole === "ADMIN" || upperRole === "SUPER_ADMIN") return targetUserId;

    const roleMeta = ROLE_CATALOG[upperRole];
    const roleLabel = roleMeta?.label || upperRole;

    if (params.lifecycle === "approve") {
      await RolesService.ensureUserRoleRecord(targetUserId, upperRole, params.actorUserId || undefined);
      await db
        .insert(roleProfiles)
        .values({
          userId: targetUserId,
          roleName: upperRole,
          profileData: {
            organization: params.organization || undefined,
            city: params.city || undefined,
            ...(params.profileData || {}),
          },
          isPublic: ["SPEAKER", "EXHIBITOR", "PARTNER", "SPONSOR", "INVESTOR"].includes(upperRole),
          verificationStatus: "active",
        })
        .onConflictDoUpdate({
          target: [roleProfiles.userId, roleProfiles.roleName],
          set: {
            profileData: {
              organization: params.organization || undefined,
              city: params.city || undefined,
              ...(params.profileData || {}),
            },
            verificationStatus: "active",
            updatedAt: new Date(),
          },
        });

      const existingApps = await db
        .select({ id: roleApplications.id })
        .from(roleApplications)
        .where(and(eq(roleApplications.userId, targetUserId), eq(roleApplications.requestedRole, upperRole)))
        .limit(1);

      if (existingApps.length > 0) {
        await db
          .update(roleApplications)
          .set({
            status: "approved",
            organization: params.organization ?? undefined,
            city: params.city ?? undefined,
            reviewerId: params.actorUserId || null,
            reviewNotes: params.reviewNotes ?? undefined,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(roleApplications.id, existingApps[0].id));
      } else {
        const [uRow] = await db
          .select({ name: users.name, email: users.email })
          .from(users)
          .where(eq(users.id, targetUserId))
          .limit(1);
        await db.insert(roleApplications).values({
          userId: targetUserId,
          requestedRole: upperRole,
          status: "approved",
          applicantName: params.name || uRow?.name || "HBS Member",
          applicantEmail: (params.email || uRow?.email || "").toLowerCase(),
          organization: params.organization || null,
          city: params.city || null,
          applicationData: params.profileData || {},
          reviewerId: params.actorUserId || null,
          reviewNotes: params.reviewNotes || null,
          reviewedAt: new Date(),
        });
      }
    } else if (params.lifecycle === "reject" || params.lifecycle === "delete") {
      if (upperRole !== "VISITOR") {
        const roleRows = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, upperRole)).limit(1);
        if (roleRows.length > 0) {
          await db
            .delete(userRoles)
            .where(and(eq(userRoles.userId, targetUserId), eq(userRoles.roleId, roleRows[0].id)));
        }

        const uRows = await db.select({ role: users.role }).from(users).where(eq(users.id, targetUserId)).limit(1);
        if (uRows[0]?.role?.toUpperCase() === upperRole) {
          await db.update(users).set({ role: "VISITOR", updatedAt: new Date() }).where(eq(users.id, targetUserId));
        }
      }

      if (params.lifecycle === "delete") {
        await Promise.all([
          db.delete(roleProfiles).where(and(eq(roleProfiles.userId, targetUserId), eq(roleProfiles.roleName, upperRole))),
          db
            .delete(roleApplications)
            .where(and(eq(roleApplications.userId, targetUserId), eq(roleApplications.requestedRole, upperRole))),
        ]);
      } else {
        await Promise.all([
          db
            .update(roleProfiles)
            .set({ verificationStatus: "rejected", isPublic: false, updatedAt: new Date() })
            .where(and(eq(roleProfiles.userId, targetUserId), eq(roleProfiles.roleName, upperRole))),
          db
            .update(roleApplications)
            .set({
              status: "rejected",
              reviewerId: params.actorUserId || null,
              reviewNotes: params.reviewNotes ?? undefined,
              reviewedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(and(eq(roleApplications.userId, targetUserId), eq(roleApplications.requestedRole, upperRole))),
        ]);
      }
    } else if (params.lifecycle === "update") {
      await Promise.all([
        db
          .update(roleApplications)
          .set({
            organization: params.organization ?? undefined,
            city: params.city ?? undefined,
            applicationData: params.profileData ?? undefined,
            updatedAt: new Date(),
          })
          .where(and(eq(roleApplications.userId, targetUserId), eq(roleApplications.requestedRole, upperRole))),
        db
          .update(roleProfiles)
          .set({
            profileData: {
              organization: params.organization || undefined,
              city: params.city || undefined,
              ...(params.profileData || {}),
            },
            updatedAt: new Date(),
          })
          .where(and(eq(roleProfiles.userId, targetUserId), eq(roleProfiles.roleName, upperRole))),
      ]);
    }

    await Promise.all([
      RolesService.invalidateUserAuthCache(targetUserId),
      RolesService.recordAudit({
        actorUserId: params.actorUserId || null,
        targetUserId,
        roleName: upperRole,
        action: `DOMAIN_${params.lifecycle.toUpperCase()}_SYNC`,
        details: { organization: params.organization || null, city: params.city || null },
        ipAddress: params.ipAddress || null,
      }),
      RolesService.notifyUser(
        targetUserId,
        `${roleLabel} Account Synced`,
        params.lifecycle === "approve"
          ? `Your ${roleLabel} status is approved and active on your HBS account.`
          : params.lifecycle === "reject"
            ? `Your ${roleLabel} status was updated to not approved by an administrator.`
            : params.lifecycle === "delete"
              ? `Your ${roleLabel} record was removed by an administrator.`
              : `Your ${roleLabel} details were updated by an administrator.`,
        params.lifecycle === "approve" || params.lifecycle === "update" ? "info" : "alert",
        "/dashboard/visitor",
      ),
    ]);

    return targetUserId;
  }
}
