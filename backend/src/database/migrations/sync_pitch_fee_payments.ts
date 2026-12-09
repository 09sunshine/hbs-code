import pg from "pg";
import { env } from "../../config/env.js";

const { Client } = pg;

export const PITCH_FEE_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  description text,
  updated_by text REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at timestamp NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (key, value, description)
VALUES ('pitch_submission_fee_usd', '10', 'Fee in USD required to pitch a project on HBS')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.project_submissions
  ADD COLUMN IF NOT EXISTS submission_fee_usd integer NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_order_id uuid REFERENCES public.payment_orders(id);
`;

export async function runPitchFeeMigration() {
  const connUrl = process.env.DIRECT_DATABASE_URL || env.DATABASE_URL;
  if (!connUrl) {
    throw new Error("DATABASE_URL or DIRECT_DATABASE_URL is required.");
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
    await client.query(PITCH_FEE_MIGRATION_SQL);
    await client.query("COMMIT");
    console.log("✅ Supabase migration sync_pitch_fee_payments applied successfully.");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("sync_pitch_fee_payments.ts")) {
  runPitchFeeMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("❌ Migration failed:", err);
      process.exit(1);
    });
}
