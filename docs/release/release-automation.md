# Release Automation Pseudocode

1. Verify clean working tree
2. Ensure semver label present
3. Run legacy versioning check
4. Run migration safety check
5. Compute next version from bump
6. Update VERSION
7. Build, generate version manifest
8. Generate changelog
9. Sign artifacts
10. Tag and create release
