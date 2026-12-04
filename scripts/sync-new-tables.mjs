import { pool } from "../backend/dist/config/database.js";

async function syncTables() {
  console.log("Connecting to Supabase PostgreSQL database...");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    console.log("Creating missing HBS tables...");

    // 1. Speaker Applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS speaker_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'Haiti',
        city TEXT NOT NULL,
        organization TEXT NOT NULL,
        position TEXT NOT NULL,
        biography TEXT NOT NULL,
        expertise TEXT NOT NULL,
        proposed_topic TEXT NOT NULL,
        presentation_summary TEXT NOT NULL,
        preferred_cities TEXT[],
        speaking_format TEXT NOT NULL DEFAULT 'keynote',
        cv_portfolio_url TEXT,
        photo_url TEXT,
        linkedin_url TEXT,
        availability TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        assigned_event_id UUID REFERENCES events(id),
        assigned_session_id UUID REFERENCES event_schedules(id),
        admin_notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS speaker_app_email_idx ON speaker_applications(email);
      CREATE INDEX IF NOT EXISTS speaker_app_status_idx ON speaker_applications(status);
    `);

    // 2. Partner Applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS partner_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        organization_name TEXT NOT NULL,
        organization_type TEXT NOT NULL DEFAULT 'corporate',
        website_url TEXT,
        contact_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        city TEXT NOT NULL,
        description TEXT NOT NULL,
        partnership_objectives TEXT NOT NULL,
        proposed_contribution TEXT NOT NULL,
        preferred_cities TEXT[],
        documents_url TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        admin_notes TEXT,
        is_published BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS partner_app_status_idx ON partner_applications(status);
      CREATE INDEX IF NOT EXISTS partner_app_email_idx ON partner_applications(email);
    `);

    // 3. Sponsorship Packages
    await client.query(`
      CREATE TABLE IF NOT EXISTS sponsorship_packages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tier TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        price_usd INTEGER NOT NULL,
        description TEXT NOT NULL,
        benefits TEXT[],
        capacity INTEGER NOT NULL DEFAULT 10,
        available_count INTEGER NOT NULL DEFAULT 10,
        order_index INTEGER NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 4. Sponsorship Applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS sponsorship_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        package_id UUID REFERENCES sponsorship_packages(id),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        company_name TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        tier_name TEXT NOT NULL,
        custom_proposal_requested BOOLEAN NOT NULL DEFAULT false,
        budget_usd INTEGER,
        branding_assets_url TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        admin_notes TEXT,
        payment_order_id UUID REFERENCES payment_orders(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sponsor_app_status_idx ON sponsorship_applications(status);
      CREATE INDEX IF NOT EXISTS sponsor_app_email_idx ON sponsorship_applications(email);
    `);

    // 5. Volunteer Applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS volunteer_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        city_of_residence TEXT NOT NULL,
        preferred_city TEXT NOT NULL,
        skills TEXT NOT NULL,
        experience TEXT NOT NULL,
        languages TEXT[],
        preferred_roles TEXT[],
        availability TEXT NOT NULL,
        motivation TEXT NOT NULL,
        cv_url TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        assigned_city TEXT,
        assigned_role TEXT,
        assigned_shift TEXT,
        instructions TEXT,
        attendance_status TEXT NOT NULL DEFAULT 'registered',
        admin_notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS volunteer_app_status_idx ON volunteer_applications(status);
      CREATE INDEX IF NOT EXISTS volunteer_app_email_idx ON volunteer_applications(email);
      CREATE INDEX IF NOT EXISTS volunteer_app_city_idx ON volunteer_applications(preferred_city);
    `);

    // 6. Project Submissions (Pitch Your Business)
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        project_name TEXT NOT NULL,
        founder_name TEXT NOT NULL,
        founder_email TEXT NOT NULL,
        founder_phone TEXT NOT NULL,
        company_name TEXT,
        industry TEXT NOT NULL,
        city TEXT NOT NULL,
        business_description TEXT NOT NULL,
        problem TEXT NOT NULL,
        proposed_solution TEXT NOT NULL,
        target_market TEXT NOT NULL,
        revenue_model TEXT NOT NULL,
        development_stage TEXT NOT NULL DEFAULT 'mvp',
        achievements TEXT,
        team_summary TEXT,
        investment_requested_usd INTEGER NOT NULL,
        use_of_funds TEXT NOT NULL,
        financing_preference TEXT NOT NULL DEFAULT 'equity',
        pitch_deck_url TEXT,
        business_plan_url TEXT,
        financial_projections_url TEXT,
        video_url TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        score INTEGER,
        evaluator_notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS project_sub_status_idx ON project_submissions(status);
      CREATE INDEX IF NOT EXISTS project_sub_user_idx ON project_submissions(user_id);
    `);

    // 7. Investor Profiles
    await client.query(`
      CREATE TABLE IF NOT EXISTS investor_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        organization_name TEXT NOT NULL,
        investor_type TEXT NOT NULL DEFAULT 'Angel',
        investment_stages TEXT[],
        preferred_industries TEXT[],
        ticket_size_min_usd INTEGER NOT NULL DEFAULT 5000,
        ticket_size_max_usd INTEGER NOT NULL DEFAULT 250000,
        geographic_focus TEXT[],
        is_verified BOOLEAN NOT NULL DEFAULT false,
        verification_status TEXT NOT NULL DEFAULT 'pending',
        bio TEXT,
        website_url TEXT,
        linkedin_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 8. Youth Applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS youth_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        city TEXT NOT NULL,
        age INTEGER NOT NULL,
        track TEXT NOT NULL DEFAULT 'PITCH_COMPETITION',
        project_title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'submitted',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 9. Community Submissions
    await client.query(`
      CREATE TABLE IF NOT EXISTS community_submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        city TEXT NOT NULL,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        problem_description TEXT NOT NULL,
        community_impact TEXT NOT NULL,
        proposed_solution TEXT NOT NULL,
        required_resources TEXT NOT NULL,
        business_opportunities TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 10. VIP Experiences & After-Parties
    await client.query(`
      CREATE TABLE IF NOT EXISTS vip_experiences (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL DEFAULT 'VIP_EXPERIENCE',
        description TEXT NOT NULL,
        venue_name TEXT NOT NULL,
        address TEXT NOT NULL,
        scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
        price_usd INTEGER NOT NULL,
        capacity INTEGER NOT NULL DEFAULT 100,
        available_count INTEGER NOT NULL DEFAULT 100,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS vip_exp_event_idx ON vip_experiences(event_id);
      CREATE INDEX IF NOT EXISTS vip_exp_type_idx ON vip_experiences(type);
    `);

    // 11. Experience Bookings
    await client.query(`
      CREATE TABLE IF NOT EXISTS experience_bookings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        experience_id UUID NOT NULL REFERENCES vip_experiences(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id),
        ticket_code TEXT NOT NULL UNIQUE,
        qr_payload TEXT NOT NULL UNIQUE,
        price_usd INTEGER NOT NULL,
        payment_order_id UUID REFERENCES payment_orders(id),
        status TEXT NOT NULL DEFAULT 'active',
        redeemed_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS exp_booking_user_idx ON experience_bookings(user_id);
      CREATE INDEX IF NOT EXISTS exp_booking_exp_idx ON experience_bookings(experience_id);
      CREATE INDEX IF NOT EXISTS exp_booking_code_idx ON experience_bookings(ticket_code);
    `);

    // 12. B2B Meetings
    await client.query(`
      CREATE TABLE IF NOT EXISTS b2b_meetings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id UUID NOT NULL REFERENCES events(id),
        requester_user_id TEXT NOT NULL REFERENCES users(id),
        target_user_id TEXT NOT NULL REFERENCES users(id),
        meeting_type TEXT NOT NULL DEFAULT 'B2B_MATCHMAKING',
        topic TEXT NOT NULL,
        scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        table_number TEXT,
        price_usd INTEGER NOT NULL DEFAULT 0,
        payment_order_id UUID REFERENCES payment_orders(id),
        status TEXT NOT NULL DEFAULT 'requested',
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS b2b_requester_idx ON b2b_meetings(requester_user_id);
      CREATE INDEX IF NOT EXISTS b2b_target_idx ON b2b_meetings(target_user_id);
      CREATE INDEX IF NOT EXISTS b2b_event_idx ON b2b_meetings(event_id);
    `);

    // 13. Entitlements Engine
    await client.query(`
      CREATE TABLE IF NOT EXISTS entitlements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        entitlement_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        event_id UUID REFERENCES events(id),
        status TEXT NOT NULL DEFAULT 'active',
        valid_from TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        valid_until TIMESTAMP WITH TIME ZONE,
        metadata TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
      CREATE INDEX IF NOT EXISTS entitlements_user_idx ON entitlements(user_id);
      CREATE INDEX IF NOT EXISTS entitlements_type_idx ON entitlements(entitlement_type);
      CREATE INDEX IF NOT EXISTS entitlements_event_idx ON entitlements(event_id);
      CREATE INDEX IF NOT EXISTS entitlements_status_idx ON entitlements(status);
    `);

    // Seed Sponsorship Packages if empty
    const { rows: packageRows } = await client.query("SELECT count(*) FROM sponsorship_packages;");
    if (parseInt(packageRows[0].count) === 0) {
      console.log("Seeding official HBS sponsorship packages...");
      const packages = [
        ["TITLE_SPONSOR", "Title Sponsor (Official Presenting Partner)", 25000, "Maximum brand integration, VIP summit naming rights, premier exhibition island, and keynote session.", ["Title logo placement", "10 VIP roadshow passes", "Keynote address", "Island pavilion booth", "National media campaign"], 1, 1, 1],
        ["PLATINUM_SPONSOR", "Platinum Sponsor", 15000, "High-visibility leadership partner with prime exhibition space, panel participation, and full roadshow exposure.", ["Platinum logo placement", "6 VIP passes", "Executive panel seat", "Prime corner booth", "Press release feature"], 2, 2, 2],
        ["GOLD_SPONSOR", "Gold Sponsor", 10000, "Strategic partner with prominent brand positioning, exhibition booth, and B2B lounge branding.", ["Gold logo placement", "4 VIP passes", "Standard plus booth", "B2B meeting sponsor credit"], 4, 4, 3],
        ["SILVER_SPONSOR", "Silver Sponsor", 5000, "Corporate supporter with exhibition presence and official program directory profile.", ["Silver logo placement", "2 VIP passes", "Standard booth", "Program directory profile"], 6, 6, 4],
        ["BRONZE_SPONSOR", "Bronze Sponsor", 2500, "Entry-level corporate patron supporting entrepreneurship development in Haiti.", ["Bronze logo placement", "2 Standard passes", "Directory listing"], 10, 10, 5],
        ["CITY_SPONSOR", "City Sponsor (Host City Partner)", 3500, "Exclusive naming co-sponsor for a specific host city summit edition.", ["Host city banner branding", "3 VIP passes", "City opening remarks", "Preferred local booth"], 5, 5, 6],
        ["YOUTH_SPONSOR", "Youth Entrepreneurship Sponsor", 4000, "Dedicated sponsor supporting young founders, student passes, and youth pitch prizes.", ["Youth stage naming rights", "Student ticket grant credit", "Pitch judging seat"], 3, 3, 7],
        ["INNOVATION_SPONSOR", "Innovation Sponsor", 3000, "Showcase partner for the Tech Pavilion and digital transformation zone.", ["Tech Pavilion branding", "Demo stage speaking slot", "Tech track signage"], 4, 4, 8],
        ["NETWORKING_SPONSOR", "Business Networking Lounge Sponsor", 2000, "Exclusive branding of the HBS Deal Lounge and B2B meeting zone.", ["B2B Lounge signage", "Branded meeting tables", "Exclusive brochure display"], 2, 2, 9],
        ["AFTER_PARTY_SPONSOR", "Official After-Party Sponsor", 3500, "Premier partner for the closing evening celebration, dinner and networking.", ["After-party entrance branding", "VIP dinner table", "Toast remarks"], 2, 2, 10],
        ["PITCH_SPONSOR", "Investment Pitch Session Sponsor", 5000, "High-prestige sponsor presenting the HBS Founder Pitch Challenge awards.", ["Pitch contest naming credit", "Awards presentation on main stage", "Investor dinner access"], 2, 2, 11]
      ];

      for (const p of packages) {
        await client.query(`
          INSERT INTO sponsorship_packages (tier, name, price_usd, description, benefits, capacity, available_count, order_index)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (tier) DO NOTHING;
        `, p);
      }
      console.log("✅ Sponsorship packages seeded successfully.");
    }

    await client.query("COMMIT");
    console.log("✅ All HBS missing tables created and verified successfully in Supabase PostgreSQL!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Sync tables failed:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

syncTables();
