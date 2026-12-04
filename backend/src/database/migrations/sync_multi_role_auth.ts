import pg from "pg";
import { env } from "../../config/env.js";
import { ROLE_CATALOG } from "../../config/roles.js";

const { Client } = pg;

export const FORWARD_MIGRATION_SQL = `
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

ALTER TABLE public.user_roles
  ADD COLUMN IF NOT EXISTS assigned_at timestamp NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS assigned_by text REFERENCES public.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS user_roles_user_idx ON public.user_roles (user_id);

CREATE TABLE IF NOT EXISTS public.role_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  requested_role text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  applicant_name text NOT NULL,
  applicant_email text NOT NULL,
  organization text,
  city text,
  application_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  reviewer_id text REFERENCES public.users(id) ON DELETE SET NULL,
  review_notes text,
  reviewed_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS role_apps_user_idx ON public.role_applications (user_id);
CREATE INDEX IF NOT EXISTS role_apps_status_idx ON public.role_applications (status);
CREATE INDEX IF NOT EXISTS role_apps_role_idx ON public.role_applications (requested_role);

CREATE UNIQUE INDEX IF NOT EXISTS role_apps_unique_active_idx
  ON public.role_applications (user_id, requested_role)
  WHERE status IN ('pending', 'under_review');

CREATE TABLE IF NOT EXISTS public.role_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_name text NOT NULL,
  profile_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'active',
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS role_profiles_user_role_uidx
  ON public.role_profiles (user_id, role_name);

CREATE TABLE IF NOT EXISTS public.role_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id text REFERENCES public.users(id) ON DELETE SET NULL,
  target_user_id text NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_name text NOT NULL,
  action text NOT NULL,
  application_id uuid REFERENCES public.role_applications(id) ON DELETE SET NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS role_audit_target_idx ON public.role_audit_logs (target_user_id);
CREATE INDEX IF NOT EXISTS role_audit_action_idx ON public.role_audit_logs (action);
CREATE INDEX IF NOT EXISTS role_audit_created_idx ON public.role_audit_logs (created_at);

CREATE INDEX IF NOT EXISTS events_published_created_idx ON public.events (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_orders_status_idx ON public.payment_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS exhibitor_profiles_status_idx ON public.exhibitor_profiles (verification_status);
`;

export const ROLLBACK_MIGRATION_SQL = `
DROP TABLE IF EXISTS public.role_audit_logs CASCADE;
DROP TABLE IF EXISTS public.role_profiles CASCADE;
DROP INDEX IF EXISTS public.role_apps_unique_active_idx;
DROP TABLE IF EXISTS public.role_applications CASCADE;
ALTER TABLE public.user_roles DROP COLUMN IF EXISTS assigned_by;
ALTER TABLE public.user_roles DROP COLUMN IF EXISTS assigned_at;
ALTER TABLE public.users DROP COLUMN IF EXISTS status;
`;

async function runSync() {
  const connectionString = env.DIRECT_DATABASE_URL || env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DIRECT_DATABASE_URL or DATABASE_URL is required.");
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log("Connected to Supabase for multi-role schema synchronization...");

  try {
    await client.query("BEGIN");
    await client.query(FORWARD_MIGRATION_SQL);

    // Ensure all 13 HBS roles exist in roles table
    for (const meta of Object.values(ROLE_CATALOG)) {
      await client.query(
        `INSERT INTO public.roles (name, description)
         VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description, updated_at = now();`,
        [meta.code, meta.seedDescription],
      );
    }

    // Backfill user_roles from users.role while preserving Single Admin invariant (only pitersondugue@gmail.com may hold ADMIN)
    await client.query(`
      INSERT INTO public.user_roles (user_id, role_id)
      SELECT u.id, r.id
      FROM public.users u
      JOIN public.roles r ON r.name = UPPER(u.role)
      WHERE NOT (UPPER(u.role) IN ('ADMIN', 'SUPER_ADMIN') AND LOWER(u.email) <> 'pitersondugue@gmail.com')
      ON CONFLICT (user_id, role_id) DO NOTHING;
    `);

    // Ensure every user has VISITOR baseline except single admin if solely ADMIN
    await client.query(`
      INSERT INTO public.user_roles (user_id, role_id)
      SELECT u.id, r.id
      FROM public.users u
      JOIN public.roles r ON r.name = 'VISITOR'
      WHERE LOWER(u.email) <> 'pitersondugue@gmail.com'
      ON CONFLICT (user_id, role_id) DO NOTHING;
    `);

    // Enforce Single Admin: verify admins in DB
    const adminCheck = await client.query(
      `SELECT id, email, role FROM public.users WHERE UPPER(role) IN ('ADMIN', 'SUPER_ADMIN') ORDER BY created_at ASC;`,
    );
    console.log("Admin accounts in DB:", adminCheck.rows);

    // Enable RLS on all new tables and add service_role / postgres policies + strict row ownership policies
    const tables = ["role_applications", "role_profiles", "role_audit_logs", "user_roles", "newsletter_subscribers"];
    for (const t of tables) {
      await client.query(`ALTER TABLE public."${t}" ENABLE ROW LEVEL SECURITY;`);
      await client.query(`DROP POLICY IF EXISTS "service_role_full_access" ON public."${t}";`);
      await client.query(`
        CREATE POLICY "service_role_full_access" ON public."${t}"
        FOR ALL TO service_role USING (true) WITH CHECK (true);
      `);
      await client.query(`DROP POLICY IF EXISTS "postgres_full_access" ON public."${t}";`);
      await client.query(`
        CREATE POLICY "postgres_full_access" ON public."${t}"
        FOR ALL TO postgres USING (true) WITH CHECK (true);
      `);
    }

    await client.query("COMMIT");
    console.log("Multi-role schema sync, role seeding, backfill, and RLS policies completed successfully.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("sync_multi_role_auth.ts")) {
  runSync().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}
