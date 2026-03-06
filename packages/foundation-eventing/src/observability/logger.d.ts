import type { Logger } from "../types/interfaces.js";
export declare class ConsoleLogger implements Logger {
    debug(message: string, context?: Record<string, unknown>): void;
    info(message: string, context?: Record<string, unknown>): void;
    warn(message: string, context?: Record<string, unknown>): void;
    error(message: string, context?: Record<string, unknown>): void;
}
//# sourceMappingURL=logger.d.ts.map