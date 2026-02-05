# Juris Modular Monolith Implementation Plan

1) Executive delta (what changes vs current plan)
- Rebrand to Juris and shift to legal collaboration and confidentiality as first-class goals.
- Communications and Calendar/Deadlines move into Core Legal (Phases 1–2).
- Unified Communication Center becomes canonical; SecureMessage projects into CommunicationRecord.
- Court Rules Engine added with deterministic deadline calculation and audit trail.
- Video upgraded to VideoConference domain with recordings + transcription into Document.
- AI added as governed AIOrchestrator with PII/privilege checks and human review gates.
- Search becomes hybrid (keyword + vector) and matter-scoped.
- Integration Marketplace + API Gateway + Webhooks formalized.
- Zero-trust security, field-level encryption, ethical walls enforced across modules.
- Matter Inbox timeline becomes the product primitive unifying comms, events, docs, and AI insights.

2) Final module map (bounded contexts)
- domain-matters
  - Responsibilities: matter lifecycle, participants, ethical walls, timeline anchors
  - Owned tables: matters, matter_participants, matter_roles, matter_links, matter_timeline
  - Published domain events: matter.created, matter.updated, matter.participant.added, matter.status.changed
  - Consumed events: communication.recorded, document.created, calendar.event.created, ai.insight.published, video.session.recorded

- domain-communications
  - Responsibilities: CommunicationRecord envelope, channels, threading, status, classification, AI metadata
  - Owned tables: communication_records, communication_threads, communication_participants, communication_statuses
  - Published domain events: communication.recorded, communication.updated, communication.classified
  - Consumed events: secure_message.sent, video.transcript.generated, calendar.event.created, document.created

- domain-secure-messaging
  - Responsibilities: SecureMessage, Conversation, encryption controls, retention, read receipts
  - Owned tables: secure_conversations, secure_messages, secure_message_reads, secure_message_keys
  - Published domain events: secure_message.sent, secure_message.read, secure_conversation.archived
  - Consumed events: matter.participant.added, policy.classification.updated

- domain-calendar
  - Responsibilities: CalendarEvent, scheduling, recurrence, invitations
  - Owned tables: calendar_events, calendar_attendees, calendar_locations, calendar_recurrence
  - Published domain events: calendar.event.created, calendar.event.updated, calendar.event.cancelled
  - Consumed events: matter.created, matter.participant.added

- domain-deadlines
  - Responsibilities: Deadline, court rules, deterministic calculations, audit
  - Owned tables: deadline_rules, deadline_calculations, deadlines, deadline_audits
  - Published domain events: deadline.calculated, deadline.updated
  - Consumed events: calendar.event.created, matter.updated, document.created

- domain-documents
  - Responsibilities: documents, versions, metadata, linkage to matters/communications
  - Owned tables: documents, document_versions, document_links, document_classification
  - Published domain events: document.created, document.versioned, document.classified
  - Consumed events: video.transcript.generated, ai.document.generated

- domain-video
  - Responsibilities: VideoConference, sessions, recordings, transcription
  - Owned tables: video_conferences, video_sessions, video_participants, video_recordings, video_transcripts
  - Published domain events: video.session.started, video.session.ended, video.recording.ready, video.transcript.generated
  - Consumed events: matter.participant.added, calendar.event.created

- domain-search
  - Responsibilities: hybrid indexing, retrieval, matter-scoped search
  - Owned tables: search_documents, search_embeddings, search_jobs, search_indices
  - Published domain events: search.indexed, search.index.failed
  - Consumed events: communication.recorded, document.created, video.transcript.generated, ai.insight.published

- domain-ai
  - Responsibilities: AIOrchestrator, agents, tools, governance, evaluation
  - Owned tables: ai_jobs, ai_runs, ai_agents, ai_tools, ai_evaluations, ai_policies
  - Published domain events: ai.job.created, ai.insight.published, ai.review.required
  - Consumed events: communication.recorded, document.created, search.indexed, policy.classification.updated

- domain-analytics
  - Responsibilities: metrics, dashboards, widgets
  - Owned tables: analytics_metrics, analytics_dashboards, analytics_widgets, analytics_snapshots
  - Published domain events: analytics.snapshot.created
  - Consumed events: all major domain events

- domain-integrations
  - Responsibilities: marketplace, provider configs, connection state
  - Owned tables: integrations, integration_accounts, integration_tokens, integration_mappings
  - Published domain events: integration.connected, integration.disconnected
  - Consumed events: matter.created, calendar.event.created, communication.recorded

- foundation-tenant
  - Responsibilities: tenants, org structure, RLS policies
  - Owned tables: tenants, tenant_settings
  - Published domain events: tenant.created, tenant.updated
  - Consumed events: none

