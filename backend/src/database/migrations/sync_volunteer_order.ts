import { db } from "../../config/database.js";
import { sql } from "drizzle-orm";

async function migrate() {
  await db.execute(sql.raw(`
    ALTER TABLE public.volunteer_applications
      ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0;

    CREATE INDEX IF NOT EXISTS volunteer_app_order_idx ON public.volunteer_applications (order_index);
  `));
  console.log("✅ Supabase migration sync_volunteer_order applied successfully.");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
