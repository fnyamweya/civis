-- Initial schema setup
-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom types
DO $$ BEGIN
    CREATE TYPE tenant_status AS ENUM ('active', 'suspended', 'pending', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

INSERT INTO schema_migrations (id)
VALUES ('20260205090000_001_initial_schema.sql')
ON CONFLICT DO NOTHING;
