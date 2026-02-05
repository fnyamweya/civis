import { Pool, type PoolClient, type QueryResultRow } from "pg";
import type { DbClient, QueryResult, Transaction, TransactionProvider } from "./types.js";

export interface DatabaseConfig {
  readonly connectionString: string;
  readonly max?: number;
  readonly min?: number;
}

export class Database implements DbClient, TransactionProvider {
  private readonly pool: Pool;

  constructor(config: DatabaseConfig) {
    this.pool = new Pool({
      connectionString: config.connectionString,
      max: config.max,
      min: config.min,
    });
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: readonly unknown[] = []
  ): Promise<QueryResult<T>> {
    const values = params.length > 0 ? [...params] : [];
    const result = await this.pool.query<T>(text, values);
    return { rows: result.rows, rowCount: result.rowCount ?? 0 };
  }

  async withTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const tx = createTransaction(client);
      const result = await fn(tx);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

function createTransaction(client: PoolClient): Transaction {
  return {
    query: async <T extends QueryResultRow = QueryResultRow>(
      text: string,
      params: readonly unknown[] = []
    ): Promise<QueryResult<T>> => {
      const values = params.length > 0 ? [...params] : [];
      const result = await client.query<T>(text, values);
      return { rows: result.rows, rowCount: result.rowCount ?? 0 };
    },
    commit: async () => {
      await client.query("COMMIT");
    },
    rollback: async () => {
      await client.query("ROLLBACK");
    },
  };
}
