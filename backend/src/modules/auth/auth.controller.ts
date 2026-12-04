import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { db, checkDatabaseConnection } from "../../config/database.js";
import { users, accounts, organizations, exhibitorProfiles, userRoles, roles } from "../../database/schema/index.js";
import { eq, and } from "drizzle-orm";
import { env, getSessionCookieOptions, getClearSessionCookieOptions } from "../../config/env.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";
import { logger } from "../../config/logger.js";
import { RolesService } from "../../services/roles.service.js";
import { isSingleAdminEmail } from "../../config/roles.js";
import { redisClient } from "../../config/redis.js";
import { isOriginAllowed, normalizeOriginEntry, resolvePrimaryFrontendUrl } from "../../middleware/security.middleware.js";

// Fast memory store for when database is in local fallback mode
export const memoryUserStore = new Map<string, {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  roles?: string[];
  status?: string;
  phone?: string;
  companyName?: string;
  createdAt: Date;
}>();

// Initialize development/test memory store ONLY outside production when SEED_ADMIN_PASSWORD is set
(async () => {
  if (env.NODE_ENV === "production") return;
  const seedPwd = process.env.SEED_ADMIN_PASSWORD;
  if (!seedPwd) return;

  const adminHash = await bcrypt.hash(seedPwd, 10);

  memoryUserStore.set("duguepiterson@gmail.com", {
    id: "usr_admin_piterson",
    name: "Piterson Dugue",
    email: "duguepiterson@gmail.com",
    passwordHash: adminHash,
    role: "ADMIN",
    roles: ["ADMIN"],
    status: "active",
    phone: "+509 3400 0000",
    createdAt: new Date(),
  });
})();

