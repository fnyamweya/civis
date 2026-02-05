import type { QueryResultRow } from "pg";
export interface QueryResult<T extends QueryResultRow = QueryResultRow> {
    readonly rows: readonly T[];
    readonly rowCount: number;
}
export interface DbClient {
    query<T extends QueryResultRow = QueryResultRow>(text: string, params?: readonly unknown[]): Promise<QueryResult<T>>;
}
export interface Transaction extends DbClient {
    commit(): Promise<void>;
    rollback(): Promise<void>;
}
export interface TransactionProvider {
    withTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;
}
//# sourceMappingURL=types.d.ts.map