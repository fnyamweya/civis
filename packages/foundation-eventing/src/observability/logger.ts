import type { Logger } from "../types/interfaces.js";

export class ConsoleLogger implements Logger {
  debug(message: string, context: Record<string, unknown> = {}): void {
    console.debug(JSON.stringify({ level: "debug", message, ...context }));
  }

  info(message: string, context: Record<string, unknown> = {}): void {
    console.info(JSON.stringify({ level: "info", message, ...context }));
  }

  warn(message: string, context: Record<string, unknown> = {}): void {
    console.warn(JSON.stringify({ level: "warn", message, ...context }));
  }

  error(message: string, context: Record<string, unknown> = {}): void {
    console.error(JSON.stringify({ level: "error", message, ...context }));
  }
}
