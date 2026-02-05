# Juris Platform Architecture

## Overview

Juris is an event-driven modular monolith built for legal collaboration, confidentiality, and deterministic compliance.

## Key Principles

1. **Defense in Depth**: Multiple layers of validation and safety
2. **Event-driven**: Outbox/inbox patterns with immutable audit log
3. **Functional Core**: Pure functions for business logic, no side effects
4. **Typed Errors**: No exceptions in domain logic
5. **Immutability**: All domain objects are frozen
6. **Zero Trust**: Validate at every boundary, enforce tenant isolation

## Module Structure

```
packages/     - Shared infrastructure
modules/      - Domain modules (bounded contexts)
apps/         - Deployable applications
```

## Data Flow

```
API Request → Validation → Command → Domain Logic → Events → Persistence
                ↓                        ↓
            Rejection              Projections
```

See `/docs/architecture/decisions/` for ADRs, `/docs/architecture/juris-implementation-plan.md` for the build-ready plan, `/docs/architecture/migrations.md` for migration governance, and `/docs/architecture/branch-protection.md` for approval gates.
