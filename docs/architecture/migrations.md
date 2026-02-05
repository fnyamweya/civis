# Migration Naming and Governance (Juris)

## Final Naming Specification

All database migration files **must** follow this deterministic, sortable, and auditable pattern:

```
YYYYMMDDHHMMSS_sequence_action_description.sql
```

Example:

```
20260206131522_001_add_users_table.sql
20260206132010_002_add_index_users_email.sql
20260206134055_003_backfill_user_status.sql
20260206141012_004_drop_legacy_table.sql
```

### Rules (Non-Negotiable)

1. UTC timestamp prefix: `YYYYMMDDHHMMSS`
2. Sequence number: `_001`, `_002`, `_003` (per timestamp batch)
3. Snake-case description: lowercase letters, numbers, underscores only
4. `.sql` extension
5. No spaces, no camelCase, no dashes
6. No duplicate timestamp + sequence
7. Lexicographically sortable = chronological order
8. **No renames after merge** — migrations are immutable

### Strict Regex

```
^\d{14}_[0-9]{3}_[a-z0-9_]+\.sql$
```

**Explanation:**
- `\d{14}` = UTC timestamp
- `_` literal separators
- `[0-9]{3}` = zero-padded sequence
- `[a-z0-9_]+` = snake_case description
- `\.sql` = SQL extension

## Governance & Safety

- **Immutable after merge**: edits or renames are forbidden.
- **Append-only**: new migrations must sort after the latest existing migration.
- **No subfolders** under `db/migrations/`.
- **Destructive migrations** (name starts with `drop_`, `delete_`, `remove_`, `alter_drop_`) require PR label: `db:destructive`.

## Runtime Validation

- Every migration records its ID in `schema_migrations`.
- The build version manifest captures the latest migration ID.
- The `/health/ready` endpoint verifies the database migration level matches the build’s expected migration ID.

## Tooling

### Validate Migrations

```
pnpm migrations:validate
```

Validates:
- Naming pattern
- Ordering
- Duplicate timestamp/sequence
- Sequence gaps per timestamp
- No subfolders
- No rename/modification of existing migrations
- Append-only behavior
- Destructive label enforcement (on PRs)

### Create Migration

```
pnpm migration:create "add_users_table"
```

Example output:

```
Created:
migrations/20260206131522_001_add_users_table.sql
```

## Operational Notes

- **Never edit** existing migration files. Always create a new migration.
- If destructive changes are required, apply label `db:destructive` to the PR.
- CI enforces all rules on PRs and releases.
