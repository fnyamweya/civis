import { ConsoleLogger } from "@juris/foundation-eventing";

const logger = new ConsoleLogger();
logger.info({ worker: "ingestion" }, "Worker booted");
