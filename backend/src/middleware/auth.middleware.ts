import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import { checkDatabaseConnection } from "../config/database.js";
import { memoryUserStore } from "../modules/auth/auth.controller.js";
import { RolesService } from "../services/roles.service.js";
import { isSingleAdminEmail } from "../config/roles.js";
import { redisClient } from "../config/redis.js";

export interface AuthenticatedUser {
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

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      session?: any;
    }
  }
}

/**
 * Extracts bearer token from Authorization header or cookie
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }
  if (req.cookies && req.cookies.hbs_token) {
    return req.cookies.hbs_token;
  }
  return null;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);

    if (!token) {
      throw AppError.unauthorized("Authentication required to access this resource.");
    }

    // Verify cryptographic JWT token
    let decoded: any;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      try {
        decoded = jwt.verify(token, env.SESSION_SECRET);
      } catch {
        throw AppError.unauthorized("Invalid or expired session token. Please sign in again.");
      }
    }

    if (!decoded || !decoded.id || !decoded.email) {
      throw AppError.unauthorized("Invalid authentication payload.");
    }

    const deletedFlag = await redisClient.get(`auth:deleted:${decoded.id}`).catch(() => null);
    if (deletedFlag) {
      throw AppError.unauthorized("Account has been removed or session revoked. Please sign in again.");
    }

    // Lookup user & multi-role assignments via short-TTL cache or database
    const isDbConnected = await checkDatabaseConnection();
    if (isDbConnected) {
      const resolved = await RolesService.resolveUserAuthFromDb(decoded.id);
      if (resolved) {
        if (resolved.status === "suspended" || resolved.status === "disabled") {
          throw AppError.forbidden("Your account has been suspended. Please contact HBS support.");
        }
        req.user = resolved;
        return next();
      }
      if (env.NODE_ENV === "production") {
        throw AppError.unauthorized("Account not found or session expired. Please sign in again.");
      }
    }

    // Fallback store lookup ONLY allowed outside production
    if (env.NODE_ENV !== "production") {
      const memUser = memoryUserStore.get(decoded.email.toLowerCase());
      if (memUser) {
        const memRoles = RolesService.sanitizeAssignedRoles(
          memUser.email,
          memUser.role,
          memUser.roles || [memUser.role || "VISITOR"],
        );
        if ((memUser.status || "active") === "suspended") {
          throw AppError.forbidden("Your account has been suspended.");
        }
        req.user = {
          id: memUser.id,
          email: memUser.email,
          name: memUser.name,
          role: memRoles[0],
          roles: memRoles,
          status: memUser.status || "active",
          phone: memUser.phone || null,
          image: null,
          preferredLanguage: "en",
        };
        return next();
      }
    }

    // If payload contains valid user info and token was cryptographically signed
    const fallbackRoles = RolesService.sanitizeAssignedRoles(
      decoded.email,
      decoded.role || "VISITOR",
      Array.isArray(decoded.roles) ? decoded.roles : [decoded.role || (isSingleAdminEmail(decoded.email) ? "ADMIN" : "VISITOR")],
    );
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name || "Authenticated User",
      role: fallbackRoles[0],
      roles: fallbackRoles,
      status: "active",
      phone: decoded.phone || null,
    };
    return next();
  } catch (err: any) {
    if (err instanceof AppError) {
      return next(err);
    }
    return next(AppError.unauthorized("Invalid or expired session."));
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return next();
  }

  try {
    let decoded: any;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      decoded = jwt.verify(token, env.SESSION_SECRET);
    }

    if (decoded && decoded.id && decoded.email) {
      const rolesList = RolesService.sanitizeAssignedRoles(
        decoded.email,
        decoded.role || "VISITOR",
        Array.isArray(decoded.roles) ? decoded.roles : [decoded.role || "VISITOR"],
      );
      req.user = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name || "Authenticated User",
        role: rolesList[0],
        roles: rolesList,
        status: "active",
      };
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}