export class AuthController {
  /**
   * Helper to sign JWT token
   */
  static generateToken(user: { id: string; email: string; role: string; roles?: string[]; name: string }): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        roles: user.roles || [user.role],
        name: user.name,
      },
      env.JWT_SECRET,
      { expiresIn: "7d" },
    );
  }

  /**
   * Real user registration for Visitors and Exhibitors (Admin signup strictly blocked)
   */
  static async signUp(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password, role = "VISITOR", phone, companyName } = req.body;

      if (!email || !password || !name) {
        throw AppError.badRequest("Name, email and password are required.");
      }

      if (password.length < 8) {
        throw AppError.badRequest("Password must be at least 8 characters long.");
      }

      const normalizedEmail = email.trim().toLowerCase();
      const requestedUpper = String(role || "VISITOR").trim().toUpperCase();

      if (requestedUpper === "ADMIN" || requestedUpper === "SUPER_ADMIN") {
        throw AppError.forbidden("Administrator accounts cannot be created via public registration.");
      }

      const normalizedRole = requestedUpper === "EXHIBITOR" ? "EXHIBITOR" : "VISITOR";
      const assignedRoles = normalizedRole === "EXHIBITOR" ? ["EXHIBITOR", "VISITOR"] : ["VISITOR"];

      const isDbConnected = await checkDatabaseConnection();

      if (isDbConnected) {
        // Check existing user in database
        const existing = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, normalizedEmail))
          .limit(1);

        if (existing.length > 0) {
          throw AppError.conflict("An account with this email address already exists. Please sign in.");
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const userId = `usr_${crypto.randomUUID()}`;

        // 1. Insert user
        await db.insert(users).values({
          id: userId,
          name: name.trim(),
          email: normalizedEmail,
          role: normalizedRole,
          status: "active",
          phone: phone ? phone.trim() : null,
          preferredLanguage: "en",
        });

        // 2. Insert credential account & user_roles baseline
        await Promise.all([
          db.insert(accounts).values({
            id: `acc_${crypto.randomUUID()}`,
            accountId: normalizedEmail,
            providerId: "credential",
            userId: userId,
            password: passwordHash,
          }),
          ...assignedRoles.map((r) => RolesService.ensureUserRoleRecord(userId, r)),
        ]);

        // 3. If exhibitor, create organization & profile
        if (normalizedRole === "EXHIBITOR") {
          const orgName = companyName?.trim() || name.trim();
          const orgRows = await db
            .insert(organizations)
            .values({
              name: orgName,
              slug: `${orgName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`,
              email: normalizedEmail,
              phone: phone ? phone.trim() : null,
              city: "Port-au-Prince",
              ownerId: userId,
            })
            .returning({ id: organizations.id });

          if (orgRows.length > 0) {
            await db.insert(exhibitorProfiles).values({
              organizationId: orgRows[0].id,
              verificationStatus: "pending",
              pitch: `${orgName} - Exhibitor at Haitian Business Summit`,
              story: `Founded by ${name.trim()}, presenting products and services at HBS.`,
            });
          }
        }

        const token = AuthController.generateToken({
          id: userId,
          email: normalizedEmail,
          role: normalizedRole,
          roles: assignedRoles,
          name: name.trim(),
        });

        // Set session cookie (SameSite=None + Secure in production for cross-origin Vercel <-> Render)
        res.cookie("hbs_token", token, getSessionCookieOptions());

        logger.info({ userId, email: normalizedEmail, role: normalizedRole }, "New user registered in database.");

        return sendSuccess(
          res,
          {
            token,
            user: {
              id: userId,
              name: name.trim(),
              email: normalizedEmail,
              role: normalizedRole,
              roles: assignedRoles,
              status: "active",
              phone: phone || null,
            },
          },
          "Account created successfully.",
          201,
        );
      }

      if (env.NODE_ENV === "production") {
        throw new AppError("Database service is temporarily unavailable.", 503, "DB_UNAVAILABLE");
      }

      // Memory fallback mode when offline
      if (memoryUserStore.has(normalizedEmail)) {
        throw AppError.conflict("An account with this email address already exists.");
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const userId = `usr_${Date.now()}`;
      const newUser = {
        id: userId,
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: normalizedRole,
        roles: assignedRoles,
        status: "active",
        phone: phone || undefined,
        companyName: companyName || (normalizedRole === "EXHIBITOR" ? name.trim() : undefined),
        createdAt: new Date(),
      };

      memoryUserStore.set(normalizedEmail, newUser);

      const token = AuthController.generateToken({
        id: userId,
        email: normalizedEmail,
        role: normalizedRole,
        roles: assignedRoles,
        name: name.trim(),
      });

      res.cookie("hbs_token", token, getSessionCookieOptions());

      return sendSuccess(
        res,
        {
          token,
          user: {
            id: userId,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            roles: assignedRoles,
            status: "active",
            phone: newUser.phone || null,
          },
        },
        "Account created successfully.",
        201,
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Fast user sign-in (< 250ms) with combined SQL JOIN + multi-role lookup
   */
  static async signIn(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw AppError.badRequest("Email and password are required.");
      }

      const normalizedEmail = email.trim().toLowerCase();
      const isDbConnected = await checkDatabaseConnection();

      if (isDbConnected) {
        // Single combined query joining users + credential account
        const rows = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            status: users.status,
            phone: users.phone,
            password: accounts.password,
          })
          .from(users)
          .leftJoin(
            accounts,
            and(eq(accounts.userId, users.id), eq(accounts.providerId, "credential")),
          )
          .where(eq(users.email, normalizedEmail))
          .limit(1);

        if (rows.length === 0 || !rows[0].password) {
          // Fallback: check any account row for that user if providerId differs
          if (rows.length > 0 && !rows[0].password) {
            const anyAcc = await db
              .select({ password: accounts.password })
              .from(accounts)
              .where(eq(accounts.userId, rows[0].id))
              .limit(1);
            if (anyAcc.length > 0 && anyAcc[0].password) {
              rows[0].password = anyAcc[0].password;
            }
          }
        }

        if (rows.length === 0 || !rows[0].password) {
          throw AppError.unauthorized("Invalid email or password.");
        }

        const user = rows[0];
        const storedPasswordHash = user.password as string;
        if ((user.status || "active").toLowerCase() === "suspended" || (user.status || "active").toLowerCase() === "disabled") {
          throw AppError.forbidden("Your account is currently suspended. Please contact HBS support.");
        }

        // Start role query concurrently while bcrypt runs!
        const rolesPromise = db
          .select({ roleName: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, user.id));

        const isPasswordValid = await bcrypt.compare(password, storedPasswordHash);
        if (!isPasswordValid) {
          throw AppError.unauthorized("Invalid email or password.");
        }

        // Background rehash legacy cost-12 bcrypt hashes to cost-10 so future logins stay fast (< 150ms)
        if (storedPasswordHash.startsWith("$2b$12$") || storedPasswordHash.startsWith("$2a$12$")) {
          setImmediate(async () => {
            try {
              const fasterHash = await bcrypt.hash(password, 10);
              await db
                .update(accounts)
                .set({ password: fasterHash, updatedAt: new Date() })
                .where(eq(accounts.userId, user.id));
            } catch {}
          });
        }

        const dbRoleRows = await rolesPromise;
        const resolvedRoles = RolesService.sanitizeAssignedRoles(
          user.email,
          user.role,
          dbRoleRows.map((r) => r.roleName),
        );
        const activeRole = resolvedRoles.includes(user.role.toUpperCase())
          ? user.role.toUpperCase()
          : resolvedRoles[0];

        const userPayload = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: activeRole,
          roles: resolvedRoles,
          status: (user.status || "active").toLowerCase(),
          phone: user.phone || null,
        };

        await redisClient.set(RolesService.userAuthCacheKey(user.id), JSON.stringify(userPayload), "EX", 45);

        const token = AuthController.generateToken(userPayload);

        res.cookie("hbs_token", token, getSessionCookieOptions());

        logger.info({ userId: user.id, role: activeRole, roles: resolvedRoles }, "User signed in successfully.");

        return sendSuccess(res, { token, user: userPayload }, "Signed in successfully.");
      }

      if (env.NODE_ENV === "production") {
        throw new AppError("Database service is temporarily unavailable.", 503, "DB_UNAVAILABLE");
      }

      // Memory fallback verification
      const user = memoryUserStore.get(normalizedEmail);
      if (!user) {
        throw AppError.unauthorized("Invalid email or password.");
      }
      if (user.status === "suspended") {
        throw AppError.forbidden("Account suspended.");
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        throw AppError.unauthorized("Invalid email or password.");
      }

      const memRoles = RolesService.sanitizeAssignedRoles(
        user.email,
        user.role,
        user.roles || [user.role],
      );
      const token = AuthController.generateToken({
        id: user.id,
        email: user.email,
        role: memRoles[0],
        roles: memRoles,
        name: user.name,
      });

      res.cookie("hbs_token", token, getSessionCookieOptions());

      return sendSuccess(res, {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: memRoles[0],
          roles: memRoles,
          status: user.status || "active",
          phone: user.phone || null,
        },
      }, "Signed in successfully.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Sign-out and invalidate session
   */
  static async signOut(_req: Request, res: Response, next: NextFunction) {
    try {
      res.clearCookie("hbs_token", getClearSessionCookieOptions());
      return sendSuccess(res, { loggedOut: true }, "Signed out successfully.");
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current authenticated user details
   */
  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw AppError.unauthorized("Not authenticated.");
      }

      return sendSuccess(res, {
        user: req.user,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Redirect user to Google OAuth consent screen
   */
  static async googleRedirect(req: Request, res: Response, next: NextFunction) {
    try {
      if (!env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID === "demo-google-client-id") {
        throw AppError.badRequest("Google OAuth is not configured on the server.");
      }

      const role = (req.query.role as string) || "visitor";
      const rawCandidateOrigin =
        (req.query.origin as string) ||
        (req.headers.origin as string) ||
        (req.headers.referer as string);
      const parsedOrigin = normalizeOriginEntry(rawCandidateOrigin);
      const frontendOrigin =
        parsedOrigin && isOriginAllowed(parsedOrigin) ? parsedOrigin : resolvePrimaryFrontendUrl();

      const redirectUri = env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get("host")}/api/v1/auth/callback/google`;
      const stateObj = { role, returnUrl: (req.query.returnUrl as string) || "/", frontendOrigin };
      const state = Buffer.from(JSON.stringify(stateObj)).toString("base64");

      const params = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        access_type: "offline",
        prompt: "select_account",
        state,
      });

      res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Google OAuth login/provisioning helper:
   * - First-time Google OAuth login -> ALWAYS creates user with default VISITOR role ONLY.
   * - Existing user -> links Google account if missing, preserves all assigned roles, never resets to VISITOR.
   */
  static async resolveOrProvisionGoogleUser(profile: { email: string; name: string; picture?: string; sub?: string }) {
    const email = profile.email.toLowerCase().trim();
    const name = profile.name || email.split("@")[0];
    const picture = profile.picture;

    const isConnected = await checkDatabaseConnection();

    if (isConnected) {
      const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existing.length > 0) {
        const user = existing[0];
        if ((user.status || "active").toLowerCase() === "suspended" || (user.status || "active").toLowerCase() === "disabled") {
          throw AppError.forbidden("Your account is currently suspended. Please contact HBS support.");
        }

        // Link Google OAuth account row if user previously signed up via email/password
        const existingGoogleAcc = await db
          .select({ id: accounts.id })
          .from(accounts)
          .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "google")))
          .limit(1);

        if (existingGoogleAcc.length === 0) {
          await db.insert(accounts).values({
            id: `acc_google_${crypto.randomUUID()}`,
            accountId: profile.sub || email,
            providerId: "google",
            userId: user.id,
          });
        }

        if (picture && !user.image) {
          await db.update(users).set({ image: picture, emailVerified: true, updatedAt: new Date() }).where(eq(users.id, user.id));
        }

        await RolesService.invalidateUserAuthCache(user.id);
        const resolved = await RolesService.resolveUserAuthFromDb(user.id);
        return resolved!;
      }

      // First-time Google user: ALWAYS default VISITOR role ONLY (no privileged escalation, no second Admin)
      const defaultRole = isSingleAdminEmail(email) ? "ADMIN" : "VISITOR";
      const newUserId = `usr_${crypto.randomUUID()}`;

      await db.insert(users).values({
        id: newUserId,
        email,
        name,
        role: defaultRole,
        status: "active",
        image: picture || null,
        emailVerified: true,
        preferredLanguage: "en",
      });

      await Promise.all([
        db.insert(accounts).values({
          id: `acc_google_${crypto.randomUUID()}`,
          accountId: profile.sub || email,
          providerId: "google",
          userId: newUserId,
        }),
        RolesService.ensureUserRoleRecord(newUserId, defaultRole),
      ]);

      return {
        id: newUserId,
        email,
        name,
        role: defaultRole,
        roles: [defaultRole],
        status: "active",
        image: picture || null,
        phone: null,
      };
    }

    // Offline fallback mode
    let memUser = memoryUserStore.get(email);
    if (!memUser) {
      const defaultRole = isSingleAdminEmail(email) ? "ADMIN" : "VISITOR";
      memUser = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        passwordHash: "",
        role: defaultRole,
        roles: [defaultRole],
        status: "active",
        createdAt: new Date(),
      };
      memoryUserStore.set(email, memUser);
    } else if (memUser.status === "suspended") {
      throw AppError.forbidden("Account suspended.");
    }

    const memRoles = RolesService.sanitizeAssignedRoles(
      memUser.email,
      memUser.role,
      memUser.roles || [memUser.role],
    );
    return {
      id: memUser.id,
      email: memUser.email,
      name: memUser.name,
      role: memRoles[0],
      roles: memRoles,
      status: memUser.status || "active",
      phone: memUser.phone || null,
    };
  }

  /**
   * Handle Google OAuth callback
   */
  static async googleCallback(req: Request, res: Response, _next: NextFunction) {
    let stateOrigin: string | undefined;
    try {
      const rawState = typeof req.query.state === "string" ? req.query.state : "";
      if (rawState) {
        const parsedState = JSON.parse(Buffer.from(rawState, "base64").toString("utf8"));
        if (parsedState && typeof parsedState.frontendOrigin === "string") {
          stateOrigin = parsedState.frontendOrigin;
        }
      }
    } catch {
      // ignore malformed state
    }
    const frontendUrl = resolvePrimaryFrontendUrl(stateOrigin);

    try {
      const code = req.query.code as string;

      if (!code) {
        return res.redirect(`${frontendUrl}/signin?error=${encodeURIComponent("Google authorization denied.")}`);
      }

      const redirectUri = env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get("host")}/api/v1/auth/callback/google`;

      // 1. Exchange code for access token
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        logger.error({ errText }, "Failed to exchange Google OAuth code");
        return res.redirect(`${frontendUrl}/signin?error=${encodeURIComponent("Failed to exchange Google code.")}`);
      }

      const tokenData = (await tokenRes.json()) as any;
      const accessToken = tokenData.access_token;

      // 2. Fetch user profile from Google
      const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!profileRes.ok) {
        return res.redirect(`${frontendUrl}/signin?error=${encodeURIComponent("Failed to fetch Google profile.")}`);
      }

      const profile = (await profileRes.json()) as any;
      const email = profile.email?.toLowerCase().trim();

      if (!email) {
        return res.redirect(`${frontendUrl}/signin?error=${encodeURIComponent("No email provided by Google account.")}`);
      }

      const userRecord = await AuthController.resolveOrProvisionGoogleUser({
        email,
        name: profile.name || email.split("@")[0],
        picture: profile.picture,
        sub: profile.sub,
      });

      const token = AuthController.generateToken(userRecord);

      res.cookie("hbs_token", token, getSessionCookieOptions());

      const userJson = encodeURIComponent(JSON.stringify(userRecord));
      return res.redirect(`${frontendUrl}/auth/callback?token=${token}&user=${userJson}`);
    } catch (err: any) {
      logger.error({ err }, "Google OAuth callback error");
      const message = err?.message || "Google sign-in encountered an error.";
      res.redirect(`${frontendUrl}/signin?error=${encodeURIComponent(message)}`);
    }
  }

  /**
   * Direct token verification for Google One Tap or Google Identity Services
   */
  static async googleTokenAuth(req: Request, res: Response, next: NextFunction) {
    try {
      const { credential } = req.body;
      if (!credential) {
        throw AppError.badRequest("Google credential is required.");
      }

      const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
      if (!verifyRes.ok) {
        throw AppError.unauthorized("Invalid Google identity credential.");
      }

      const payload = (await verifyRes.json()) as any;
      const email = payload.email?.toLowerCase().trim();

      if (!email) {
        throw AppError.badRequest("Google account does not contain a verified email.");
      }

      const userRecord = await AuthController.resolveOrProvisionGoogleUser({
        email,
        name: payload.name || email.split("@")[0],
        picture: payload.picture,
        sub: payload.sub,
      });

      const token = AuthController.generateToken(userRecord);

      res.cookie("hbs_token", token, getSessionCookieOptions());

      return sendSuccess(res, { token, user: userRecord }, "Signed in with Google successfully.");
    } catch (err) {
      next(err);
    }
  }
}
