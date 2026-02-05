import type { DbClient, TransactionProvider, Transaction } from "@juris/foundation-db";
import type { EventEnvelope } from "../types/event-envelope.js";
import type { Logger, Metrics, Projection, ProjectionRunner, ProjectionContext } from "../types/interfaces.js";
import { DefaultProjectionContext } from "../event-bus/context.js";

export class PostgresProjectionRunner implements ProjectionRunner {
  constructor(
    private readonly db: DbClient & TransactionProvider,
    private readonly logger: Logger,
    private readonly metrics: Metrics
  ) {}

  async applyEvent<TPayload>(projection: Projection<TPayload>, envelope: EventEnvelope<TPayload>): Promise<void> {
    await this.db.withTransaction(async (tx: Transaction) => {
      await applyWithIdempotency(projection, envelope, tx, this.logger, this.metrics);
    });
  }

  async rebuildProjection<TPayload>(
    projection: Projection<TPayload>,
    envelopes: readonly EventEnvelope<TPayload>[]
  ): Promise<void> {
    await this.db.withTransaction(async (tx: Transaction) => {
      await tx.query("DELETE FROM projection_idempotency WHERE projection_name = $1", [projection.name]);
      await tx.query("DELETE FROM projection_checkpoint WHERE projection_name = $1", [projection.name]);
    });

    const context = new DefaultProjectionContext(true, true);
    await projection.rebuild(context);

    for (const envelope of envelopes) {
      await this.db.withTransaction(async (tx: Transaction) => {
        await applyWithIdempotency(projection, envelope, tx, this.logger, this.metrics, true);
      });
    }
  }
}

async function applyWithIdempotency<TPayload>(
  projection: Projection<TPayload>,
  envelope: EventEnvelope<TPayload>,
  tx: Transaction,
  logger: Logger,
  metrics: Metrics,
  replayMode: boolean = false
): Promise<void> {
  const idempotency = await tx.query(
    `
      INSERT INTO projection_idempotency (projection_name, tenant_id, event_id)
      VALUES ($1, $2, $3)
      ON CONFLICT DO NOTHING
    `,
    [projection.name, envelope.tenantId, envelope.eventId]
  );

  if (idempotency.rowCount === 0) {
    metrics.incrementCounter("projection.idempotent_skip", { projection: projection.name });
    return;
  }

  const context: ProjectionContext = new DefaultProjectionContext(replayMode, true);

  await projection.apply(envelope, context);

  await tx.query(
    `
      INSERT INTO projection_checkpoint (projection_name, tenant_id, last_event_id, last_stream_version, last_occurred_at)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (projection_name, tenant_id)
      DO UPDATE SET last_event_id = EXCLUDED.last_event_id,
        last_stream_version = EXCLUDED.last_stream_version,
        last_occurred_at = EXCLUDED.last_occurred_at,
        updated_at = NOW()
    `,
    [
      projection.name,
      envelope.tenantId,
      envelope.eventId,
      envelope.streamVersion,
      envelope.occurredAt,
    ]
  );

  metrics.incrementCounter("projection.applied", { projection: projection.name });
  logger.debug("Projection applied", {
    projection: projection.name,
    eventType: envelope.eventType,
    eventId: envelope.eventId,
  });
}
