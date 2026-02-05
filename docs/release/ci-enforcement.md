# CI Enforcement Rules

- Reject legacy versioning (no git describe, no package.json version usage).
- Require semver label on PRs.
- Block contract changes without proper bump.
- Run migration safety checks.
- Generate SBOM and scan dependencies.
