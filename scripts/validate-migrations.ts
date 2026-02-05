import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { execSync } from "node:child_process";

const migrationsDir = resolve(new URL("../db/migrations", import.meta.url).pathname);
const filePattern = /^\d{14}_[0-9]{3}_[a-z0-9_]+\.sql$/;
const destructivePrefixes = ["drop_", "delete_", "remove_", "alter_drop_"] as const;

type MigrationError = {
  code: string;
  message: string;
  file?: string;
  details?: Record<string, unknown>;
};

const errors: MigrationError[] = [];

function addError(error: MigrationError): void {
  errors.push(error);
}

function isSqlFile(name: string): boolean {
  return name.endsWith(".sql");
}

function parseMigrationName(file: string): { timestamp: string; sequence: number; description: string } | null {
  if (!filePattern.test(file)) return null;
  const timestamp = file.slice(0, 14);
  const sequence = Number(file.slice(15, 18));
  const description = file.slice(19, -4);
  return { timestamp, sequence, description };
}

function listMigrationFiles(): string[] {
  const entries = readdirSync(migrationsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      addError({
        code: "NO_SUBDIRECTORIES",
        message: "Migration subfolders are not allowed",
        file: entry.name,
      });
    }
  }
  return entries.filter((entry) => entry.isFile() && isSqlFile(entry.name)).map((entry) => entry.name);
}

