import type { DbClient } from "./types.js";
export declare function runSqlFile(client: DbClient, filePath: string): Promise<void>;
export declare function runSqlStatements(client: DbClient, statements: readonly string[]): Promise<void>;
//# sourceMappingURL=migrations.d.ts.map