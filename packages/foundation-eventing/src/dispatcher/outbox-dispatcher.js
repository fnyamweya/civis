export class OutboxDispatcher {
    db;
    bus;
    logger;
    metrics;
    config;
    running = false;
    timer = null;
    constructor(db, bus, logger, metrics, config) {
        this.db = db;
        this.bus = bus;
        this.logger = logger;
        this.metrics = metrics;
        this.config = config;
    }
    async start() {
        if (this.running)
            return;
        this.running = true;
        await this.tick();
        this.timer = setInterval(() => {
            void this.tick();
        }, this.config.pollIntervalMs);
    }
    async stop() {
        this.running = false;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    async tick() {
        if (!this.running)
            return;
        const start = Date.now();
        const rows = await this.leaseBatch();
        if (rows.length === 0) {
            return;
        }
        for (const row of rows) {
            const envelope = mapOutbox(row);
            try {
                await this.bus.publish(envelope, false);
                await this.markProcessed(row.id);
                this.metrics.incrementCounter("outbox.processed");
            }
            catch (error) {
                const nextAttempt = row.attempt_count + 1;
                await this.handleFailure(row, error, nextAttempt);
            }
        }
        this.metrics.observeHistogram("outbox.batch.ms", Date.now() - start);
    }
    async leaseBatch() {
        const now = new Date().toISOString();
        const leaseUntil = new Date(Date.now() + this.config.leaseMs).toISOString();
        return await this.db.withTransaction(async (tx) => {
            const select = await tx.query(`
        SELECT * FROM outbox
        WHERE status = 'pending'
          AND (locked_until IS NULL OR locked_until < $1)
          AND next_attempt_at <= $1
        ORDER BY created_at ASC
        LIMIT $2
        FOR UPDATE SKIP LOCKED
        `, [now, this.config.batchSize]);
            if (select.rowCount === 0)
                return [];
            const ids = select.rows.map((row) => row.id);
            await tx.query(`
        UPDATE outbox
        SET locked_by = $1, locked_until = $2
        WHERE id = ANY($3)
        `, [this.config.workerId, leaseUntil, ids]);
            return select.rows;
        });
    }
    async markProcessed(outboxId) {
        await this.db.query(`
      UPDATE outbox
      SET status = 'processed', processed_at = NOW(), locked_by = NULL, locked_until = NULL
      WHERE id = $1
      `, [outboxId]);
    }
    async handleFailure(row, error, attempt) {
        const errorMessage = error instanceof Error ? error.message : "unknown";
        if (attempt >= this.config.maxAttempts) {
            await this.db.query(`
        INSERT INTO dlq_events (
          outbox_id, tenant_id, event_type, event_version, stream_id, stream_type, stream_version,
          payload, metadata, payload_hash, prev_event_hash, stream_hash, correlation_id, causation_id,
          occurred_at, recorded_at, signature, key_id, error, attempts, failed_at
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,NOW()
        )
        `, [
                row.id,
                row.tenant_id,
                row.event_type,
                row.event_version,
                row.stream_id,
                row.stream_type,
                row.stream_version,
                row.payload,
                row.metadata,
                row.payload_hash,
                row.prev_event_hash,
                row.stream_hash,
                row.correlation_id,
                row.causation_id,
                row.occurred_at,
                row.recorded_at,
                row.signature,
                row.key_id,
                errorMessage,
                attempt,
            ]);
            await this.db.query(`
        UPDATE outbox
        SET status = 'dlq', processed_at = NOW(), locked_by = NULL, locked_until = NULL, last_error = $2, attempt_count = $3
        WHERE id = $1
        `, [row.id, errorMessage, attempt]);
            this.metrics.incrementCounter("outbox.dlq");
            return;
        }
        const backoffMs = Math.min(60000, Math.pow(2, attempt) * 1000);
        const nextAttemptAt = new Date(Date.now() + backoffMs).toISOString();
        await this.db.query(`
      UPDATE outbox
      SET attempt_count = $2, last_error = $3, locked_by = NULL, locked_until = NULL, next_attempt_at = $4
      WHERE id = $1
      `, [row.id, attempt, errorMessage, nextAttemptAt]);
        this.metrics.incrementCounter("outbox.retry");
        this.logger.warn("Outbox delivery failed", {
            outboxId: row.id,
            eventType: row.event_type,
            attempt,
            error: errorMessage,
        });
    }
}
function mapOutbox(row) {
    return {
        eventId: row.event_id,
        tenantId: row.tenant_id,
        residency: row.residency,
        streamId: row.stream_id,
        streamType: row.stream_type,
        streamVersion: row.stream_version,
        eventType: row.event_type,
        eventVersion: row.event_version,
        occurredAt: row.occurred_at,
        recordedAt: row.recorded_at,
        correlationId: row.correlation_id,
        causationId: row.causation_id,
        payload: row.payload,
        metadata: row.metadata,
        payloadHash: row.payload_hash,
        prevEventHash: row.prev_event_hash,
        streamHash: row.stream_hash,
        signature: row.signature,
        keyId: row.key_id,
    };
}
//# sourceMappingURL=outbox-dispatcher.js.map