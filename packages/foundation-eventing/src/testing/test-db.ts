import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { Database } from "@juris/foundation-db";
import { runSqlFile } from "@juris/foundation-db";

export interface TestDbHandle {
  readonly db: Database;
  close(): Promise<void>;
}

export async function createTestDatabase(): Promise<TestDbHandle> {
  const container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("civis_test")
    .withUsername("civis")
    .withPassword("civis_secret")
    .start();

  const db = new Database({ connectionString: container.getConnectionUri() });
  await runAllMigrations(db);

  return {
    db,
    close: async () => {
      await db.close();
      await container.stop();
    },
  };
}

async function runAllMigrations(db: Database): Promise<void> {
  const migrationsDir = join(process.cwd(), "db", "migrations");
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    await runSqlFile(db, join(migrationsDir, file));
  }
}
