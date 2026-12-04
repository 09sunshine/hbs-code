import helmet from "helmet";
import cors, { CorsOptions } from "cors";
import { env } from "../config/env.js";

export function normalizeOriginEntry(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
  if (!cleaned || cleaned.includes("<") || cleaned.includes(">")) return null;

  const withScheme = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `${/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(cleaned) ? "http" : "https"}://${cleaned}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (/[\s;,'"`<>]/.test(parsed.origin)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function buildTrustedOrigins(): Set<string> {
  const isProd = (process.env.NODE_ENV || env.NODE_ENV) === "production";
  const allowPreviewOrLocal = !isProd || process.env.ALLOW_PLATFORM_PREVIEW_ORIGINS === "true";

  const extraOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(/[\s,;]+/)
    .map((o) => o.trim())
    .filter(Boolean);

  const primaryFrontendEntries = (process.env.FRONTEND_URL || env.FRONTEND_URL || "")
    .split(/[\s,;]+/)
    .map((o) => o.trim())
    .filter(Boolean);
  const rawList = [...primaryFrontendEntries, ...extraOrigins];

  const origins = new Set<string>();
  for (const rawItem of rawList) {
    const normalized = normalizeOriginEntry(rawItem);
    if (!normalized) continue;
    if (!allowPreviewOrLocal && /localhost|127\.0\.0\.1/i.test(normalized)) continue;
    origins.add(normalized);
  }

  if (allowPreviewOrLocal) {
    for (const devOrigin of [
      "http://localhost:8443",
      "http://localhost:5173",
      "http://localhost:4173",
      "http://localhost:5000",
      "http://localhost:3000",
      "http://127.0.0.1:8443",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:4173",
      "http://127.0.0.1:5000",
      "http://127.0.0.1:3000",
    ]) {
      origins.add(devOrigin);
    }
  }

  return origins;
}

/**
 * Resolves a single clean HTTPS/HTTP frontend origin (never comma-separated or scheme-less),
 * preferring an explicitly passed origin if it passes allowlist validation.
 */
export function resolvePrimaryFrontendUrl(preferredOrigin?: string): string {
  const preferred = normalizeOriginEntry(preferredOrigin);
  if (preferred && isOriginAllowed(preferred)) {
    return preferred;
  }

  const isProd = (process.env.NODE_ENV || env.NODE_ENV) === "production";
  const candidates = (process.env.FRONTEND_URL || env.FRONTEND_URL || "")
    .split(/[\s,;]+/)
    .map((o) => o.trim())
    .filter(Boolean);

  // Prefer entries explicitly specifying https:// first
  const sorted = [
    ...candidates.filter((c) => /^https:\/\//i.test(c)),
    ...candidates.filter((c) => !/^https:\/\//i.test(c)),
  ];

  for (const rawCandidate of sorted) {
    const normalized = normalizeOriginEntry(rawCandidate);
    if (!normalized) continue;
    if (isProd && /localhost|127\.0\.0\.1/i.test(normalized)) continue;
    return normalized;
  }

  return isProd ? "https://hbssummit.org" : "http://localhost:8443";
}

const staticTrustedOrigins = buildTrustedOrigins();
const cspTrustedConnectOrigins = Array.from(staticTrustedOrigins).filter((o) =>
  /^https?:\/\/[^\s;,'"`<>]+$/.test(o),
);

/**
 * Validates whether a request origin is allowed.
 * In production, allows ONLY configured FRONTEND_URL / ALLOWED_ORIGINS and HBS first-party domains.
 * Wildcard hosting platforms (*.vercel.app, *.onrender.com) and localhost are restricted to non-production
 * unless ALLOW_PLATFORM_PREVIEW_ORIGINS=true is explicitly set.
 */
export function isOriginAllowed(origin?: string): boolean {
  if (!origin) return true; // Server-to-server, cURL, Mobile apps, webhooks

  try {
    const originUrl = new URL(origin);
    const hostname = originUrl.hostname.toLowerCase();
    const isProd = (process.env.NODE_ENV || env.NODE_ENV) === "production";
    const dynamicTrusted = buildTrustedOrigins();

    if (dynamicTrusted.has(origin) || dynamicTrusted.has(originUrl.origin)) {
      return true;
    }

    // First-party HBS & payment domains
    if (
      hostname === "hbs.ht" ||
      hostname.endsWith(".hbs.ht") ||
      hostname === "hbssummit.org" ||
      hostname.endsWith(".hbssummit.org") ||
      hostname === "solutionip.app" ||
      hostname.endsWith(".solutionip.app")
    ) {
      return originUrl.protocol === "https:" || !isProd;
    }

    // Development & optional preview origins only allowed outside strict production lock-down
    if (!isProd || process.env.ALLOW_PLATFORM_PREVIEW_ORIGINS === "true") {
      if (hostname === "localhost" || hostname === "127.0.0.1") return true;
      if (
        hostname.endsWith(".vercel.app") ||
        hostname.endsWith(".netlify.app") ||
        hostname.endsWith(".onrender.com") ||
        hostname.endsWith(".pages.dev") ||
        hostname.endsWith(".railway.app")
      ) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Validates redirect URLs (returnUrl / cancelUrl) against open-redirect vulnerabilities.
 */
export function isSafeRedirectUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const isProd = (process.env.NODE_ENV || env.NODE_ENV) === "production";
    if (isProd && parsed.protocol !== "https:") return false;
    if (!isProd && parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    return isOriginAllowed(parsed.origin);
  } catch {
    return false;
  }
}

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc:
        env.NODE_ENV === "production"
          ? ["'self'", "data:", "blob:", "https:"]
          : ["'self'", "data:", "blob:", "https:", "http:"],
      connectSrc: [
        "'self'",
        ...cspTrustedConnectOrigins,
        "https://accounts.google.com",
        "https://oauth2.googleapis.com",
        "https://open.er-api.com",
        "https://api.exchangerate-api.com",
        "https://plopplop.solutionip.app",
        "https://api-m.sandbox.paypal.com",
        "https://api-m.paypal.com",
        "https://*.supabase.co",
      ],
      frameSrc: ["'self'", "https://accounts.google.com", "https://www.paypal.com", "https://www.sandbox.paypal.com"],
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    // Return false without throwing an unhandled exception so preflight and CORS fail cleanly with standard HTTP status
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "X-CSRF-Token",
    "X-Webhook-Signature",
    "Idempotency-Key",
    "X-Idempotency-Key",
    "Cache-Control",
  ],
  exposedHeaders: ["X-Idempotent-Replay", "X-Cache-Lookup", "Content-Disposition"],
  // Cache preflight request for 24 hours to eliminate preflight latency in modern browsers
  maxAge: 86400,
};

export const corsMiddleware = cors(corsOptions);
