import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error.js";
import { isSingleAdminEmail } from "../config/roles.js";

/**
 * Centralized Role-Based Access Control middleware supporting multi-role accounts
 * and enforcing the single designated Administrator invariant.
 */
export function requireAnyRole(allowedRoles: string[]) {
  const allowedUpper = allowedRoles.map((r) => r.toUpperCase());
  const requiresAdminOnly =
    allowedUpper.length > 0 && allowedUpper.every((r) => r === "ADMIN" || r === "SUPER_ADMIN");

  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(AppError.unauthorized("Authentication required"));
    }

    const status = (req.user.status || "active").toLowerCase();
    if (status === "suspended" || status === "disabled") {
      return next(AppError.forbidden("Account is currently suspended or disabled."));
    }

    const userRoles = new Set<string>(
      [req.user.role, ...(req.user.roles || [])]
        .filter(Boolean)
        .map((r) => String(r).toUpperCase()),
    );

    const isDesignatedAdmin = isSingleAdminEmail(req.user.email) && userRoles.has("ADMIN");

    if (requiresAdminOnly) {
      if (!isDesignatedAdmin) {
        return next(AppError.forbidden("Administrator access is strictly restricted."));
      }
      return next();
    }

    if (isDesignatedAdmin) {
      return next();
    }

    const isAllowed = allowedUpper.some((r) => userRoles.has(r));
    if (!isAllowed) {
      return next(
        AppError.forbidden(`Access restricted to roles: ${allowedRoles.join(", ")}`),
      );
    }

    next();
  };
}

export function requireRole(allowedRoles: string[]) {
  return requireAnyRole(allowedRoles);
}

/**
 * Ownership guard for user-owned resources (prevents IDOR unless caller is designated ADMIN).
 */
export function requireOwnership(getOwnerId: (req: Request) => string | undefined | null) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(AppError.unauthorized("Authentication required"));
    }
    if (isSingleAdminEmail(req.user.email) && req.user.roles?.includes("ADMIN")) {
      return next();
    }
    const ownerId = getOwnerId(req);
    if (!ownerId || ownerId !== req.user.id) {
      return next(AppError.forbidden("You do not have permission to access or modify this resource."));
    }
    next();
  };
}
