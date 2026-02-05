import pino, { type LoggerOptions } from "pino";

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal";

export function createLogger(level: LogLevel): pino.Logger {
  const transport =
    process.env["NODE_ENV"] === "development"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            ignore: "pid,hostname",
            translateTime: "HH:MM:ss",
          },
        }
      : undefined;

  const options: LoggerOptions = {
    level,
    base: {
      env: process.env["NODE_ENV"],
    },
    redact: {
      paths: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"],
      censor: "[REDACTED]",
    },
  };

  if (transport) {
    options.transport = transport;
  }

  return pino(options);
}
