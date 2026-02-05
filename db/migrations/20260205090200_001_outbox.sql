-- Transactional outbox for reliable event dispatch
CREATE TABLE IF NOT EXISTS outbox (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    event_type VARCHAR(255) NOT NULL,
    payload JSONB NOT NULL,
    tenant_id TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    retry_count INT NOT NULL DEFAULT 0,
    last_error TEXT,
    
    CONSTRAINT fk_outbox_event FOREIGN KEY (event_id) REFERENCES events(event_id)
);

CREATE INDEX idx_outbox_unprocessed ON outbox(created_at) WHERE processed_at IS NULL;
CREATE INDEX idx_outbox_tenant ON outbox(tenant_id);

INSERT INTO schema_migrations (id)
VALUES ('20260205090200_001_outbox.sql')
ON CONFLICT DO NOTHING;
