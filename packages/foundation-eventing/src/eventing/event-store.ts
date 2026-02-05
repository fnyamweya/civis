import { Err, Ok, type Result } from "@juris/kernel/types";
import { randomUUID } from "node:crypto";
import type { DbClient, TransactionProvider, Transaction } from "@juris/foundation-db";
import type { JsonValue } from "@juris/foundation-crypto";
import { signEd25519 } from "@juris/foundation-crypto";
import { computePayloadHash, computeStreamHash } from "./hash-chain.js";
import type { EventEnvelope } from "../types/event-envelope.js";
import type {
  AppendEventInput,
  AppendToStreamCommand,
  EventStore,
  EventStoreError,
  ReadByTypeQuery,
  ReadStreamQuery,
  SchemaRegistry,
} from "../types/interfaces.js";
import { PostgresOutboxWriter } from "../outbox/outbox-writer.js";

interface StoredEventRow {
  event_id: string;
  tenant_id: string;
  residency: string;
  stream_id: string;
  stream_type: string;
  stream_version: number;
  event_type: string;
  event_version: number;
  occurred_at: string;
  recorded_at: string;
  correlation_id: string;
  causation_id: string | null;
  payload: JsonValue;
  metadata: Record<string, unknown>;
  payload_hash: string;
  prev_event_hash: string | null;
  stream_hash: string;
  signature: string | null;
  key_id: string | null;
}

export class PostgresEventStore implements EventStore {
  constructor(
    private readonly db: DbClient & TransactionProvider,
    private readonly registry: SchemaRegistry
  ) {}

  async appendToStream<TPayload>(
    command: AppendToStreamCommand<TPayload>
  ): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>> {
    try {
      const envelopes = await this.db.withTransaction(async (tx: Transaction) => {
        return await appendWithinTransaction(command, tx, this.registry);
      });

      return Ok(envelopes as readonly EventEnvelope<TPayload>[]);
    } catch (error) {
      if (error instanceof EventStoreFailure) {
        return Err(error.error);
      }
      return Err({ type: "DB_ERROR", message: error instanceof Error ? error.message : "unknown" });
    }
  }

  async readStream<TPayload>(
    query: ReadStreamQuery
  ): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>> {
    try {
      const result = await this.db.query<StoredEventRow>(
        `
        SELECT * FROM event_store
        WHERE tenant_id = $1 AND stream_id = $2
        AND stream_version >= $3
        ORDER BY stream_version ASC
        LIMIT $4
      `,
        [query.tenantId, query.streamId, query.fromVersion ?? 1, query.limit ?? 1000]
      );

      return Ok(result.rows.map((row: StoredEventRow) => mapRow(row)) as readonly EventEnvelope<TPayload>[]);
    } catch (error) {
      return Err({ type: "DB_ERROR", message: error instanceof Error ? error.message : "unknown" });
    }
  }

  async readByType<TPayload>(
    query: ReadByTypeQuery
  ): Promise<Result<readonly EventEnvelope<TPayload>[], EventStoreError>> {
    try {
      const result = await this.db.query<StoredEventRow>(
        `
        SELECT * FROM event_store
        WHERE tenant_id = $1 AND event_type = $2
        AND occurred_at >= $3
        ORDER BY occurred_at ASC
        LIMIT $4
      `,
        [query.tenantId, query.eventType, query.fromOccurredAt ?? "1970-01-01T00:00:00Z", query.limit ?? 1000]
      );

      return Ok(result.rows.map((row: StoredEventRow) => mapRow(row)) as readonly EventEnvelope<TPayload>[]);
    } catch (error) {
      return Err({ type: "DB_ERROR", message: error instanceof Error ? error.message : "unknown" });
    }
  }
}

class EventStoreFailure extends Error {
  constructor(public readonly error: EventStoreError) {
    super(error.type);
    this.name = "EventStoreFailure";
  }
}

