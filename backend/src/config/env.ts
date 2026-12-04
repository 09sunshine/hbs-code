import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { z } from "zod";

// Load .env reliably whether started from project root or backend folder
const candidateEnvPaths = [
  path.resolve(process.cwd(), "backend/.env"),
  path.resolve(process.cwd(), ".env"),
  path.resolve(__dirname, "../../.env"),
  path.resolve(__dirname, "../.env"),
];

for (const p of candidateEnvPaths) {
  if (fs.existsSync(p)) {
    dotenv.config({ path: p });
  }
}
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  FRONTEND_URL: z.string().default("http://localhost:8443"),
  API_PREFIX: z.string().default("/api/v1"),

  // Security
  SESSION_SECRET: z.string().min(16).default("hbs_super_secret_session_key_2026_at_least_32_chars"),
  JWT_SECRET: z.string().min(16).default("hbs_super_secret_jwt_signing_key_2026_production_grade"),
  COOKIE_SECRET: z.string().min(16).default("hbs_cookie_parser_secret_key_2026_must_be_safe"),
  QR_SIGNING_SECRET: z.string().min(16).default("hbs_hmac_sha256_qr_ticket_verification_secret_2026"),

  // Database
  DATABASE_URL: z.string().default("postgres://hbs_user:hbs_secure_password_2026@localhost:5432/hbs_db"),
  DIRECT_DATABASE_URL: z.string().optional(),
  DATABASE_POOL_MIN: z.coerce.number().default(2),
  DATABASE_POOL_MAX: z.coerce.number().default(20),

  // Better Auth
  BETTER_AUTH_SECRET: z.string().default("hbs_better_auth_production_secret_key_minimum_64_characters_entropy_length"),
  BETTER_AUTH_URL: z.string().default("http://localhost:5000"),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional().default("demo-google-client-id"),
  GOOGLE_CLIENT_SECRET: z.string().optional().default("demo-google-client-secret"),
  GOOGLE_REDIRECT_URI: z.string().optional().default("http://localhost:5000/api/v1/auth/callback/google"),

  // Pay'm Gateway
  PAYM_BASE_URL: z.string().default("https://plopplop.solutionip.app"),
  PAYM_CLIENT_ID: z.string().default("pp_marchand_demo_client_id"),
  PAYM_CLIENT_SECRET: z.string().default("pp_marchand_demo_secret_key_64_characters_long_sha256"),
  PAYM_WEBHOOK_URL: z.string().default("http://localhost:5000/api/v1/payments/webhook/paym"),
  PAYM_RETURN_URL: z.string().default("http://localhost:8443/checkout/callback"),

  // PayPal Gateway
  PAYPAL_ENV: z.enum(["sandbox", "live"]).default("sandbox"),
  PAYPAL_CLIENT_ID: z.string().optional().default("demo_paypal_client_id"),
  PAYPAL_CLIENT_SECRET: z.string().optional().default("demo_paypal_client_secret"),
  PAYPAL_WEBHOOK_ID: z.string().optional(),

  // Storage (Supabase Storage is the primary driver)
  STORAGE_DRIVER: z.enum(["local", "supabase"]).default("supabase"),
  STORAGE_LOCAL_DIR: z.string().default("./uploads"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().default("hbs-media"),

  // Logging & Observability
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  ENABLE_SWAGGER: z.string().optional(),
  ALLOW_PLATFORM_PREVIEW_ORIGINS: z.string().optional(),
  SEED_ADMIN_PASSWORD: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.format());
  throw new Error("Invalid environment configuration");
}

const INSECURE_DEV_SECRETS = new Set([
  "hbs_super_secret_session_key_2026_at_least_32_chars",
  "hbs_super_secret_jwt_signing_key_2026_production_grade",
  "hbs_cookie_parser_secret_key_2026_must_be_safe",
  "hbs_hmac_sha256_qr_ticket_verification_secret_2026",
  "hbs_better_auth_production_secret_key_minimum_64_characters_entropy_length",
  "pp_marchand_demo_secret_key_64_characters_long_sha256",
  "pp_marchand_demo_client_id",
  "demo_paypal_client_id",
  "demo_paypal_client_secret",
  "demo-google-client-id",
  "demo-google-client-secret",
]);

const resolvedEnv: Env = parsed.data;

export function validateProductionEnv(targetEnv: Env = resolvedEnv): void {
  if (targetEnv.NODE_ENV !== "production") return;

  const errors: string[] = [];

  const checkSecret = (name: keyof Env, minLen = 32) => {
    const val = String(targetEnv[name] || "");
    if (!val || INSECURE_DEV_SECRETS.has(val) || val.length < minLen) {
      errors.push(`${String(name)} must be set to a strong non-default value (>= ${minLen} chars) in production.`);
    }
  };

  checkSecret("JWT_SECRET", 32);
  checkSecret("SESSION_SECRET", 32);
  checkSecret("COOKIE_SECRET", 32);
  checkSecret("QR_SIGNING_SECRET", 32);
  checkSecret("BETTER_AUTH_SECRET", 32);

  if (
    !targetEnv.DATABASE_URL ||
    targetEnv.DATABASE_URL.includes("localhost") ||
    targetEnv.DATABASE_URL.includes("127.0.0.1") ||
    targetEnv.DATABASE_URL.includes("hbs_secure_password_2026")
  ) {
    errors.push("DATABASE_URL must point to a managed production database (not localhost or dev default).");
  }

  if (INSECURE_DEV_SECRETS.has(targetEnv.PAYM_CLIENT_ID) || INSECURE_DEV_SECRETS.has(targetEnv.PAYM_CLIENT_SECRET)) {
    errors.push("PAYM_CLIENT_ID and PAYM_CLIENT_SECRET must be set to real merchant credentials in production.");
  }

  if (errors.length > 0) {
    console.error("❌ Fatal production configuration errors:\n - " + errors.join("\n - "));
    throw new Error(`Invalid production environment configuration (${errors.length} issue(s))`);
  }

  if (!targetEnv.FRONTEND_URL || /localhost|127\.0\.0\.1/i.test(targetEnv.FRONTEND_URL)) {
    console.warn(
      "⚠️ FRONTEND_URL is not set to a public HTTPS URL yet; set FRONTEND_URL & ALLOWED_ORIGINS on Render once your Vercel domain is live.",
    );
  }

  if (!targetEnv.SUPABASE_URL || !targetEnv.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("⚠️ SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing; media uploads will fail in production.");
  }
}

validateProductionEnv(resolvedEnv);

export const env: Env = resolvedEnv;

export function getSessionCookieOptions() {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function getClearSessionCookieOptions() {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
    path: "/",
  };
}

