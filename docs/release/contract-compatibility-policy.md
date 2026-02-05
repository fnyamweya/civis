# Contract Compatibility Policy

## Scope
- API contracts: contracts/api/openapi.yaml
- Event schemas: contracts/events/*.schema.json
- Webhooks: contracts/webhooks/*.schema.json

## Rules
- Additive changes → minor or patch
- Breaking changes → MAJOR only
- Breaking requires coexistence + deprecation strategy
- Compatibility window: N and N-1

## Enforcement
- CI diffs contracts against last tag
- CI fails if breaking changes without MAJOR bump
