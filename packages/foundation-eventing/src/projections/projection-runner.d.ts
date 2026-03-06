import type { DbClient, TransactionProvider } from "@juris/foundation-db";
import type { EventEnvelope } from "../types/event-envelope.js";
import type { Logger, Metrics, Projection, ProjectionRunner } from "../types/interfaces.js";
export declare class PostgresProjectionRunner implements ProjectionRunner {
    private readonly db;
    private readonly logger;
    private readonly metrics;
    constructor(db: DbClient & TransactionProvider, logger: Logger, metrics: Metrics);
    applyEvent<TPayload>(projection: Projection<TPayload>, envelope: EventEnvelope<TPayload>): Promise<void>;
    rebuildProjection<TPayload>(projection: Projection<TPayload>, envelopes: readonly EventEnvelope<TPayload>[]): Promise<void>;
}
//# sourceMappingURL=projection-runner.d.ts.map