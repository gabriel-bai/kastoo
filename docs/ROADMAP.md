# Implementation roadmap

Vertical slices from master spec §11. Each slice ends with: migrations, tests (normal +
adversarial), docs, `pnpm verify` + integration tests green, matrix updated. A slice is not
"done" if any of its rows is behind a disabled flag without being marked `gated`.

Milestones: **Private beta** = slices 0–6 core rows tagged B. **Public V1** = all V1 rows +
release gates. **V1 gated** rows ship when their open decision is resolved.

## Slice 0 — Foundations ✅ (this iteration)

- pnpm, Next 16, strict TS, ESLint/Prettier, Tailwind 4 tokens (light/dark/system), Geist.
- next-intl fr/en (cookie locale), localized formatting helpers.
- Env validation (Zod) with environment guards (no live Stripe key outside production).
- Drizzle + `pg`, migrations, extensions migration (vector, btree_gist, citext), migrate script.
- Core libs: errors (HTTP mapping), money (minor units, decimal rates, rounding), logger (redaction), ids.
- Vitest projects (unit, integration on real PostgreSQL), Playwright smoke + a11y-ready config.
- GitHub Actions CI with PostgreSQL+pgvector service.
- Marketing landing (no invented content) + error/404 pages.
  **Gate**: clean install/build/test.

## Slice 1 — Identity (core delivered; remaining items listed below)

1. Better Auth: email/password, email verification, password reset, sessions, rate limit (DB storage), `nextCookies`.
2. Drizzle schema for Better Auth (generated via `auth generate`, reviewed) + Kastoo user profile extension (account type, locale, timezone, status).
3. Organization plugin: company workspaces, invitations (expiry), roles owner/admin/recruiter/finance/analyst via `createAccessControl`.
4. Kastoo authorization service `authorize(actor, permission, resource)`: membership re-validated from DB; staff roles separate; suspension checks.
5. Audit log + outbox tables and helpers.
6. Onboarding: talent draft profile (autosave), company workspace creation with SIREN/SIRET (checksum validation) → `pending`.
7. Verification records + admin queues (talent approval with 18+ check, company verification with manual review), reason-coded decisions.
8. Email delivery abstraction (Resend when key present; dev console transport clearly marked).
9. 2FA (TOTP) for staff and enforced before sensitive org actions.
   **Gate**: cross-tenant access denied; unverified company cannot recruit/contact; tests for each. ✅
   **Delivered**: items 1–8 (see matrix). **Remaining before Slice 1 is closed**: 2FA enrollment UI and
   owner/finance enforcement (IDN-08), reauthenticated owner transfer (IDN-06), session list/revoke and
   preferences UI (IDN-11/12), password-reset and invitation-acceptance E2E tests, nonce-based CSP (FND-13),
   dev seed (FND-14).

## Slice 2 — Discovery

Profile versions + approved snapshot, asset pipeline (R2 signed upload, quarantine, scan), intro
video (provider per OD-05), directory, filters, sort, saved searches, favorites, talent lists,
public `/talent/[slug]`, full-text search. **Gate**: only approved public data exposed.

## Slice 3 — Recruitment

Missions + roles/capacity + lifecycle, visibility, templates/duplication, applications + screening,
invitations, pipeline + private notes, negotiations/proposals (immutable revisions), auditions,
expiries (Trigger.dev), mission reporting/moderation. **Gate**: concurrency (AC-03), visibility tests.

## Slice 4 — Collaboration

Contracts + versions + acceptance evidence + fee snapshot, amendments, booking (exclusion
constraint, holds), recurrence (DST), calendars + ICS, messaging (PG + Ably), briefs/scripts/
checklists, products, samples, reschedule/cancel records. **Gate**: AC-04, AC-05.

## Slice 5 — Financial

Stripe Connect sandbox (per OD-03 ADR), funding, ledger, fee engine, webhook inbox, transfers,
payouts, reconciliation, timesheets + 72h auto-validation, disputes, refunds, chargebacks,
invoices/credit notes (gated OD-07), reviews (blind). **Gate**: AC-06–AC-09, AC-13.

## Slice 6 — Operations

Full admin (dashboard, queues, moderation, sanctions + appeals), support tickets, subscriptions,
promo codes, referrals, notification center/preferences, feature flag admin, GDPR export/deletion,
staff exceptional access, Sentry/PostHog. **Gate**: AC-17, AC-18.

## Slice 7 — Commerce

Sessions, manual/CSV metrics with provenance and versions, attribution, commissions, goals,
bonuses, dashboards, reports (PDF/CSV, scheduled). **Gate**: AC-10–AC-12.

## Slice 8 — AI

Provider abstraction, embeddings, hybrid matching, semantic search, generation features,
transcription, quotas, opt-out, evaluations. **Gate**: AC-15, AC-16.

## Slice 9 — Integrations

TikTok Shop, calendar sync, configurable automations, provider-dependent payment features —
real sandbox evidence or explicit disabled state.

## Slice 10 — Release

Security review, accessibility audit, load tests, backup/restore drill, legal approval, beta
feedback, public V1 readiness checklist.
