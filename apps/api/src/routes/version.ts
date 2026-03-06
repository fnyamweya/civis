import { readFileSync } from "node:fs";
import { Hono } from "hono";
import type { AppEnv } from "../server.js";
import { getAppliedMigrationCount, getLatestMigrationId } from "@juris/foundation-db";

export const versionRoutes = new Hono<AppEnv>();

versionRoutes.get("/", async (c) => {
  try {
    const raw = readFileSync(new URL("../../../../build/version.json", import.meta.url), "utf8");
    const data = JSON.parse(raw) as {
      appVersion: string;
      gitSha: string;
      buildId: string;
      builtAt: string;
      branch: string;
      releaseChannel: string;
      contracts: {
        snapshotHash: string;
      };
      migrations: {
        latest: string;
        appliedCount: number;
      };
      dirty: boolean;
    };

    const db = c.get("db");
    const expectedMigrationLevel = c.get("expectedMigrationLevel");
    let appliedMigrationLevel: string | null = null;
    let appliedMigrationCount: number | null = null;
    try {
      appliedMigrationLevel = await getLatestMigrationId(db);
      appliedMigrationCount = await getAppliedMigrationCount(db);
    } catch {
      appliedMigrationLevel = null;
      appliedMigrationCount = null;
    }

    c.header("X-Juris-Version", data.appVersion);
    c.header("X-Juris-Git-Sha", data.gitSha);
    c.header("X-Juris-Build-Id", data.buildId);

    return c.json(
      {
        ...data,
        migrations: {
          ...data.migrations,
          appliedLatest: appliedMigrationLevel,
          appliedCountActual: appliedMigrationCount,
        },
        expectedMigrationLevel,
      },
      200
    );
  } catch {
    return c.json(
      {
        error: {
          code: "VERSION_NOT_AVAILABLE",
          message: "Build version manifest not found",
        },
      },
      503
    );
  }
});
