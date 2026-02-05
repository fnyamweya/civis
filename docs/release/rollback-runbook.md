# Rollback Runbook

## Preconditions
- Identify target tag (vX.Y.Z)
- Verify migrations after target are reversible
- Ensure canary validation complete

## Steps
1. Trigger rollback workflow with target tag
2. Validate /version reports target version
3. Monitor error rates and latency
4. Confirm data consistency and audit logs

## Warnings
- If irreversible migrations applied, rollback requires data recovery plan
