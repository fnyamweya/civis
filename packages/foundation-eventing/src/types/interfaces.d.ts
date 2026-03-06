import type { Result } from "@juris/kernel/types";
import type { EventEnvelope } from "./event-envelope.js";
export interface AppendEventInput<TPayload> {
    readonly eventType: string;
    readonly eventVersion: number;
    readonly occurredAt: string;
    readonly correlationId: string;
    readonly causationId: string | null;
    readonly payload: TPayload;
    readonly metadata?: Readonly<Record<string, unknown>>;
}
export interface AppendToStreamCommand<TPayload> {
    readonly tenantId: string;
    readonly residency: string;
    readonly streamId: string;
    readonly streamType: string;
    readonly expectedVersion: number;
    readonly events: readonly AppendEventInput<TPayload>[];
    readonly signingKey?: string;
    readonly signingKeyId?: string;
}
export type EventStoreError = {
    readonly type: "SCHEMA_VALIDATION_FAILED";
    readonly eventType: string;
    readonly details: string;
} | {
    readonly type: "CONCURRENCY_CONFLICT";
    readonly expected: number;
    readonly actual: number;
} | {
    readonly type: "STREAM_NOT_FOUND";
} | {
    readonly type: "DB_ERROR";
    readonly message: string;
};
export interface ReadStreamQuery {
    readonly tenantId: string;
    readonly streamId: string;
    readonly fromVersion?: number;
    readonly limit?: number;
}
export interface ReadByTypeQuery {
    readonly tenantId: string;
    readonly eventType: string;
    readonly fromOccurredAt?: string;
    readonly limit?: number;
}
export interface EventStore {
    appendToStream<TPayload>(command: AppendToStreamCommand<TPayload>): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
    readStream<TPayload>(query: ReadStreamQuery): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
    readByType<TPayload>(query: ReadByTypeQuery): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>>;
}
export interface OutboxWriter {
    enqueue<TPayload>(envelopes: readonly EventEnvelope<TPayload>[]): Promise<void>;
}
export interface SchemaRegistry {
    register(eventType: string, eventVersion: number, schema: object): void;
    validate<TPayload>(eventType: string, eventVersion: number, payload: TPayload): Result<TPayload, string>;
    checkCompatibility(eventType: string, newVersion: number, schema: object): Result<true, string>;
}
export interface Dispatcher {
    start(): Promise<void>;
    stop(): Promise<void>;
}
export interface ProjectionContext {
    readonly replayMode: boolean;
    readonly allowWrites: boolean;
    assertWritesAllowed(): void;
}
export interface Projection<TPayload> {
    readonly name: string;
    readonly supports: (eventType: string) => boolean;
    apply(envelope: EventEnvelope<TPayload>, context: ProjectionContext): Promise<void>;
    rebuild(context: ProjectionContext): Promise<void>;
}
export interface ProjectionRunner {
    applyEvent<TPayload>(projection: Projection<TPayload>, envelope: EventEnvelope<TPayload>): Promise<void>;
    rebuildProjection<TPayload>(projection: Projection<TPayload>, envelopes: readonly EventEnvelope<TPayload>[]): Promise<void>;
}
export interface ReplayService {
    replayStream(options: {
        tenantId: string;
        streamId: string;
        replayMode: boolean;
    }): Promise<void>;
    replayByType(options: {
        tenantId: string;
        eventType: string;
        replayMode: boolean;
    }): Promise<void>;
}
export interface EventBus {
    registerHandler<TPayload>(eventType: string, handler: (envelope: EventEnvelope<TPayload>, context: ProjectionContext) => Promise<void>, options?: {
        readonly isProjection?: boolean;
        readonly allowWrites?: boolean;
    }): void;
    publish<TPayload>(envelope: EventEnvelope<TPayload>, replayMode: boolean): Promise<void>;
}
export interface Logger {
    debug(message: string, context?: Record<string, unknown>): void;
    info(message: string, context?: Record<string, unknown>): void;
    warn(message: string, context?: Record<string, unknown>): void;
    error(message: string, context?: Record<string, unknown>): void;
}
export interface Metrics {
    incrementCounter(name: string, labels?: Record<string, string>): void;
    setGauge(name: string, value: number, labels?: Record<string, string>): void;
    observeHistogram(name: string, value: number, labels?: Record<string, string>): void;
}
//# sourceMappingURL=interfaces.d.ts.map