import { db } from "../../config/database.js";
import { sql } from "drizzle-orm";

async function migrate() {
  await db.execute(sql.raw(`
    ALTER TABLE public.project_submissions
      ADD COLUMN IF NOT EXISTS image_url text,
      ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

    CREATE TABLE IF NOT EXISTS public.staff_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name text NOT NULL,
      role_title text NOT NULL,
      department text,
      email text NOT NULL,
      phone text NOT NULL,
      photo_url text,
      bio text,
      order_index integer NOT NULL DEFAULT 0,
      is_published boolean NOT NULL DEFAULT true,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS staff_published_idx ON public.staff_members (is_published);
    CREATE INDEX IF NOT EXISTS staff_order_idx ON public.staff_members (order_index);
  `));

  console.log("✅ Supabase migration sync_volunteers_projects_staff applied successfully.");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
