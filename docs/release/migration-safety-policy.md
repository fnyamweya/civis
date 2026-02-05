# Migration Safety Policy

## Strategy
- Expand/contract migrations only.
- Destructive changes gated behind feature flags and approvals.

## Rules
- No DROP/TRUNCATE in normal migrations.
- Backfills must be idempotent.
- Destructive steps require explicit approval and rollback plan.

## Enforcement
- CI runs migration safety checks.
- /version exposes current migration level.
