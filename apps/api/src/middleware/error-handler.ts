import type { ErrorHandler } from "hono";
import type { Logger } from "pino";
import type { AppEnv } from "../server.js";
import { BoundaryValidationError } from "@juris/kernel/validation";

export function errorHandler(logger: Logger): ErrorHandler<AppEnv> {
  return (err, c) => {
    const requestId = c.get("requestId") ?? "unknown";

    // Handle validation errors
    if (err instanceof BoundaryValidationError) {
      logger.warn({ requestId, error: err.validationError }, "Validation error");
      return c.json(
        {
          error: {
            code: err.validationError.code,
            message: err.validationError.message,
            violations: err.validationError.violations,
          },
        },
        400
      );
    }

    // Log unexpected errors
    logger.error({ requestId, error: err }, "Unhandled error");

    // Don't leak error details in production
    const isDev = process.env["NODE_ENV"] === "development";

    return c.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: isDev && err instanceof Error ? err.message : "An unexpected error occurred",
          requestId,
        },
      },
      500
    );
  };
}
