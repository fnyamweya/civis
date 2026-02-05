import { Pool } from "pg";
export class Database {
    pool;
    constructor(config) {
        this.pool = new Pool({
            connectionString: config.connectionString,
            max: config.max,
            min: config.min,
        });
    }
    async query(text, params = []) {
        const values = params.length > 0 ? [...params] : [];
        const result = await this.pool.query(text, values);
        return { rows: result.rows, rowCount: result.rowCount ?? 0 };
    }
    async withTransaction(fn) {
        const client = await this.pool.connect();
        try {
            await client.query("BEGIN");
            const tx = createTransaction(client);
            const result = await fn(tx);
            await client.query("COMMIT");
            return result;
        }
        catch (error) {
            await client.query("ROLLBACK");
            throw error;
        }
        finally {
            client.release();
        }
    }
    async close() {
        await this.pool.end();
    }
}
function createTransaction(client) {
    return {
        query: async (text, params = []) => {
            const values = params.length > 0 ? [...params] : [];
            const result = await client.query(text, values);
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
//# sourceMappingURL=db.js.map