async function appendWithinTransaction<TPayload>(
  command: AppendToStreamCommand<TPayload>,
  tx: Transaction,
  registry: SchemaRegistry
): Promise<readonly EventEnvelope<TPayload>[]> {
  const envelopes: EventEnvelope<TPayload>[] = [];
  const eventsToAppend = command.events as readonly AppendEventInput<JsonValue>[];

  await tx.query(
    "INSERT INTO event_streams (tenant_id, residency, stream_id, stream_type, version, last_hash) VALUES ($1, $2, $3, $4, 0, NULL) ON CONFLICT DO NOTHING",
    [command.tenantId, command.residency, command.streamId, command.streamType]
  );

  const streamRow = await tx.query<{ version: number; last_hash: string | null }>(
    "SELECT version, last_hash FROM event_streams WHERE tenant_id = $1 AND stream_id = $2 AND stream_type = $3 FOR UPDATE",
    [command.tenantId, command.streamId, command.streamType]
  );

  const currentVersion = streamRow.rows[0]?.version ?? 0;
  const lastHash = streamRow.rows[0]?.last_hash ?? null;

  if (command.expectedVersion !== currentVersion) {
    throw new EventStoreFailure({
      type: "CONCURRENCY_CONFLICT",
      expected: command.expectedVersion,
      actual: currentVersion,
    });
  }

  let prevHash = lastHash;
  let nextVersion = currentVersion;

  for (const event of eventsToAppend) {
    const validation = registry.validate(event.eventType, event.eventVersion, event.payload);
    if (!validation.ok) {
      throw new EventStoreFailure({
        type: "SCHEMA_VALIDATION_FAILED",
        eventType: event.eventType,
        details: validation.error,
      });
    }

    const payloadHash = computePayloadHash(event.payload);
    const streamHash = computeStreamHash(
      {
        payload: event.payload,
        prevEventHash: prevHash,
        streamId: command.streamId,
        streamType: command.streamType,
        eventType: event.eventType,
        eventVersion: event.eventVersion,
        occurredAt: event.occurredAt,
        correlationId: event.correlationId,
        causationId: event.causationId,
      },
      payloadHash
    );

    const signature = command.signingKey ? signEd25519(streamHash, command.signingKey) : null;

    nextVersion += 1;
    const envelope: EventEnvelope<TPayload> = {
      eventId: randomUUID() as unknown as EventEnvelope<TPayload>["eventId"],
      tenantId: command.tenantId as unknown as EventEnvelope<TPayload>["tenantId"],
      residency: command.residency,
      streamId: command.streamId,
      streamType: command.streamType,
      streamVersion: nextVersion,
      eventType: event.eventType,
      eventVersion: event.eventVersion,
      occurredAt: event.occurredAt,
      recordedAt: new Date().toISOString(),
      correlationId: event.correlationId as unknown as EventEnvelope<TPayload>["correlationId"],
      causationId: event.causationId as unknown as EventEnvelope<TPayload>["causationId"],
      payload: event.payload as unknown as TPayload,
      metadata: event.metadata ?? {},
      payloadHash,
      prevEventHash: prevHash,
      streamHash,
      signature,
      keyId: command.signingKeyId ?? null,
    };

    envelopes.push(envelope);
    prevHash = streamHash;
  }

  const outboxWriter = new PostgresOutboxWriter(tx);

  for (const envelope of envelopes) {
    await tx.query(
      `
        INSERT INTO event_store (
          tenant_id, residency, event_id, stream_id, stream_type, stream_version,
          event_type, event_version, occurred_at, recorded_at, correlation_id,
          causation_id, payload, metadata, payload_hash, prev_event_hash, stream_hash,
          signature, key_id
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19
        )
      `,
      [
        envelope.tenantId,
        envelope.residency,
        envelope.eventId,
        envelope.streamId,
        envelope.streamType,
        envelope.streamVersion,
        envelope.eventType,
        envelope.eventVersion,
        envelope.occurredAt,
        envelope.recordedAt,
        envelope.correlationId,
        envelope.causationId,
        envelope.payload,
        envelope.metadata,
        envelope.payloadHash,
        envelope.prevEventHash,
        envelope.streamHash,
        envelope.signature,
        envelope.keyId,
      ]
    );
  }

  await tx.query(
    "UPDATE event_streams SET version = $1, last_hash = $2 WHERE tenant_id = $3 AND stream_id = $4 AND stream_type = $5",
    [nextVersion, prevHash, command.tenantId, command.streamId, command.streamType]
  );

  await outboxWriter.enqueue(envelopes);

  return envelopes;
}

function mapRow<TPayload>(row: StoredEventRow): EventEnvelope<TPayload> {
  return {
    eventId: row.event_id as EventEnvelope<TPayload>["eventId"],
    tenantId: row.tenant_id as EventEnvelope<TPayload>["tenantId"],
    residency: row.residency,
    streamId: row.stream_id,
    streamType: row.stream_type,
    streamVersion: row.stream_version,
    eventType: row.event_type,
    eventVersion: row.event_version,
    occurredAt: row.occurred_at,
    recordedAt: row.recorded_at,
    correlationId: row.correlation_id as EventEnvelope<TPayload>["correlationId"],
    causationId: row.causation_id as EventEnvelope<TPayload>["causationId"],
    payload: row.payload as unknown as TPayload,
    metadata: row.metadata,
    payloadHash: row.payload_hash,
    prevEventHash: row.prev_event_hash,
    streamHash: row.stream_hash,
    signature: row.signature,
    keyId: row.key_id,
  };
}
