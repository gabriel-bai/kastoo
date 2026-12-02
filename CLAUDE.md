# CLAUDE.md — Kastoo operating rules

Kastoo is a self-service B2B marketplace connecting brands with professional live-commerce
presenters (France first, EU next). **`docs/KASTOO_SPEC.md` is the master authority.** The
specialized docs in `docs/` derive from it; when they disagree, the master wins and the
discrepancy is fixed with an ADR (`docs/adr/`).

## Before any task

1. Read the relevant docs: `docs/REQUIREMENTS_MATRIX.md` (what to build and its status),
   `docs/ROADMAP.md` (slice order), and the domain doc (`BUSINESS_RULES`, `PAYMENTS`, etc.).
2. Inspect the existing code. Next.js 16 differs from older training data: read
   `node_modules/next/dist/docs/` before using a Next API (see `AGENTS.md`).
3. Identify dependencies and acceptance criteria; propose a short plan.
4. Implement the **smallest complete vertical slice** (schema + migration + service +
   authorization + UI states + tests + docs).
5. Run `pnpm verify` (lint, typecheck, unit tests, build) and `pnpm test:integration`
   (needs local PostgreSQL). Report actual results. Never claim tests passed if not executed.
6. Update `docs/REQUIREMENTS_MATRIX.md` statuses and add an ADR for any decision.

## Non-negotiables

- Target is a **substantial V1**, not an MVP. Never silently drop or downgrade a requirement;
  deferrals are explicit rows in the matrix with founder approval.
- **No fake functionality**: no dead buttons, placeholder success, fake charts, invented
  metrics/testimonials, invented endpoints or credentials. Unavailable features are clearly
  labelled as unavailable or hidden behind a disabled feature flag.
- **Authorization is server-side**, in domain services. Never trust `orgId`/role from the
  client. Every query on org-owned data is scoped. UI never writes to the DB directly.
- **Money**: integer minor units (`bigint`) + ISO currency; rates as `numeric`/decimal strings;
  explicit rounding; computed server-side; never floats; never LLM-computed.
- **Ledger** entries are immutable and balanced; corrections via reversal/adjustment.
  Financial and booking commands require idempotency keys. Never pay twice on replay.
- **Accepted contracts, proposal revisions, fee snapshots, metric versions, reviews after
  reveal** are immutable. Amendments create new versions requiring re-acceptance.
- **State machines** are enforced server-side (`src/modules/*/state-machine.ts`); invalid
  transitions return a conflict (409) / invalid state (422), and history records actor+reason.
- **Concurrency**: use DB constraints (unique, exclusion, check) and transactions, not UI checks.
- **Privacy**: never expose contact details, identity documents, private notes, or
  confidential performance data publicly. Missing metrics are `null`, not zero.
- **AI** never hires/rejects, sends messages, accepts contracts, authorizes payments or does
  financial math autonomously. Retrieval is scoped to authorized data before ranking.
- **Secrets** never committed. Env is validated at startup (`src/config/env.ts`). Preview
  deployments never use production PSP keys. Test doubles only in tests/dev, clearly marked.
- Ask the founder before irreversible external actions, live payments, destructive data
  changes, or publishing legal policies. No legal template is approved.

## Stack (verified versions: `docs/TECH_VERIFICATION.md`)

Next.js 16 App Router (`src/proxy.ts`, not middleware) · TypeScript strict · React 19 ·
Tailwind 4 · shadcn-pattern components on `radix-ui` · next-intl (fr default, en) ·
Drizzle ORM 0.45 + `pg` · PostgreSQL 16 (Neon in cloud; pgvector, btree_gist, citext) ·
Better Auth 1.7 + Organization plugin + `@better-auth/drizzle-adapter` · Zod 4 · Vitest ·
Playwright · pnpm. Planned per slice: Stripe Connect, Cloudflare R2, Mux/Cloudflare Stream
(open), Trigger.dev, Ably, Resend + React Email, Vercel AI SDK, PostHog, Sentry.

## Layout

```
src/app/(marketing|auth|onboarding|company|talent|admin)/   route groups (no URL prefix)
src/app/api/                                                route handlers (/api/auth, /api/v1)
src/modules/<domain>/   service.ts, repository.ts, validators.ts, permissions.ts,
                        state-machine.ts, types.ts, *.test.ts  (server-only)
src/db/schema/          Drizzle schema per domain; migrations in src/db/migrations
src/components/{ui,shared,layouts,marketing}/
src/lib/                cross-cutting helpers (money, errors, ids, result, logger)
src/config/             env validation, feature flags
src/i18n/ + messages/   next-intl config and fr/en catalogs
tests/{unit,integration,e2e}/
```

## Commands

```
pnpm dev | build | lint | typecheck | test | test:integration | test:e2e | verify
pnpm db:generate | db:migrate | db:check | db:seed      (local DB: see README)
```

## Conventions

- Conventional Commits. Strict TS; no `any` without justification. Zod at every boundary.
- Server modules start with `import "server-only"`.
- Errors via `src/lib/errors.ts` (`AppError` codes map to 400/401/403/404/409/422/429/503).
- Every mutation UI has pending/success/error states; destructive actions confirm.
- Copy in `messages/{fr,en}.json`; French talent copy uses _tutoiement_, company copy
  _vouvoiement_ (provisional, see OPEN_DECISIONS).
