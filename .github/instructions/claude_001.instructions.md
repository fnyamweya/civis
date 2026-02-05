---
applyTo: '**'
---
Provide Juris platform context and coding guidelines that AI should follow when generating code, answering questions, or reviewing changes.

> **CRITICAL**: Juris is a legal case management and communications platform. Correctness, auditability, and security are mandatory.

## Project Overview

Juris is a modular monolith built with TypeScript. It manages matters, communications, documents, deadlines, integrations, and audit trails for legal workflows.

### Core Principles

1. **Defense in Depth** - Multiple layers of validation and safety
2. **Event Sourcing** - Complete audit trail of all state changes
3. **Functional Core** - Pure functions for business logic, no side effects
4. **Typed Errors** - No exceptions in domain logic, use `Result<T, E>`
5. **Immutability** - All domain objects are frozen after creation
6. **Zero Trust** - Validate at every boundary, even internal ones

## Architecture

```
packages/     → Shared infrastructure (kernel, contracts, event-sourcing)
modules/      → Domain modules (bounded contexts)
apps/         → Deployable applications (api, worker, cli)
```

### Domain Focus

- Matters, communications, documents, deadlines, integrations, analytics, audit
- No election or campaign domain logic is permitted