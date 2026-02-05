import { Database } from "@juris/foundation-db";
import { config } from "dotenv";
import {
  ConsoleLogger,
  DefaultReplayService,
  InMemoryMetrics,
  InProcessEventBus,
  JsonSchemaRegistry,
  OutboxDispatcher,
  PostgresEventStore,
  registerBuiltinSchemas,
} from "@juris/foundation-eventing";

config({ path: new URL("../../../.env", import.meta.url) });

async function main(): Promise<void> {
  const logger = new ConsoleLogger();
  const metrics = new InMemoryMetrics();

  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const db = new Database({ connectionString: databaseUrl });

  const registry = new JsonSchemaRegistry();
  registerBuiltinSchemas(registry);

  const eventStore = new PostgresEventStore(db, registry);
  const bus = new InProcessEventBus(logger);

  const dispatcher = new OutboxDispatcher(db, bus, logger, metrics, {
    workerId: `dispatcher-${process.pid}`,
    pollIntervalMs: 1000,
    leaseMs: 15000,
    batchSize: 50,
    maxAttempts: 5,
  });

  const replayService = new DefaultReplayService(eventStore, bus, logger);

  await dispatcher.start();

  logger.info("Juris eventing stack initialized", {
    dispatcher: true,
  });

  process.on("SIGINT", () => {
    void dispatcher.stop();
    void db.close();
  });

  void replayService;
}

main().catch((error: unknown) => {
  console.error("Fatal error", error);
  process.exit(1);
});
