# ADR-0003 — Authentication vs business authorization split

**Status**: accepted
**Context**: Spec §9 selects Better Auth with the Organization plugin _and_ "PostgreSQL business permissions"; §9.3 requires membership validation on every request/job and never trusting `orgId` from the client. Better Auth's "active organization" is client-selectable session state.
**Decision**:

- Better Auth owns identities, sessions, accounts, verification tokens, organizations, members, invitations, 2FA.
- Org roles (owner, admin, recruiter, finance, analyst) and their permission statements are defined once in `src/modules/auth/permissions.ts` with `createAccessControl` and passed to the plugin (so its own endpoints enforce them).
- All Kastoo domain services call `authorize()` in `src/modules/auth/authorize.ts`, which re-reads membership from PostgreSQL for the **target resource's org**, checks suspension/verification gates, and never uses the session's active organization as authority.
- Staff roles are a separate table/column, never an org role.
  **Consequences**: One permission vocabulary; defense in depth; RLS may be added later (spec §9.2) after pooling behaviour is verified.
