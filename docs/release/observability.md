# Observability Integration

## Runtime Metadata
- app.version (from build/version.json)
- git.sha
- build.id
- release.channel

## Logging
- API middleware injects appVersion, gitSha, buildId into log context.

## Tracing
- Correlation headers: x-correlation-id, x-request-id
- /version exposes headers: X-Juris-Version, X-Juris-Git-Sha, X-Juris-Build-Id
