-- Schema migrations tracking
CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (id)
VALUES ('20260205085900_001_schema_migrations.sql')
ON CONFLICT DO NOTHING;
