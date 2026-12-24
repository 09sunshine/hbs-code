import { db } from "../../config/database.js";
import { sql } from "drizzle-orm";

async function migrate() {
  await db.execute(sql.raw(`
    ALTER TABLE public.volunteer_applications
      ADD COLUMN IF NOT EXISTS biography text;
  `));
  console.log("✅ Supabase migration sync_volunteer_biography applied successfully.");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
