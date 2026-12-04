import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

dotenv.config();

const connUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "postgres://hbs_user:hbs_secure_password_2026@localhost:5432/hbs_db";

const isRemote =
  connUrl.includes("supabase.co") ||
  connUrl.includes("pooler.supabase.com") ||
  connUrl.includes("sslmode=require");

export default defineConfig({
  schema: "./dist/database/schema/index.js",
  out: "./src/database/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: connUrl,
    ssl: isRemote ? { rejectUnauthorized: false } : false,
  },
  verbose: true,
  strict: false,
});