- foundation-iam
  - Responsibilities: users, roles, permissions, sessions
  - Owned tables: users, roles, permissions, role_bindings, sessions
  - Published domain events: user.created, role.updated
  - Consumed events: tenant.created

- foundation-policy
  - Responsibilities: classification policy, ethical wall enforcement rules
  - Owned tables: policy_rules, policy_assignments
  - Published domain events: policy.classification.updated
  - Consumed events: matter.participant.added, document.classified

- foundation-eventing
  - Responsibilities: event store, outbox/inbox, schema registry
  - Owned tables: event_store, outbox, inbox, event_schemas
  - Published domain events: event.published (internal telemetry)
  - Consumed events: all

- foundation-audit
  - Responsibilities: immutable audit log, retention
  - Owned tables: audit_log
  - Published domain events: none
  - Consumed events: all

- foundation-crypto
  - Responsibilities: envelope encryption, key management
  - Owned tables: key_registry, key_rotations
  - Published domain events: key.rotated
  - Consumed events: policy.classification.updated

- foundation-search
  - Responsibilities: shared indexing libraries, vector store adapters
  - Owned tables: none (library)
  - Published domain events: none
  - Consumed events: none

- foundation-ai-core
  - Responsibilities: model gateways, PII/privilege detectors, redaction
  - Owned tables: ai_models, ai_guardrails
  - Published domain events: ai.guardrail.violation
  - Consumed events: ai.job.created

3) The “Collaboration Spine” implementation plan
- Matters
  - Dependencies: foundation-tenant, foundation-iam, foundation-policy, foundation-eventing, foundation-audit
  - Sequencing: first
- Communications
  - Dependencies: matters, foundation-policy, foundation-crypto
  - Sequencing: second
- Calendar/Deadlines
  - Dependencies: matters, communications, foundation-policy
  - Sequencing: third
- Documents
  - Dependencies: matters, communications, calendar
  - Sequencing: fourth
- Search
  - Dependencies: communications, documents, video, ai
  - Sequencing: fifth
- AI
  - Dependencies: search, documents, communications
  - Sequencing: sixth

4) Canonical model decisions
- Canonical vs projected
  - Canonical: CommunicationRecord
  - Projected: SecureMessage, Conversation
- Threading strategy
  - threadId required
  - inReplyTo for direct reply
  - references list for deep threading
- Attachment handling
  - Attachments are Document entities linked via document_links
  - Inline content prohibited for binary assets
- Classification & privilege workflow
  - AI flag → human confirm → enforcement
  - Enforcement actions: deny access, redact, apply ethical wall

5) Event catalog (minimum viable)
- matter.created
  - Producer: domain-matters
  - Consumers: domain-communications, domain-calendar, domain-video, domain-search, domain-ai
  - Payload fields: tenantId, matterId, createdAt, createdBy, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- communication.recorded
  - Producer: domain-communications
  - Consumers: domain-search, domain-ai, domain-matters, domain-analytics
  - Payload fields: tenantId, communicationId, matterId, channel, threadId, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- secure_message.sent
  - Producer: domain-secure-messaging
  - Consumers: domain-communications, domain-analytics
  - Payload fields: tenantId, secureMessageId, conversationId, matterId, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- calendar.event.created
  - Producer: domain-calendar
  - Consumers: domain-deadlines, domain-matters, domain-communications
  - Payload fields: tenantId, calendarEventId, matterId, startsAt, endsAt, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- deadline.calculated
  - Producer: domain-deadlines
  - Consumers: domain-communications, domain-matters, domain-analytics
  - Payload fields: tenantId, deadlineId, ruleId, dueAt, calculatedAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- document.created
  - Producer: domain-documents
  - Consumers: domain-communications, domain-search, domain-ai, domain-deadlines
  - Payload fields: tenantId, documentId, matterId, classification, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- video.transcript.generated
  - Producer: domain-video
  - Consumers: domain-documents, domain-communications, domain-search, domain-ai
  - Payload fields: tenantId, videoConferenceId, transcriptDocumentId, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- search.indexed
  - Producer: domain-search
  - Consumers: domain-ai, domain-analytics
  - Payload fields: tenantId, indexId, sourceType, sourceId, indexedAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

- ai.insight.published
  - Producer: domain-ai
  - Consumers: domain-communications, domain-matters, domain-analytics
  - Payload fields: tenantId, insightId, matterId, classification, createdAt, correlationId
  - Idempotency: eventId ULID + inbox dedupe

