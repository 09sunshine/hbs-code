import { AppError } from "../errors/app-error.js";

/**
 * Validates and sanitizes image/media URLs to prevent XSS (javascript:/data:text/html/svg),
 * protocol smuggling, and malformed values.
 */
export function sanitizeMediaUrl(raw?: string | null, fieldLabel = "Image URL"): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (trimmed.length > 2048) {
    throw AppError.badRequest(`${fieldLabel} exceeds maximum length.`);
  }

  // Allow relative local assets served by HBS frontend or backend /uploads
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("/images/")) {
    if (/[<>"'`\\]|\.\./.test(trimmed)) {
      throw AppError.badRequest(`${fieldLabel} contains invalid characters.`);
    }
    return trimmed;
  }

  // Allow strict HTTPS or HTTP remote URLs (e.g., Supabase Storage public URLs)
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw AppError.badRequest(`${fieldLabel} must be a valid HTTP/HTTPS URL or uploaded file path.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw AppError.badRequest(`${fieldLabel} must use http:// or https:// protocol.`);
  }

  return parsed.toString();
}

/**
 * Validates and sanitizes external website/profile URLs (strictly http/https only).
 */
export function sanitizeExternalUrl(raw?: string | null, fieldLabel = "URL"): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (trimmed.length > 2048) {
    throw AppError.badRequest(`${fieldLabel} exceeds maximum length.`);
  }

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw AppError.badRequest(`${fieldLabel} must be a valid website URL.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw AppError.badRequest(`${fieldLabel} must use http:// or https:// protocol.`);
  }

  return parsed.toString();
}
