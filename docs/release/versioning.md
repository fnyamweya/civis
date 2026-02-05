# Juris Application Versioning Architecture

## Single Source of Truth
- VERSION is the authoritative SemVer for the entire application.
- build/version.json is generated in CI and embedded into deployables.
- Runtime version reads ONLY from build/version.json.

## SemVer Rules
- MAJOR: breaking API/event/schema behavior
- MINOR: backward-compatible features
- PATCH: fixes/perf/security
- Pre-release: rc, beta
- Build metadata: +sha

## Compatibility Window
- Contracts support N and N-1 for API, events, and webhooks.

## Release Channels
- stable, rc, beta, canary

## Governance
- VERSION updated only via release automation.
- CI rejects any legacy versioning patterns.