function loadGitLines(command: string): string[] {
  const raw = execSync(command, { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
  if (!raw) return [];
  return raw.split("\n").map((line) => line.trim()).filter(Boolean);
}

function resolveBaseRef(): string {
  const explicit = process.env["MIGRATION_BASE_REF"];
  if (explicit) return explicit;
  const baseRef = process.env["GITHUB_BASE_REF"];
  if (baseRef) return `origin/${baseRef}`;
  return "origin/main";
}

function getMergeBase(baseRef: string): string | null {
  try {
    return execSync(`git merge-base ${baseRef} HEAD`, { stdio: ["ignore", "pipe", "pipe"] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

function loadLabels(): string[] | null {
  const labelsFile = process.env["PR_LABELS_FILE"];
  if (labelsFile) {
    try {
      const raw = readFileSync(labelsFile, "utf8");
      return JSON.parse(raw) as string[];
    } catch {
      return null;
    }
  }

  const eventPath = process.env["GITHUB_EVENT_PATH"];
  if (!eventPath) return null;
  try {
    const raw = readFileSync(eventPath, "utf8");
    const data = JSON.parse(raw) as { pull_request?: { labels?: { name: string }[] } };
    return data.pull_request?.labels?.map((label) => label.name) ?? null;
  } catch {
    return null;
  }
}

const files = listMigrationFiles();

if (files.length === 0) {
  addError({
    code: "NO_MIGRATIONS",
    message: "No migration files found",
  });
}

const parsed = new Map<string, ReturnType<typeof parseMigrationName>>();
const duplicates = new Set<string>();

for (const file of files) {
  if (!filePattern.test(file)) {
    addError({
      code: "INVALID_NAME",
      message: "Migration filename does not match required pattern",
      file,
      details: { pattern: filePattern.source },
    });
    continue;
  }
  const parts = parseMigrationName(file);
  if (!parts) continue;
  if (parts.sequence < 1) {
    addError({
      code: "INVALID_SEQUENCE",
      message: "Migration sequence must be >= 001",
      file,
    });
  }
  const key = `${parts.timestamp}_${parts.sequence.toString().padStart(3, "0")}`;
  if (parsed.has(key)) {
    duplicates.add(key);
  }
  parsed.set(key, parts);
}

if (duplicates.size > 0) {
  for (const key of duplicates) {
    addError({
      code: "DUPLICATE_TIMESTAMP_SEQUENCE",
      message: "Duplicate timestamp/sequence detected",
      details: { key },
    });
  }
}

const byTimestamp = new Map<string, number[]>();
for (const parts of parsed.values()) {
  if (!parts) continue;
  const list = byTimestamp.get(parts.timestamp) ?? [];
  list.push(parts.sequence);
  byTimestamp.set(parts.timestamp, list);
}

for (const [timestamp, sequences] of byTimestamp) {
  const sorted = sequences.slice().sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i += 1) {
    const expected = i + 1;
    if (sorted[i] !== expected) {
      addError({
        code: "SEQUENCE_GAP",
        message: "Sequence gap detected within timestamp batch",
        details: { timestamp, expected, actual: sorted[i] },
      });
      break;
    }
  }
}

const sortedFiles = files.slice().sort();
for (let i = 1; i < sortedFiles.length; i += 1) {
  const previous = sortedFiles[i - 1];
  const current = sortedFiles[i];
  if (current <= previous) {
    addError({
      code: "ORDERING_VIOLATION",
      message: "Migration files are not strictly increasing",
      details: { previous, current },
    });
  }
}

const repoFiles = loadGitLines("git ls-files");
for (const file of repoFiles) {
  const base = file.split("/").pop() ?? file;
  if (filePattern.test(base) && !file.startsWith("db/migrations/")) {
    addError({
      code: "INVALID_LOCATION",
      message: "Migration file located outside db/migrations",
      file,
    });
  }
}

const baseRef = resolveBaseRef();
const mergeBase = getMergeBase(baseRef);
if (mergeBase) {
  const diffLines = loadGitLines(`git diff --name-status ${mergeBase} HEAD -- db/migrations`);
  for (const line of diffLines) {
    const parts = line.split("\t");
    const status = parts[0];
    if (status.startsWith("R")) {
      addError({
        code: "RENAME_DETECTED",
        message: "Migration rename detected (immutable after merge)",
        details: { from: parts[1], to: parts[2] },
      });
      continue;
    }
    const file = parts[1];
    if (status.startsWith("M")) {
      addError({
        code: "MODIFIED_IMMUTABLE",
        message: "Existing migration modified (immutable after merge)",
        file,
      });
    } else if (status.startsWith("D")) {
      addError({
        code: "DELETED_IMMUTABLE",
        message: "Existing migration deleted (immutable after merge)",
        file,
      });
    } else if (status.startsWith("T") || status.startsWith("C")) {
      addError({
        code: "INVALID_CHANGE",
        message: "Invalid migration change detected",
        file,
        details: { status },
      });
    }
  }

  const baseFiles = loadGitLines(`git ls-tree -r --name-only ${mergeBase} db/migrations`)
    .filter((file) => file.endsWith(".sql"))
    .map((file) => file.split("/").pop() ?? file)
    .sort();

  const baseMax = baseFiles[baseFiles.length - 1];
  const newFiles = files.filter((file) => !baseFiles.includes(file));
  if (baseMax) {
    for (const file of newFiles) {
      if (file <= baseMax) {
        addError({
          code: "NON_APPEND_MIGRATION",
          message: "New migrations must append after latest existing migration",
          file,
          details: { latest: baseMax },
        });
      }
    }
  }

  const destructiveMigrations = newFiles.filter((file) => {
    const parsedName = parseMigrationName(file);
    if (!parsedName) return false;
    return destructivePrefixes.some((prefix) => parsedName.description.startsWith(prefix));
  });

  if (destructiveMigrations.length > 0) {
    const labels = loadLabels();
    const enforceLabels = process.env["ENFORCE_DESTRUCTIVE_LABELS"] === "true";
    const hasLabel = labels?.includes("db:destructive") ?? false;

    if (enforceLabels && !hasLabel) {
      addError({
        code: "DESTRUCTIVE_LABEL_REQUIRED",
        message: "Destructive migration detected without db:destructive label",
        details: { migrations: destructiveMigrations },
      });
    }
  }
} else {
  addError({
    code: "GIT_BASE_NOT_FOUND",
    message: `Unable to determine git merge-base for ${baseRef}`,
  });
}

if (errors.length > 0) {
  console.error(JSON.stringify({ status: "error", errors }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ status: "ok", migrations: files.length }, null, 2));
