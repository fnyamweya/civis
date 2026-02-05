# ADR 001: TypeScript Hardening Strategy

## Status

Accepted

## Context

TypeScript provides compile-time type safety but types are erased at runtime. For a legal case management platform requiring high integrity, we need additional safeguards.

## Decision

We will implement defense-in-depth:

1. **Strictest TypeScript config** - All strict flags enabled
2. **Zero-tolerance ESLint rules** - No `any`, no unsafe operations
3. **Runtime validation at boundaries** - Zod schemas everywhere
4. **Branded types** - Prevent ID type confusion
5. **Result types** - No thrown exceptions in domain logic
6. **Decimal.js** - No floating-point arithmetic
7. **Deep freeze** - Immutable domain objects

## Consequences

- More verbose code
- Slower initial development
- Higher confidence in correctness
- Better auditability
