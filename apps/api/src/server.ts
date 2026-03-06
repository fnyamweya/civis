import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { requestId } from "hono/request-id";
import type { Logger } from "pino";
import type { AppConfig } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { auditContext } from "./middleware/audit-context.js";
import { versionHeaders } from "./middleware/version-headers.js";
import { getVersionManifest } from "./config/version.js";
import { healthRoutes } from "./routes/health.js";
import { versionRoutes } from "./routes/version.js";
import { matterRoutes } from "@juris/domain-matters";
import { communicationRoutes } from "@juris/domain-communications";
import { secureMessagingRoutes } from "@juris/domain-secure-messaging";
import { calendarRoutes } from "@juris/domain-calendar";
import { deadlineRoutes } from "@juris/domain-deadlines";
import { documentRoutes } from "@juris/domain-documents";
import { videoRoutes } from "@juris/domain-video";
import { searchRoutes } from "@juris/domain-search";
import { aiRoutes } from "@juris/domain-ai";
import { integrationRoutes } from "@juris/domain-integrations";
import { analyticsRoutes } from "@juris/domain-analytics";
import { Database } from "@juris/foundation-db";

export type AppEnv = {
  Variables: {
    requestId: string;
    correlationId: string;
    logger: Logger;
    db: Database;
    expectedMigrationLevel: string | null;
  };
};

export async function createServer(config: AppConfig, logger: Logger): Promise<Hono<AppEnv>> {
  const app = new Hono<AppEnv>();
  const db = new Database({ connectionString: config.databaseUrl });
  const expectedMigrationLevel = getVersionManifest()?.migrations.latest ?? null;

  // Security middleware
  app.use("*", secureHeaders());
  app.use(
    "*",
    cors({
      origin: config.corsOrigins,
      credentials: true,
    })
  );

  // Request tracking
  app.use("*", requestId());
  app.use("*", auditContext(logger));
  app.use("*", versionHeaders());
  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("expectedMigrationLevel", expectedMigrationLevel);
    await next();
  });

  // Error handling
  app.onError(errorHandler(logger));

  // Routes
  app.route("/health", healthRoutes);
  app.route("/version", versionRoutes);

  // API v1 routes
  const v1 = new Hono<AppEnv>();

  // TODO: Mount module routes
  v1.route("/matters", matterRoutes);
  v1.route("/communications", communicationRoutes);
  v1.route("/secure", secureMessagingRoutes);
  v1.route("/calendar", calendarRoutes);
  v1.route("/deadlines", deadlineRoutes);
  v1.route("/documents", documentRoutes);
  v1.route("/video", videoRoutes);
  v1.route("/search", searchRoutes);
  v1.route("/ai", aiRoutes);
  v1.route("/integrations", integrationRoutes);
  v1.route("/analytics", analyticsRoutes);

  app.route("/api/v1", v1);

  // 404 handler
  app.notFound((c) => {
    return c.json(
      {
        error: {
          code: "NOT_FOUND",
          message: `Route ${c.req.method} ${c.req.path} not found`,
        },
      },
      404
    );
  });

  return app;
}
