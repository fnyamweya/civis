import type { DbClient } from "@juris/foundation-db";
import type { EventEnvelope } from "../types/event-envelope.js";
import type { OutboxWriter } from "../types/interfaces.js";

export class PostgresOutboxWriter implements OutboxWriter {
  constructor(private readonly db: DbClient) {}

  async enqueue<TPayload>(envelopes: readonly EventEnvelope<TPayload>[]): Promise<void> {
    if (envelopes.length === 0) return;
    const insertText = `
      INSERT INTO outbox (
        tenant_id,
        residency,
        event_id,
        event_type,
        event_version,
        stream_id,
        stream_type,
        stream_version,
        payload,
        metadata,
        payload_hash,
        prev_event_hash,
        stream_hash,
        correlation_id,
        causation_id,
        occurred_at,
        recorded_at,
        signature,
        key_id
      ) VALUES ${envelopes
        .map(
          (_, idx) =>
            `($${idx * 19 + 1}, $${idx * 19 + 2}, $${idx * 19 + 3}, $${idx * 19 + 4}, $${idx * 19 + 5}, $${idx * 19 + 6}, $${idx * 19 + 7}, $${idx * 19 + 8}, $${idx * 19 + 9}, $${idx * 19 + 10}, $${idx * 19 + 11}, $${idx * 19 + 12}, $${idx * 19 + 13}, $${idx * 19 + 14}, $${idx * 19 + 15}, $${idx * 19 + 16}, $${idx * 19 + 17}, $${idx * 19 + 18}, $${idx * 19 + 19})`
        )
        .join(",")} 
    `;

    const values: unknown[] = [];
    for (const envelope of envelopes) {
      values.push(
        envelope.tenantId,
        envelope.residency,
        envelope.eventId,
        envelope.eventType,
        envelope.eventVersion,
        envelope.streamId,
        envelope.streamType,
        envelope.streamVersion,
        envelope.payload,
        envelope.metadata,
        envelope.payloadHash,
        envelope.prevEventHash,
        envelope.streamHash,
        envelope.correlationId,
        envelope.causationId,
        envelope.occurredAt,
        envelope.recordedAt,
        envelope.signature,
        envelope.keyId
      );
    }

    await this.db.query(insertText, values);
  }
}
