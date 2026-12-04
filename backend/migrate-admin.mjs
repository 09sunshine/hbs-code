import bcrypt from "bcryptjs";
import { db, checkDatabaseConnection, pool } from "./dist/config/database.js";
import { users } from "./dist/database/schema/index.js";

async function main() {
  const isConnected = await checkDatabaseConnection();
  if (!isConnected) {
    console.error("Database connection failed!");
    process.exit(1);
  }

  console.log("Connected to live database. Purging demo/fake accounts...");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      DELETE FROM tickets WHERE user_id IN (
        SELECT id FROM users WHERE email IN ('admin@hbs.ht', 'exhibitor@ayiticorp.ht', 'visitor@gmail.com') OR email LIKE 'newuser_%'
      );
    `);

    await client.query(`
      DELETE FROM booth_reservations WHERE user_id IN (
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

    // Real Admin credentials
    const adminEmail = "pitersondugue@gmail.com";
    const adminPass = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPass) {
      throw new Error("SEED_ADMIN_PASSWORD environment variable is required.");
    }
    const passwordHash = await bcrypt.hash(adminPass, 12);
    const adminId = "usr_admin_piterson";
    const accountId = "acc_admin_piterson";

    await client.query("DELETE FROM accounts WHERE account_id = $1 OR user_id = $2", [adminEmail, adminId]);
    await client.query("DELETE FROM users WHERE email = $1 OR id = $2", [adminEmail, adminId]);

    await client.query(`
      INSERT INTO users (id, name, email, role, phone, email_verified, preferred_language, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    `, [adminId, "Piterson Dugue", adminEmail, "ADMIN", "+509 3400 0000", true, "fr"]);

    await client.query(`
      INSERT INTO accounts (id, account_id, provider_id, user_id, password, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    `, [accountId, adminEmail, "credential", adminId, passwordHash]);

    const roleRes = await client.query("SELECT id FROM roles WHERE name = 'ADMIN'");
    if (roleRes.rows.length > 0) {
      const roleId = roleRes.rows[0].id;
      await client.query(`
        INSERT INTO user_roles (user_id, role_id)
        VALUES ($1, $2)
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

  const remaining = await db.select().from(users);
  console.log("Remaining users in DB:", remaining.map(u => ({ id: u.id, email: u.email, role: u.role })));

  process.exit(0);
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
