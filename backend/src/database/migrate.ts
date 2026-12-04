import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, checkDatabaseConnection, pool } from "../config/database.js";
import { logger } from "../config/logger.js";

export async function runMigrations() {
  const isConnected = await checkDatabaseConnection();
  if (!isConnected) {
    logger.warn("Database not reachable. Migrations deferred until database instance is running.");
    return;
  }

  logger.info("Running Drizzle database migrations...");
  try {
    await migrate(db, { migrationsFolder: "./src/database/migrations" });
    logger.info("✅ Database migrations applied successfully.");
  } catch (err: any) {
    logger.error({ err: err.message }, "Migration error");
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("migrate.ts")) {
  runMigrations().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

