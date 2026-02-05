import { serve } from "@hono/node-server";
import { createServer } from "./server.js";
import { loadConfig } from "./config/env.js";
import { createLogger } from "./config/logger.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);

  logger.info({ config: { port: config.port, env: config.nodeEnv } }, "Starting server");

  const app = await createServer(config, logger);

  serve(
    {
      fetch: app.fetch,
      port: config.port,
    },
    (info) => {
      logger.info({ port: info.port }, "Server started");
    }
  );
}

main().catch((error: unknown) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
