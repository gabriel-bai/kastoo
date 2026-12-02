# ADR-0002 — Version pinning: TypeScript 5.9, Drizzle 0.45 stable

**Status**: accepted
**Context**: npm `latest` is TypeScript 7.0 (native compiler) and Drizzle publishes v1 as RC while its docs site documents v1. `create-next-app@16.5.0` scaffolds `typescript@^5`; typescript-eslint resolves 5.9.
**Decision**: Pin TypeScript `^5.9`, `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, `better-auth@1.7.29` (+ matching adapter/CLI), `next@16.5.0`. Avoid v1-only Drizzle APIs (relations v2, codecs, new migration folder layout).
**Consequences**: Stable toolchain. Planned follow-ups: evaluate TS 7 once Next/typescript-eslint support it; upgrade to Drizzle v1 when stable using `drizzle-kit up`.
