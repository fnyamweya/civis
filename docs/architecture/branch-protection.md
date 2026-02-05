# Branch Protection & Approval Gates

## Required Protections

Apply these settings to the default branch (main):

- Require pull request before merging
- Require status checks to pass before merging
  - ci
  - version-check
- Require signed commits
- Require linear history
- Require branch to be up to date before merging
- Dismiss stale approvals when new commits are pushed

## CODEOWNERS Enforcement

Enable "Require review from Code Owners" for these sensitive areas:

- Migration governance: db/migrations
- Contracts and schemas: contracts
- CI/CD workflows and policies: .github/workflows, .github/policy
- API boundary enforcement: apps/api/src/server.ts, apps/api/src/middleware

## Destructive and Breaking Changes

- Destructive migrations require the db:destructive label and code owner approval.
- Breaking contract changes require a semver:major label and code owner approval.
- Releases fail if the OPA policy gate fails for the generated version manifest.

## Auditability

- All merges to main generate a version bump and tag.
- Release artifacts must include provenance attestations and signed SBOM + version manifest.
