import { type Result } from "@juris/kernel/types";
import type { DbClient, TransactionProvider } from "@juris/foundation-db";
import type { EventEnvelope } from "../types/event-envelope.js";
import type { AppendToStreamCommand, EventStore, EventStoreError, ReadByTypeQuery, ReadStreamQuery, SchemaRegistry } from "../types/interfaces.js";
export declare class PostgresEventStore implements EventStore {
    private readonly db;
    private readonly registry;
    constructor(db: DbClient & TransactionProvider, registry: SchemaRegistry);
    appendToStream<TPayload>(command: AppendToStreamCommand<TPayload>): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
    readStream<TPayload>(query: ReadStreamQuery): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
    readByType<TPayload>(query: ReadByTypeQuery): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
}
//# sourceMappingURL=event-store.d.ts.map