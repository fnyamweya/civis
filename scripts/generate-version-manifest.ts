import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { execSync } from "node:child_process";

const version = readFileSync(new URL("../VERSION", import.meta.url), "utf8").trim();

const gitSha = process.env["GIT_SHA"] ?? "";
const buildId = process.env["BUILD_ID"] ?? "";
const builtAt = process.env["BUILT_AT"] ?? new Date().toISOString();
const branch = process.env["GIT_BRANCH"] ?? "";
const releaseChannel = process.env["RELEASE_CHANNEL"] ?? "stable";
const dirtyEnv = process.env["DIRTY"];

const contractsDir = new URL("../contracts", import.meta.url);
const migrationsDir = new URL("../db/migrations", import.meta.url);

function hashDirectory(pathUrl: URL): string {
  const path = pathUrl.pathname;
  const entries = readdirSync(path, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? readdirSync(join(path, entry.name)).map((f) => `${entry.name}/${f}`) : [entry.name]))
    .sort();
  const hash = createHash("sha256");
  for (const entry of entries) {
    hash.update(entry);
    hash.update(readFileSync(join(path, entry), "utf8"));
  }
  return hash.digest("hex");
}

const contractsSnapshot = hashDirectory(contractsDir);
const migrations = readdirSync(migrationsDir.pathname)
  .filter((file) => file.endsWith(".sql"))
  .sort();
const migrationLevel = migrations[migrations.length - 1] ?? "unknown";

if (!gitSha || !buildId || !branch) {
  throw new Error("Missing required build metadata (GIT_SHA, BUILD_ID, GIT_BRANCH)");
}

function isDirty(): boolean {
  if (dirtyEnv === "true") return true;
  if (dirtyEnv === "false") return false;
  try {
    const status = execSync("git status --porcelain", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    return status.length > 0;
  } catch {
    return false;
  }
}

const manifest = {
  appVersion: version,
  gitSha,
  buildId,
  builtAt,
  branch,
  releaseChannel,
  contractsSnapshot,
  migrationLevel,
  dirty: isDirty(),
};

writeFileSync(new URL("../build/version.json", import.meta.url), JSON.stringify(manifest, null, 2));
