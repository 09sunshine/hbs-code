import bcrypt from "../backend/node_modules/bcryptjs/index.js";
import { db, checkDatabaseConnection, pool } from "../backend/dist/config/database.js";
import { users, accounts, sessions, userRoles, tickets, boothReservations } from "../backend/dist/database/schema/index.js";
import { eq, or, like, inArray } from "drizzle-orm";

async function main() {
  const isConnected = await checkDatabaseConnection();
  if (!isConnected) {
    console.error("Database connection failed!");
    process.exit(1);
  }

  console.log("Connected to live database. Purging demo/fake accounts...");

  // 1. Delete associated child records for demo / fake accounts
  const demoEmails = [
    "admin@hbs.ht",
    "exhibitor@ayiticorp.ht",
    "visitor@gmail.com"
  ];

  // Find all user IDs to remove
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Delete tickets and reservations belonging to demo or test users
    await client.query(`
      DELETE FROM tickets WHERE user_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      );
    `);

    await client.query(`
      DELETE FROM booth_reservations WHERE exhibitor_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      );
    `);

    await client.query(`
      DELETE FROM user_roles WHERE user_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      );
    `);

    await client.query(`
      DELETE FROM sessions WHERE user_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      );
    `);

    await client.query(`
      DELETE FROM accounts WHERE user_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      ) OR account_id IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com');
    `);

    await client.query(`
      DELETE FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%';
    `);

    console.log("Deleted old demo and test accounts from database.");

    // 2. Hash real admin password
    const adminEmail = "pitersondugue@gmail.com";
    const adminPass = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPass) {
      throw new Error("SEED_ADMIN_PASSWORD environment variable is required.");
    }
    const passwordHash = await bcrypt.hash(adminPass, 12);
    const adminId = "usr_admin_piterson";
    const accountId = "acc_admin_piterson";

    // Delete existing admin if exists to ensure clean state
    await client.query("DELETE FROM accounts WHERE account_id = $1 OR user_id = $2", [adminEmail, adminId]);
    await client.query("DELETE FROM users WHERE email = $1 OR id = $2", [adminEmail, adminId]);

    // Insert real Admin user
    await client.query(`
      INSERT INTO users (id, name, email, role, phone, email_verified, preferred_language, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    `, [adminId, "Piterson Dugue", adminEmail, "ADMIN", "+509 3400 0000", true, "fr"]);

    // Insert real Admin credential account
    await client.query(`
      INSERT INTO accounts (id, account_id, provider_id, user_id, password, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    `, [accountId, adminEmail, "credential", adminId, passwordHash]);

    // Also link in user_roles table if role exists
    const roleRes = await client.query("SELECT id FROM roles WHERE name = 'ADMIN'");
    if (roleRes.rows.length > 0) {
      const roleId = roleRes.rows[0].id;
      await client.query(`
        INSERT INTO user_roles (user_id, role_id, created_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT DO NOTHING
      `, [adminId, roleId]);
    }

    await client.query("COMMIT");
    console.log(`Successfully seeded real admin account: ${adminEmail} (Role: ADMIN)`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Migration error:", err);
    process.exit(1);
  } finally {
    client.release();
  }

  // Verify resulting users
  const remaining = await db.select().from(users);
  console.log("Remaining users in DB:", remaining.map(u => ({ id: u.id, email: u.email, role: u.role })));

  process.exit(0);
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
