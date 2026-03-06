import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Database } from "../packages/foundation-db/src/db.js";
import { runSqlFile } from "../packages/foundation-db/src/migrations.js";

const migrationsDir = new URL("../db/migrations", import.meta.url).pathname;
const migrationRegex = /^\d{14}_[0-9]{3}_[a-z0-9_]+\.sql$/;

const destructivePatterns: ReadonlyArray<RegExp> = [
  /\bDROP\s+TABLE\b/i,
  /\bALTER\s+TABLE\b[\s\S]*\bDROP\b/i,
  /\bDROP\s+COLUMN\b/i,
  /\bTRUNCATE\b/i,
  /\bDELETE\s+FROM\b/i,
];

function ensureSafe(sql: string, fileName: string): void {
  if (process.env["ALLOW_DESTRUCTIVE_MIGRATIONS"] === "true") {
    return;
  }
  for (const pattern of destructivePatterns) {
    if (pattern.test(sql)) {
      throw new Error(`Destructive migration detected in ${fileName}. Set ALLOW_DESTRUCTIVE_MIGRATIONS=true to override.`);
    }
  }
}

async function main(): Promise<void> {
  const databaseUrl = process.env["DATABASE_URL"] ?? "";
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run migrations");
  }

  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const invalid = files.filter((file) => !migrationRegex.test(file));
  if (invalid.length > 0) {
    throw new Error(`Invalid migration filenames: ${invalid.join(", ")}`);
  }

  const db = new Database({ connectionString: databaseUrl });
  try {
    await db.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())"
    );

    const appliedRows = await db.query<{ id: string }>(
      "SELECT id FROM schema_migrations ORDER BY id"
    );
    const applied = new Set(appliedRows.rows.map((row) => row.id));

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      const filePath = join(migrationsDir, file);
      const sql = readFileSync(filePath, "utf8");
      ensureSafe(sql, file);

      await db.withTransaction(async (tx) => {
        await runSqlFile(tx, filePath);
      });
      console.log(`Applied migration ${file}`);
    }
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