6) API surface v1
- REST endpoints per module (paths only)
  - domain-matters: /api/v1/matters, /api/v1/matters/{id}, /api/v1/matters/{id}/participants, /api/v1/matters/{id}/timeline
  - domain-communications: /api/v1/communications, /api/v1/communications/{id}, /api/v1/threads/{id}
  - domain-secure-messaging: /api/v1/secure/conversations, /api/v1/secure/conversations/{id}, /api/v1/secure/messages
  - domain-calendar: /api/v1/calendar/events, /api/v1/calendar/events/{id}
  - domain-deadlines: /api/v1/deadlines, /api/v1/deadlines/{id}, /api/v1/deadlines/rules
  - domain-documents: /api/v1/documents, /api/v1/documents/{id}, /api/v1/documents/{id}/versions
  - domain-video: /api/v1/video/conferences, /api/v1/video/conferences/{id}, /api/v1/video/recordings/{id}
  - domain-search: /api/v1/search, /api/v1/search/suggestions
  - domain-ai: /api/v1/ai/jobs, /api/v1/ai/insights, /api/v1/ai/reviews
  - domain-integrations: /api/v1/integrations, /api/v1/integrations/{id}, /api/v1/marketplace/providers
  - domain-analytics: /api/v1/analytics/dashboards, /api/v1/analytics/widgets, /api/v1/analytics/metrics

- Webhook events list
  - matter.created, matter.updated, matter.participant.added
  - communication.recorded, communication.classified
  - secure_message.sent, secure_message.read
  - calendar.event.created, calendar.event.updated, calendar.event.cancelled
  - deadline.calculated, deadline.updated
  - document.created, document.classified
  - video.session.started, video.recording.ready, video.transcript.generated
  - search.indexed
  - ai.insight.published, ai.review.required
  - integration.connected, integration.disconnected

- Auth scopes (read/write/admin) per resource
  - matters.read, matters.write, matters.admin
  - comms.read, comms.write, comms.admin
  - secure.read, secure.write, secure.admin
  - calendar.read, calendar.write, calendar.admin
  - deadlines.read, deadlines.write, deadlines.admin
  - documents.read, documents.write, documents.admin
  - video.read, video.write, video.admin
  - search.read
  - ai.read, ai.write, ai.admin
  - integrations.read, integrations.write, integrations.admin
  - analytics.read, analytics.admin

7) Data & consistency
- Outbox + inbox patterns
  - Each module writes to outbox in the same transaction as state changes
  - Dispatcher publishes to event bus; consumers persist inbox entries for dedupe
- RLS strategy
  - tenantId required for all tables; PostgreSQL RLS with tenantId filter
  - ethical walls enforced via policy assignments
- Encryption boundaries
  - Field-level encryption for sensitive content (secure messages, notes, AI prompts, transcripts)
  - Envelope encryption with per-tenant keys and rotation
- Audit log schema and retention categories
  - audit_log fields: id, tenantId, actor, action, resource, outcome, correlationId, occurredAt, metadata
  - retention: legal_hold (indefinite), compliance (7 years), operational (2 years), security (10 years)

8) Roadmap re-plan (phases)
- Phase 1 (Weeks 1–6): Core Legal Foundations
  - Goals: matters, tenant/iam/policy, eventing, audit
  - Deliverables: matter lifecycle, ethical walls, outbox/inbox, audit log
  - Milestone: matter creation + timeline stub

- Phase 2 (Weeks 7–12): Communications Core
  - Goals: unified communication center + secure messaging projection
  - Deliverables: CommunicationRecord, threading, status, classification workflow
  - Milestone: unified Matter Inbox (comms + matter events)

- Phase 3 (Weeks 13–18): Calendar + Deadlines
  - Goals: CalendarEvent, Court Rules Engine, deterministic deadlines
  - Deliverables: calculation service + audit
  - Milestone: deadlines visible in Matter Inbox

- Phase 4 (Weeks 19–24): Documents + Video
  - Goals: documents, VideoConference, transcription → Document
  - Deliverables: document versioning, transcript ingestion
  - Milestone: timeline includes documents + transcripts

- Phase 5 (Weeks 25–30): Search + Analytics
  - Goals: hybrid search + metrics
  - Deliverables: indexing pipelines, dashboards
  - Milestone: matter-scoped hybrid search

- Phase 6 (Weeks 31–38): AI Intelligence Layer
  - Goals: AIOrchestrator, RAG, governance gates
  - Deliverables: AI insights + human review
  - Milestone: AI insights in Matter Inbox

9) Acceptance criteria
1. Creating a matter emits matter.created and writes audit log.
2. All APIs reject requests without tenantId context.
3. RLS blocks cross-tenant reads and writes.
4. Secure message stored only in encrypted fields.
5. SecureMessage projections appear in CommunicationRecord within 60 seconds.
6. CommunicationRecord requires threadId on create.
7. inReplyTo must reference existing communication in same tenant.
8. Attachment creates Document and links via document_links.
9. Court Rules Engine produces deterministic deadlines for same inputs.
10. Deadline calculation writes audit entries.
11. Calendar event updates propagate to deadlines via events.
12. Video transcript generates Document and CommunicationRecord.
13. Search index updates within 2 minutes of document creation.
14. Hybrid search returns results only for the requesting matter.
15. AI job blocked if PII/privilege gate fails.
16. AI insights require human approval for privileged documents.
17. Webhooks replay safely with idempotency keys.
18. Outbox dispatcher guarantees at-least-once delivery.
19. Inbox dedupe prevents double projection.
20. Matter Inbox loads under 300ms for 50 timeline items.
21. Communication create API p95 under 200ms.
22. Search query p95 under 800ms with 1M documents.
23. AI inference failure does not block core workflows.
24. Backpressure prevents event storms with rate-limited dispatch.
25. Audit log is immutable and append-only.

