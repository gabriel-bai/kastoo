# ADR-0007 — One PostgreSQL driver (`pg`) for local and Neon

**Status**: accepted
**Context**: Neon offers an HTTP/WebSocket serverless driver and standard TCP. Kastoo needs interactive transactions with isolation levels (capacity, booking, ledger) and identical behaviour in tests.
**Decision**: Use `drizzle-orm/node-postgres` with `pg.Pool` everywhere. In Vercel, connect to Neon's pooled connection string; migrations use the direct (unpooled) URL (`DATABASE_URL_UNPOOLED`).
**Consequences**: Integration tests on local PostgreSQL exercise the same driver. Connection pooling settings to be tuned in Slice 10; `@neondatabase/serverless` remains an option if cold-start latency is measured as a problem.
