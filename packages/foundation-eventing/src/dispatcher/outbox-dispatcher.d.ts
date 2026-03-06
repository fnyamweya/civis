import type { DbClient, TransactionProvider } from "@juris/foundation-db";
import type { Dispatcher, EventBus, Logger, Metrics } from "../types/interfaces.js";
export interface OutboxDispatcherConfig {
    readonly workerId: string;
    readonly pollIntervalMs: number;
    readonly leaseMs: number;
    readonly batchSize: number;
    readonly maxAttempts: number;
}
export declare class OutboxDispatcher implements Dispatcher {
    private readonly db;
    private readonly bus;
    private readonly logger;
    private readonly metrics;
    private readonly config;
    private running;
    private timer;
    constructor(db: DbClient & TransactionProvider, bus: EventBus, logger: Logger, metrics: Metrics, config: OutboxDispatcherConfig);
    start(): Promise<void>;
    stop(): Promise<void>;
    private tick;
    private leaseBatch;
    private markProcessed;
    private handleFailure;
}
//# sourceMappingURL=outbox-dispatcher.d.ts.map