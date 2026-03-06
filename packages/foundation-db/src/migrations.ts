import { readFile } from "node:fs/promises";
import type { DbClient } from "./types.js";

export async function runSqlFile(client: DbClient, filePath: string): Promise<void> {
  const sql = await readFile(filePath, "utf-8");
  await client.query(sql);
}

export async function runSqlStatements(client: DbClient, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    const trimmed = statement.trim();
    if (trimmed.length > 0) {
      await client.query(trimmed);
    }
  }
}

export async function getLatestMigrationId(client: DbClient): Promise<string | null> {
  const result = await client.query<{ id: string }>(
    "SELECT id FROM schema_migrations ORDER BY id DESC LIMIT 1"
  );
  return result.rows[0]?.id ?? null;
}

export async function getAppliedMigrationCount(client: DbClient): Promise<number> {
  const result = await client.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM schema_migrations");
  return Number(result.rows[0]?.count ?? 0);
}
