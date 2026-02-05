import type { MiddlewareHandler } from "hono";
import type { Logger } from "pino";
import type { AppEnv } from "../server.js";
import { generateCorrelationId } from "@juris/kernel/types";
import { getVersionManifest } from "../config/version.js";

export function auditContext(baseLogger: Logger): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const requestId = c.get("requestId") ?? crypto.randomUUID();
    const correlationId =
      (c.req.header("x-correlation-id") as string | undefined) ?? generateCorrelationId();

    // Create child logger with request context
    const version = getVersionManifest();
    const logger = baseLogger.child({
      requestId,
      correlationId,
      method: c.req.method,
      path: c.req.path,
      env: process.env["NODE_ENV"] ?? "development",
      appVersion: version?.appVersion,
      gitSha: version?.gitSha,
      buildId: version?.buildId,
    });

    c.set("requestId", requestId);
    c.set("correlationId", correlationId);
    c.set("logger", logger);

    // Set correlation ID header for tracing
    c.header("x-correlation-id", correlationId);
    c.header("x-request-id", requestId);

    const start = Date.now();

    await next();

    const duration = Date.now() - start;
    logger.info({ status: c.res.status, duration }, "Request completed");
  };
}
