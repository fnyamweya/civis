-- Event store tables
CREATE TABLE IF NOT EXISTS event_streams (
    stream_id TEXT PRIMARY KEY,
    stream_type VARCHAR(255) NOT NULL,
    tenant_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version BIGINT NOT NULL DEFAULT 0,
    
    CONSTRAINT unique_stream UNIQUE (stream_type, stream_id, tenant_id)
);

CREATE INDEX idx_event_streams_tenant ON event_streams(tenant_id);
CREATE INDEX idx_event_streams_type ON event_streams(stream_type);

CREATE TABLE IF NOT EXISTS events (
    event_id TEXT PRIMARY KEY,
    stream_id TEXT NOT NULL REFERENCES event_streams(stream_id),
    event_type VARCHAR(255) NOT NULL,
    event_data JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    version BIGINT NOT NULL,
    tenant_id TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    causation_id TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_stream_version UNIQUE (stream_id, version)
);

CREATE INDEX idx_events_stream ON events(stream_id, version);
CREATE INDEX idx_events_type ON events(event_type);
CREATE INDEX idx_events_tenant ON events(tenant_id);
CREATE INDEX idx_events_correlation ON events(correlation_id);
CREATE INDEX idx_events_occurred ON events(occurred_at);
CREATE INDEX idx_events_recorded ON events(recorded_at);

INSERT INTO schema_migrations (id)
VALUES ('20260205090100_001_event_store.sql')
ON CONFLICT DO NOTHING;
