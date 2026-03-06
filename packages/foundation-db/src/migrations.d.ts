import type { DbClient } from "./types.js";
export declare function runSqlFile(client: DbClient, filePath: string): Promise<void>;
export declare function runSqlStatements(client: DbClient, statements: readonly string[]): Promise<void>;
export declare function getLatestMigrationId(client: DbClient): Promise<string | null>;
export declare function getAppliedMigrationCount(client: DbClient): Promise<number>;
//# sourceMappingURL=migrations.d.ts.map