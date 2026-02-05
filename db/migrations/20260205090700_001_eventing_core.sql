-- Eventing core tables: event_streams, event_store, outbox, dlq, projection checkpoints/idempotency
-- juris:allow-destructive

-- Event streams (append-only metadata)
CREATE TABLE IF NOT EXISTS event_streams (
    tenant_id TEXT NOT NULL,
    residency TEXT NOT NULL,
    stream_id TEXT NOT NULL,
    stream_type TEXT NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    last_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (tenant_id, stream_id, stream_type)
);

-- Add missing columns if older version exists
ALTER TABLE event_streams ADD COLUMN IF NOT EXISTS residency TEXT;
ALTER TABLE event_streams ADD COLUMN IF NOT EXISTS last_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_event_streams_tenant ON event_streams(tenant_id);
CREATE INDEX IF NOT EXISTS idx_event_streams_type ON event_streams(stream_type);

-- Event store (append-only)
CREATE TABLE IF NOT EXISTS event_store (
    event_id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    residency TEXT NOT NULL,
    stream_id TEXT NOT NULL,
    stream_type TEXT NOT NULL,
    stream_version BIGINT NOT NULL,
    event_type TEXT NOT NULL,
    event_version INT NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    correlation_id TEXT NOT NULL,
    causation_id TEXT,
    payload JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    payload_hash TEXT NOT NULL,
    prev_event_hash TEXT,
    stream_hash TEXT NOT NULL,
    signature TEXT,
    key_id TEXT,
    CONSTRAINT unique_event_store_stream_version UNIQUE (tenant_id, stream_id, stream_version)
);

CREATE INDEX IF NOT EXISTS idx_event_store_tenant ON event_store(tenant_id);
CREATE INDEX IF NOT EXISTS idx_event_store_type ON event_store(event_type);
CREATE INDEX IF NOT EXISTS idx_event_store_stream ON event_store(stream_id, stream_version);
CREATE INDEX IF NOT EXISTS idx_event_store_occurred ON event_store(occurred_at);

-- Prevent updates/deletes on event_store
CREATE OR REPLACE FUNCTION prevent_event_store_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Event store entries are immutable';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS event_store_immutable ON event_store;
CREATE TRIGGER event_store_immutable
    BEFORE UPDATE OR DELETE ON event_store
    FOR EACH ROW
    EXECUTE FUNCTION prevent_event_store_modification();

-- Outbox for at-least-once delivery
CREATE TABLE IF NOT EXISTS outbox (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    residency TEXT NOT NULL,
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    event_version INT NOT NULL,
    stream_id TEXT NOT NULL,
    stream_type TEXT NOT NULL,
    stream_version BIGINT NOT NULL,
    payload JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    payload_hash TEXT NOT NULL,
    prev_event_hash TEXT,
    stream_hash TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    causation_id TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    signature TEXT,
    key_id TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    attempt_count INT NOT NULL DEFAULT 0,
    last_error TEXT,
    locked_by TEXT,
    locked_until TIMESTAMPTZ,
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    CONSTRAINT fk_outbox_event FOREIGN KEY (event_id) REFERENCES event_store(event_id)
);

-- Ensure legacy outbox columns exist
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS residency TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS event_version INT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS stream_id TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS stream_type TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS stream_version BIGINT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS metadata JSONB;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS payload_hash TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS prev_event_hash TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS stream_hash TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS causation_id TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS occurred_at TIMESTAMPTZ;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMPTZ;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS signature TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS key_id TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS attempt_count INT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS last_error TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS locked_by TEXT;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS next_attempt_at TIMESTAMPTZ;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS processed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox(status, next_attempt_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_outbox_locked ON outbox(locked_until);
CREATE INDEX IF NOT EXISTS idx_outbox_tenant ON outbox(tenant_id);

-- Dead-letter queue
CREATE TABLE IF NOT EXISTS dlq_events (
    id TEXT PRIMARY KEY,
    outbox_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    event_version INT NOT NULL,
    stream_id TEXT NOT NULL,
    stream_type TEXT NOT NULL,
    stream_version BIGINT NOT NULL,
    payload JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    payload_hash TEXT NOT NULL,
    prev_event_hash TEXT,
    stream_hash TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    causation_id TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    signature TEXT,
    key_id TEXT,
    error TEXT NOT NULL,
    attempts INT NOT NULL,
    failed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dlq_tenant ON dlq_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_dlq_type ON dlq_events(event_type);

-- Projection idempotency and checkpoints
CREATE TABLE IF NOT EXISTS projection_idempotency (
    projection_name TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (projection_name, tenant_id, event_id)
);

CREATE TABLE IF NOT EXISTS projection_checkpoint (
    projection_name TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    last_event_id TEXT NOT NULL,
    last_stream_version BIGINT NOT NULL,
    last_occurred_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (projection_name, tenant_id)
);

INSERT INTO schema_migrations (id)
VALUES ('20260205090700_001_eventing_core.sql')
ON CONFLICT DO NOTHING;
