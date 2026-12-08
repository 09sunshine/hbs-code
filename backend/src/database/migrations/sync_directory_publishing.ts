import pg from "pg";
import { env } from "../../config/env.js";

const { Client } = pg;

export const DIRECTORY_PUBLISHING_MIGRATION_SQL = `
ALTER TABLE public.speaker_applications
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS speaker_app_pub_idx
  ON public.speaker_applications (is_published);

UPDATE public.speaker_applications
SET is_published = true
WHERE LOWER(status) = 'approved' AND is_published = false;

ALTER TABLE public.partner_applications
  ADD COLUMN IF NOT EXISTS logo_url text;

CREATE INDEX IF NOT EXISTS partner_app_pub_idx
  ON public.partner_applications (is_published);

UPDATE public.partner_applications
SET is_published = true
WHERE LOWER(status) = 'approved' AND is_published = false;

ALTER TABLE public.sponsorship_applications
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

ALTER TABLE public.volunteer_applications
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

ALTER TABLE public.exhibitor_profiles
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS exhibitor_profiles_pub_idx
  ON public.exhibitor_profiles (is_published);
`;

export async function runDirectoryPublishingMigration() {
  const connUrl = process.env.DIRECT_DATABASE_URL || env.DATABASE_URL;
  if (!connUrl) {
    throw new Error("DATABASE_URL or DIRECT_DATABASE_URL is required to run migration.");
  }

  const isRemote =
    connUrl.includes("supabase.co") ||
    connUrl.includes("pooler.supabase.com") ||
    connUrl.includes("sslmode=require");

  const client = new Client({
    connectionString: connUrl,
    ssl: isRemote ? { rejectUnauthorized: false } : false,
  });

  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(DIRECTORY_PUBLISHING_MIGRATION_SQL);
    await client.query("COMMIT");
    console.log("✅ Supabase migration sync_directory_publishing applied successfully.");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("sync_directory_publishing.ts")) {
  runDirectoryPublishingMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("❌ Migration failed:", err);
      process.exit(1);
    });
}
