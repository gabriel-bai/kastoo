# Testing strategy

Derived from master §11.2. Never claim tests passed if not executed. Synthetic data only.

| Layer             | Tool                                                                        | Scope                                                                                                                              | Command                 |
| ----------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Unit              | Vitest (`unit` project, node env)                                           | pricing/rounding, attribution, permissions, state transitions, recurrence, scoring, KPI denominators, validators                   | `pnpm test`             |
| Integration       | Vitest (`integration` project) on **real PostgreSQL** (`DATABASE_URL_TEST`) | constraints, transactions, migrations, inbox/outbox, auth, scoped queries, tenant isolation                                        | `pnpm test:integration` |
| E2E               | Playwright (Chromium)                                                       | registration flows, approval, mission-to-payment, recurring, dispute/refund, analytics import, admin moderation, mobile + keyboard | `pnpm test:e2e`         |
| Accessibility     | axe via Playwright (planned) + manual keyboard/screen-reader review         |                                                                                                                                    |                         |
| Visual regression | Playwright screenshots (planned)                                            | components and key pages                                                                                                           |                         |
| Stripe            | Stripe test mode                                                            | failures, async methods, webhook retries, Connect flows                                                                            | Slice 5                 |
| AI evals          | curated sets                                                                | injection, factuality, relevance, cold start, fairness                                                                             | Slice 8                 |
| Load              | k6 or Artillery (to decide)                                                 | search, message pagination, concurrent booking/payment                                                                             | Slice 10                |

## Integration DB lifecycle

`tests/integration/setup/global-setup.ts` drops and recreates the test schema, runs all migrations,
and each test file cleans its own rows (or runs inside a rolled-back transaction where possible).
Requires PostgreSQL 16 with `vector`, `btree_gist`, `citext` (CI uses `pgvector/pgvector:pg16`).

## Required adversarial tests per feature

Cross-tenant ID access (404), missing permission (403), invalid transition (409), concurrency race,
replay/idempotency, missing data → null, unverified actor → 422.

## Operations (master §11.2)

Monitor error rate, p95 latency, queue age, webhook lag, failed jobs, reconciliation differences,
upload failures, AI cost and provider limits. Runbooks: incidents, compromised accounts, payment
mismatch, provider outage, restore, privacy requests. RPO/RTO documented after backup verification.
