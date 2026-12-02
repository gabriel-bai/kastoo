# ADR-0010 — Staff role bootstrap by CLI

**Status**: accepted
**Context**: Staff roles are global and separate from org roles (§9.3). The first super admin cannot be granted through the UI, and impersonation is forbidden.
**Decision**: `pnpm staff:grant <email> <role>` (scripts/grant-staff.ts) grants a role to an existing, email-verified user and writes an audit record (actor `system`, reason `cli bootstrap`). It requires direct database credentials, so only operators with infrastructure access can run it. Staff management UI (with reason, audit and MFA) arrives in Slice 6.
**Consequences**: Staff actions are hidden (404) from non-staff and refused without MFA in staging/production.
