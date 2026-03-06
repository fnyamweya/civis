import { readFile } from "node:fs/promises";
export async function runSqlFile(client, filePath) {
    const sql = await readFile(filePath, "utf-8");
    await client.query(sql);
}
export async function runSqlStatements(client, statements) {
    for (const statement of statements) {
        const trimmed = statement.trim();
        if (trimmed.length > 0) {
            await client.query(trimmed);
        }
    }
}
export async function getLatestMigrationId(client) {
    const result = await client.query("SELECT id FROM schema_migrations ORDER BY id DESC LIMIT 1");
    return result.rows[0]?.id ?? null;
}
export async function getAppliedMigrationCount(client) {
    const result = await client.query("SELECT COUNT(*)::text AS count FROM schema_migrations");
    return Number(result.rows[0]?.count ?? 0);
}
//# sourceMappingURL=migrations.js.map