import pg from "pg";
import { env } from "../../config/env.js";

const { Client } = pg;

async function enableRLS() {
  const connectionString = env.DIRECT_DATABASE_URL || env.DATABASE_URL;
  if (!connectionString || connectionString.includes("hbs_secure_password_2026")) {
    throw new Error("Set DIRECT_DATABASE_URL or DATABASE_URL in environment before running enable_rls.");
  }

  console.log("Connecting to Supabase to enable Row Level Security (RLS)...");

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  // 1. Fetch all table names in public schema
  const { rows } = await client.query(`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
  `);

  console.log(`Found ${rows.length} tables in public schema.`);

  // 2. Enable RLS and setup service_role + postgres access on every table
  for (const { tablename } of rows) {
    try {
      await client.query(`ALTER TABLE public."${tablename}" ENABLE ROW LEVEL SECURITY;`);
      
      await client.query(`DROP POLICY IF EXISTS "service_role_full_access" ON public."${tablename}";`);
      await client.query(`
        CREATE POLICY "service_role_full_access" 
        ON public."${tablename}" 
        FOR ALL 
        TO service_role 
        USING (true) 
        WITH CHECK (true);
      `);

      await client.query(`DROP POLICY IF EXISTS "postgres_full_access" ON public."${tablename}";`);
      await client.query(`
        CREATE POLICY "postgres_full_access" 
        ON public."${tablename}" 
        FOR ALL 
        TO postgres 
        USING (true) 
        WITH CHECK (true);
      `);

      console.log(`  ✓ RLS enabled on table: ${tablename}`);
    } catch (err: any) {
      console.warn(`  ⚠️ Could not set policy on ${tablename}:`, err.message);
    }
  }

  // 3. Setup Granular Public Read Policies for website browsing
  const publicReadTables = [
    { table: "events", condition: "is_published = true" },
    { table: "cities", condition: "is_active = true" },
    { table: "venues", condition: "true" },
    { table: "booth_types", condition: "true" },
    { table: "business_categories", condition: "true" },
    { table: "event_schedules", condition: "true" },
    { table: "event_faqs", condition: "true" },
    { table: "event_booths", condition: "true" },
    { table: "ticket_types", condition: "true" },
    { table: "sponsors", condition: "is_active = true" },
    { table: "galleries", condition: "true" },
    { table: "gallery_images", condition: "true" },
    { table: "interviews", condition: "is_published = true" },
    { table: "organizations", condition: "is_verified = true OR status = 'active'" },
    { table: "exhibitor_profiles", condition: "true" },
    { table: "products", condition: "true" },
  ];

  for (const { table, condition } of publicReadTables) {
    try {
      await client.query(`DROP POLICY IF EXISTS "public_read_${table}" ON public."${table}";`);
      await client.query(`
        CREATE POLICY "public_read_${table}" 
        ON public."${table}" 
        FOR SELECT 
        TO anon, authenticated 
        USING (${condition});
      `);
      console.log(`  ✓ Public read policy set on: ${table}`);
    } catch (err: any) {
      console.warn(`  ⚠️ Public read policy on ${table}:`, err.message);
    }
  }

  // 4. Public Submissions (Contact forms and newsletter signups)
  try {
    await client.query(`DROP POLICY IF EXISTS "public_insert_contact_messages" ON public."contact_messages";`);
    await client.query(`
      CREATE POLICY "public_insert_contact_messages" 
      ON public."contact_messages" 
      FOR INSERT 
      TO anon, authenticated 
      WITH CHECK (true);
    `);
    console.log(`  ✓ Public insert policy set on: contact_messages`);
  } catch (err: any) {
    console.warn(`  ⚠️ contact_messages insert policy:`, err.message);
  }

  try {
    await client.query(`DROP POLICY IF EXISTS "public_insert_newsletter_subscribers" ON public."newsletter_subscribers";`);
    await client.query(`
      CREATE POLICY "public_insert_newsletter_subscribers" 
      ON public."newsletter_subscribers" 
      FOR INSERT 
      TO anon, authenticated 
      WITH CHECK (true);
    `);
    console.log(`  ✓ Public insert policy set on: newsletter_subscribers`);
  } catch (err: any) {
    console.warn(`  ⚠️ newsletter_subscribers insert policy:`, err.message);
  }

  // 5. Verification
  const verificationQuery = `
    SELECT tablename, rowsecurity 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    ORDER BY tablename;
  `;
  const result = await client.query(verificationQuery);
  const unsecure = result.rows.filter((r) => !r.rowsecurity);

  console.log(`\n======================================================`);
  console.log(`VERIFICATION SUMMARY (${result.rows.length} total tables):`);
  result.rows.forEach((r) => {
    console.log(`  - ${r.tablename.padEnd(30)}: RLS ${r.rowsecurity ? "ENABLED (SECURE)" : "DISABLED"}`);
  });

  if (unsecure.length === 0) {
    console.log(`\n🎉 SUCCESS: All ${result.rows.length} tables now have Row Level Security ENABLED!`);
  } else {
    console.warn(`\n⚠️ ${unsecure.length} tables still do not have RLS enabled.`);
  }

  await client.end();
}

enableRLS().catch((err) => {
  console.error("Failed to enable RLS:", err);
  process.exit(1);
});
