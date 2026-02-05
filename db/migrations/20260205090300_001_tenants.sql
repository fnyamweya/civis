-- Tenants read model
CREATE TABLE IF NOT EXISTS tenants (
    id TEXT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    status tenant_status NOT NULL DEFAULT 'pending',
    settings JSONB NOT NULL DEFAULT '{}',
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    suspended_at TIMESTAMPTZ,
    suspension_reason TEXT,
    version BIGINT NOT NULL DEFAULT 1
);

CREATE INDEX idx_tenants_status ON tenants(status);
CREATE INDEX idx_tenants_slug ON tenants(slug);

INSERT INTO schema_migrations (id)
VALUES ('20260205090300_001_tenants.sql')
ON CONFLICT DO NOTHING;
