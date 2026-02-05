-- Juris core schemas and tables (expand phase)

CREATE SCHEMA IF NOT EXISTS matters;
CREATE SCHEMA IF NOT EXISTS communications;
CREATE SCHEMA IF NOT EXISTS secure_messaging;
CREATE SCHEMA IF NOT EXISTS calendar;
CREATE SCHEMA IF NOT EXISTS deadlines;
CREATE SCHEMA IF NOT EXISTS documents;
CREATE SCHEMA IF NOT EXISTS video;
CREATE SCHEMA IF NOT EXISTS search;
CREATE SCHEMA IF NOT EXISTS ai;
CREATE SCHEMA IF NOT EXISTS integrations;
CREATE SCHEMA IF NOT EXISTS analytics;

-- Matters
CREATE TABLE IF NOT EXISTS matters.matters (
  tenant_id text NOT NULL,
  matter_id text PRIMARY KEY,
  name text NOT NULL,
  status text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS matters.matter_participants (
  tenant_id text NOT NULL,
  matter_id text NOT NULL,
  participant_id text NOT NULL,
  role text NOT NULL,
  added_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id, matter_id, participant_id)
);

-- Communications
CREATE TABLE IF NOT EXISTS communications.communication_records (
  tenant_id text NOT NULL,
  communication_id text PRIMARY KEY,
  matter_id text NOT NULL,
  channel text NOT NULL,
  thread_id text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS communications.communication_threads (
  tenant_id text NOT NULL,
  thread_id text PRIMARY KEY,
  matter_id text NOT NULL,
  created_at timestamptz NOT NULL
);

-- Secure messaging
CREATE TABLE IF NOT EXISTS secure_messaging.secure_conversations (
  tenant_id text NOT NULL,
  conversation_id text PRIMARY KEY,
  matter_id text NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS secure_messaging.secure_messages (
  tenant_id text NOT NULL,
  secure_message_id text PRIMARY KEY,
  conversation_id text NOT NULL,
  matter_id text NOT NULL,
  sent_by text NOT NULL,
  sent_at timestamptz NOT NULL
);

-- Calendar
CREATE TABLE IF NOT EXISTS calendar.calendar_events (
  tenant_id text NOT NULL,
  calendar_event_id text PRIMARY KEY,
  matter_id text NOT NULL,
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL
);

-- Deadlines
CREATE TABLE IF NOT EXISTS deadlines.deadlines (
  tenant_id text NOT NULL,
  deadline_id text PRIMARY KEY,
  rule_id text NOT NULL,
  matter_id text NOT NULL,
  due_at timestamptz NOT NULL,
  calculated_at timestamptz NOT NULL
);

-- Documents
CREATE TABLE IF NOT EXISTS documents.documents (
  tenant_id text NOT NULL,
  document_id text PRIMARY KEY,
  matter_id text NOT NULL,
  classification text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL
);

-- Video
CREATE TABLE IF NOT EXISTS video.video_conferences (
  tenant_id text NOT NULL,
  video_conference_id text PRIMARY KEY,
  matter_id text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS video.video_transcripts (
  tenant_id text NOT NULL,
  video_conference_id text NOT NULL,
  transcript_document_id text NOT NULL,
  generated_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id, video_conference_id)
);

-- Search
CREATE TABLE IF NOT EXISTS search.search_documents (
  tenant_id text NOT NULL,
  index_id text PRIMARY KEY,
  source_type text NOT NULL,
  source_id text NOT NULL,
  indexed_at timestamptz NOT NULL
);

-- AI
CREATE TABLE IF NOT EXISTS ai.ai_jobs (
  tenant_id text NOT NULL,
  ai_job_id text PRIMARY KEY,
  matter_id text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL
);

-- Integrations
CREATE TABLE IF NOT EXISTS integrations.integrations (
  tenant_id text NOT NULL,
  integration_id text PRIMARY KEY,
  provider text NOT NULL,
  status text NOT NULL,
  connected_at timestamptz NOT NULL
);

-- Analytics
CREATE TABLE IF NOT EXISTS analytics.analytics_snapshots (
  tenant_id text NOT NULL,
  snapshot_id text PRIMARY KEY,
  created_at timestamptz NOT NULL
);

INSERT INTO schema_migrations (id)
VALUES ('20260205090900_001_juris_core.sql')
ON CONFLICT DO NOTHING;
