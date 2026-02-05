import { Hono } from "hono";
import type { AppEnv } from "../server.js";
import { getVersionManifest } from "../config/version.js";

export const healthRoutes = new Hono<AppEnv>();

healthRoutes.get("/", (c) => {
  const version = getVersionManifest();
  return c.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: version?.appVersion ?? null,
  });
});

healthRoutes.get("/ready", async (c) => {
  const db = c.get("db");
  const expectedMigrationLevel = c.get("expectedMigrationLevel");
  let databaseStatus: "ok" | "error" | "mismatch" = "ok";
  let migrationLevel: string | null = null;
  let errorMessage: string | null = null;

  try {
    const result = await db.query<{ id: string }>(
      "SELECT id FROM schema_migrations ORDER BY id DESC LIMIT 1"
    );
    migrationLevel = result.rows[0]?.id ?? null;
    if (!expectedMigrationLevel || migrationLevel !== expectedMigrationLevel) {
      databaseStatus = "mismatch";
      errorMessage = `Expected ${expectedMigrationLevel ?? "unknown"}, got ${migrationLevel ?? "none"}`;
    }
  } catch (error: unknown) {
    databaseStatus = "error";
    errorMessage = error instanceof Error ? error.message : "Database check failed";
  }

  const status = databaseStatus === "ok" ? "ready" : "not_ready";
  const httpStatus = databaseStatus === "ok" ? 200 : 503;

  return c.json(
    {
      status,
      timestamp: new Date().toISOString(),
      checks: {
        database: databaseStatus,
        migrationLevel,
        expectedMigrationLevel,
        error: errorMessage,
      },
    },
    httpStatus
  );
});

healthRoutes.get("/live", (c) => {
  return c.json({
    status: "live",
    timestamp: new Date().toISOString(),
  });
});
