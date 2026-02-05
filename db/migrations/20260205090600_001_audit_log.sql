-- Global audit log - WORM (Write Once Read Many)
CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    causation_id TEXT,
    actor_type VARCHAR(50) NOT NULL, -- 'user', 'system', 'api_key'
    actor_id VARCHAR(255) NOT NULL,
    action VARCHAR(255) NOT NULL,
    resource_type VARCHAR(255) NOT NULL,
    resource_id VARCHAR(255),
    outcome VARCHAR(50) NOT NULL, -- 'success', 'failure', 'denied'
    outcome_reason TEXT,
    request_data JSONB, -- Sanitized request
    response_summary JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partition by month for performance and retention
CREATE INDEX idx_audit_log_tenant_time ON audit_log(tenant_id, occurred_at);
CREATE INDEX idx_audit_log_actor ON audit_log(actor_type, actor_id);
CREATE INDEX idx_audit_log_resource ON audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_log_correlation ON audit_log(correlation_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);

-- Prevent updates/deletes on audit log
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log entries cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_immutable
    BEFORE UPDATE OR DELETE ON audit_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_modification();

INSERT INTO schema_migrations (id)
VALUES ('20260205090600_001_audit_log.sql')
ON CONFLICT DO NOTHING;
