import { type QueryResultRow } from "pg";
import type { DbClient, QueryResult, Transaction, TransactionProvider } from "./types.js";
export interface DatabaseConfig {
    readonly connectionString: string;
    readonly max?: number;
    readonly min?: number;
}
export declare class Database implements DbClient, TransactionProvider {
    private readonly pool;
    constructor(config: DatabaseConfig);
    query<T extends QueryResultRow = QueryResultRow>(text: string, params?: readonly unknown[]): Promise<QueryResult<T>>;
    withTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;
    close(): Promise<void>;
}
//# sourceMappingURL=db.d.ts.map