10) Open risks + mitigations (top 10)
1. Privilege leakage via AI summarization.
   - Mitigation: strict classification gates, human approval, redaction policies.
2. Ethical wall misconfiguration.
   - Mitigation: policy tests, audit alerts, deny-by-default.
3. Search quality drift.
   - Mitigation: evaluation suite, monitoring, retraining triggers.
4. Event storms from bulk imports.
   - Mitigation: batching, rate limits, backpressure, priority queues.
5. RLS performance overhead.
   - Mitigation: tenantId indexes, query plan reviews, partitioning.
6. Outbox backlog during outages.
   - Mitigation: retry strategy, dead-letter queues, autoscaling workers.
7. Transcription errors impacting documents.
   - Mitigation: versioning, human review, confidence thresholds.
8. Integration token compromise.
   - Mitigation: vault-backed secrets, rotation, least privilege.
9. Deterministic deadline edge cases.
   - Mitigation: rules test suite, fixed clock tests, manual override with audit.
10. Compliance retention conflicts with deletion requests.
   - Mitigation: legal hold policy and retention categories.

Assumptions: jurisdictions and court rule catalogs are provided by integrations; primary UI is web; document storage uses object store with signed URLs.

11) REQUIRED: Repository & Folder Structure (non-negotiable)

A) Root structure (monorepo layout)
- packages/
- apps/
- infra/
- scripts/
- docs/

B) Domain module structure (repeatable template for each module)
- modules/domain-<name>/
  - package.json
  - tsconfig.json
  - vitest.config.ts
  - src/
    - index.ts
    - application/
    - domain/
    - infrastructure/
    - events/
    - projections/
    - api/
    - tests/

C) Foundation/shared kernel modules
- modules/foundation-tenant
- modules/foundation-eventing
- modules/foundation-audit
- modules/foundation-iam
- modules/foundation-policy
- modules/foundation-crypto
- modules/foundation-integrations
- modules/foundation-search
- modules/foundation-ai-core

D) Worker processes
- apps/worker-outbox-dispatcher
- apps/worker-projection
- apps/worker-ai-jobs
- apps/worker-ingestion
- apps/worker-webhook-delivery

E) Naming conventions
- domain-* modules
- foundation-* modules
- app-* entry points

F) Dependency rules (critical)
- Domain layer imports only shared kernel types and local module code.
- Application layer imports domain and interfaces only.
- Infrastructure implements interfaces and can import external SDKs.
- API layer imports application only.
- Cross-module communication happens via events only.
- Shared types live in foundation-* or packages/kernel.
- Forbidden: direct imports between domain modules.

G) Example module skeletons
- domain-communications
  - src/domain/communication.aggregate.ts
  - src/domain/communication.events.ts
  - src/domain/communication.errors.ts
  - src/application/record-communication.ts
  - src/infrastructure/communication.repository.ts
  - src/events/published.ts
  - src/events/consumed.ts
  - src/projections/matter-inbox.readmodel.ts
  - src/api/communications.routes.ts
  - src/tests/

- domain-calendar
  - src/domain/calendar-event.aggregate.ts
  - src/domain/calendar.events.ts
  - src/application/create-calendar-event.ts
  - src/infrastructure/calendar.repository.ts
  - src/events/published.ts
  - src/events/consumed.ts
  - src/projections/calendar.readmodel.ts
  - src/api/calendar.routes.ts
  - src/tests/

- domain-ai
  - src/domain/ai-orchestrator.aggregate.ts
  - src/domain/ai.events.ts
  - src/application/submit-ai-job.ts
  - src/infrastructure/ai.providers.ts
  - src/events/published.ts
  - src/events/consumed.ts
  - src/projections/ai-insights.readmodel.ts
  - src/api/ai.routes.ts
  - src/tests/

H) Explain WHY this structure prevents monolith decay over 3–5 years
- Strict layer separation and event-only cross-module communication prevents tight coupling.
- Independent module schemas and RLS enforce boundaries at the data layer.
- Shared kernel consolidates governance without leaking domain logic.
- Dedicated projection workers prevent read-model logic from creeping into write paths.
- Explicit naming conventions keep ownership clear and discoverable.
