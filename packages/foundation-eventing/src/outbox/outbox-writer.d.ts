import type { DbClient } from "@juris/foundation-db";
import type { EventEnvelope } from "../types/event-envelope.js";
import type { OutboxWriter } from "../types/interfaces.js";
export declare class PostgresOutboxWriter implements OutboxWriter {
    private readonly db;
    constructor(db: DbClient);
    enqueue<TPayload>(envelopes: readonly EventEnvelope<TPayload>[]): Promise<void>;
}
//# sourceMappingURL=outbox-writer.d.ts.map