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
//# sourceMappingURL=migrations.js.map