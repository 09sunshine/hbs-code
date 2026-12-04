import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { checkDatabaseConnection, pool } from "./config/database.js";

const PORT = env.PORT;

const server = app.listen(PORT, async () => {
  logger.info(`🚀 HBS Backend API Server running on port ${PORT} (${env.NODE_ENV})`);
  if (env.NODE_ENV !== "production") {
    logger.info(`📖 OpenAPI documentation available at http://localhost:${PORT}/api-docs`);
    logger.info(`🔍 Health check: http://localhost:${PORT}${env.API_PREFIX}/health`);
  }

  await checkDatabaseConnection();
});

// Graceful shutdown on SIGTERM / SIGINT
const shutdown = async (signal: string) => {
  logger.info({ signal }, "Shutting down HBS server gracefully...");
  server.close(async () => {
    logger.info("HTTP server closed.");
    try {
      await pool.end();
      logger.info("Database pool closed.");
    } catch (e) {
      // ignore
    }
    process.exit(0);
  });

  // Force close after 10s if dangling connections
  setTimeout(() => {
    logger.error("Could not close connections in time, forcefully shutting down");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

