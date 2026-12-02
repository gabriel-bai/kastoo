# Architecture

Derived from master §9, §9.1. Decisions in `adr/`.

## Shape

Modular monolith on Next.js 16 App Router (TypeScript strict), deployed to Vercel (EU region
preferred), PostgreSQL (Neon) via Drizzle + `pg`. No microservices without measured need.

```
Browser ──► Next.js (RSC pages, Server Actions, /api/v1 route handlers, /api/auth)
              │            │
              │     src/modules/<domain>/service.ts   ◄─ authorize() (ADR-0003)
              │            │  repositories (Drizzle, scoped queries)
              │            ▼
              │     PostgreSQL (truth) ── outbox_events ──► Trigger.dev jobs ──► Resend / Ably / Stripe / AI
              │
              ├──► Ably (realtime transport only; DB is durable truth)
              ├──► R2 (signed direct uploads → quarantine → scan → available)
              └──► Mux | Cloudflare Stream (video, signed playback)   [OD-05]
Webhooks (Stripe, providers) ──► /api/webhooks/* ──► webhook_events inbox (unique provider id) ──► async processing
```

## Module contract (`src/modules/<domain>/`)

| File                                                                                                              | Responsibility                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `service.ts`                                                                                                      | Application service: validates input (Zod), calls `authorize()`, runs transactions, emits outbox events. The only entry point for UI/API. |
| `repository.ts`                                                                                                   | Scoped Drizzle queries; every org-owned query takes a verified org id.                                                                    |
| `validators.ts`                                                                                                   | Zod schemas shared with forms.                                                                                                            |
| `permissions.ts`                                                                                                  | Permission statements for the domain.                                                                                                     |
| `state-machine.ts`                                                                                                | Allowed transitions, guards. Pure, unit-tested.                                                                                           |
| `types.ts`                                                                                                        | Domain types.                                                                                                                             |
| `*.test.ts`                                                                                                       | Co-located unit tests; integration tests live in `tests/integration`.                                                                     |
| All module files are server-only (`import "server-only"`), except pure validators/types shared with client forms. |

## Request flow

- **Pages (RSC)** call services for reads; session obtained via `getSession()` helper (Better Auth `auth.api.getSession({ headers })`).
- **Mutations** via Server Actions calling services; return typed `Result` (ok | AppError with fieldErrors).
- **External REST** `/api/v1/*` uses the same services, Zod, cursor pagination, idempotency keys for booking/financial commands.
- **`src/proxy.ts`** only does optimistic redirects (session cookie presence) and security headers — never authorization (per Better Auth/Next guidance).

## Cross-cutting

- **Errors**: `src/lib/errors.ts` (`AppError(code)` → HTTP status, `requestId`).
- **Money**: `src/lib/money.ts` (bigint minor units, decimal string rates, banker's/half-up rounding explicit).
- **Logging**: `src/lib/logger.ts` structured JSON with key redaction.
- **Config**: `src/config/env.ts` validates env at startup; `src/config/flags.ts` feature flags.
- **i18n**: `src/i18n/request.ts` (next-intl), catalogs `messages/{fr,en}.json`.
- **Jobs**: Trigger.dev (Slice 3+) — deterministic, idempotent, observable; cancellation on state change.
- **Outbox**: rows written in the same transaction as the state change; dispatcher job delivers.
- **Observability**: Sentry (redacted), PostHog (no PII/private content, consent), metrics per §11.2.

## Environments

development (local PostgreSQL) · test (local/CI PostgreSQL) · staging · production. Separate
credentials; production PSP keys rejected outside production by env validation.

## Integrations directory (`src/integrations/`)

`stripe`, `auth` (OAuth provider config), `tiktok`, `calendars`, `storage` (R2), `video`, `ai`, `email`.
Each exposes an interface plus a real adapter; test doubles live under `tests/` only.
