import { execSync } from "node:child_process";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { computeContractsSnapshot } from "./contract-snapshot.js";

const version = readFileSync(new URL("../VERSION", import.meta.url), "utf8").trim();

const gitSha = (process.env["GIT_SHA"] ?? "local").trim();
const buildId = (process.env["BUILD_ID"] ?? `local-${Date.now()}`).trim();
const builtAt = (process.env["BUILT_AT"] ?? new Date().toISOString()).trim();
const branch = (process.env["GIT_BRANCH"] ?? "local").trim();
const releaseChannel = (process.env["RELEASE_CHANNEL"] ?? "dev").trim();
const dirtyEnv = process.env["DIRTY"];

if (!gitSha || !buildId || !branch) {
  throw new Error("Missing required build metadata (GIT_SHA, BUILD_ID, GIT_BRANCH)");
}

function isDirty(): boolean {
  if (dirtyEnv === "true") return true;
  if (dirtyEnv === "false") return false;
  try {
    const status = execSync("git status --porcelain", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    return status.length > 0;
  } catch {
    return false;
  }
}

const migrationsDir = new URL("../db/migrations", import.meta.url).pathname;
const migrations = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const manifest = {
  appVersion: version,
  gitSha,
  buildId,
  builtAt,
  branch,
  releaseChannel,
  dirty: isDirty(),
  contracts: {
    snapshotHash: computeContractsSnapshot(),
  },
  migrations: {
    latest: migrations[migrations.length - 1] ?? "unknown",
    appliedCount: migrations.length,
  },
};

mkdirSync(new URL("../build", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../build/version.json", import.meta.url),
  JSON.stringify(manifest, null, 2)
);
