# Specification review — dependencies, ambiguities, risks

Review of `KASTOO_SPEC.md` v1.0 (2026-12-02). Each item has an ID referenced from
`OPEN_DECISIONS.md`, ADRs and `REQUIREMENTS_MATRIX.md`.

## 1. Critical dependency chain

```
Foundations (env, DB, i18n, tokens, CI)
 └─ Identity: users, account types, orgs, RBAC, staff roles, audit log
     ├─ Verification: talent approval (18+, human review), company KYB (SIRENE), professional status
     │   └─ Discovery: approved profile snapshots, directory, search, favorites
     │       └─ Recruitment: missions, roles/capacity, applications, proposals (immutable revisions)
     │           └─ Contracts: versions, fee snapshot ◄── fee_rules (Payments)
     │               ├─ Booking/calendar: exclusion constraints, holds, recurrence (DST)
     │               ├─ Collaboration: messaging (Ably), briefs, samples
     │               └─ Sessions + timesheets (72h auto-validation ◄── Trigger.dev)
     │                   └─ Funding/ledger/payouts ◄── Stripe Connect architecture decision
     │                       ├─ Invoices/credit notes ◄── legal: issuer, self-billing, VAT, e-invoicing
     │                       └─ Disputes/refunds/chargebacks
     │                   └─ Reviews (blind, after completion)
     │                   └─ Commerce metrics ─ attribution ─ commissions ─ ledger adjustments
     └─ Admin queues, moderation, support (needed from Slice 1 onward, not at the end)
AI (matching, search, generation) depends on: approved data, embeddings, authorization-scoped retrieval,
quotas/feature flags, evaluation sets (needs pilot data).
```

Cross-cutting prerequisites that must exist before the slices that use them:

- **Audit log + domain events/outbox** (Slice 1) — every later slice records actor/reason.
- **Asset pipeline** (R2 signed upload → quarantine → scan → available) before profile video (Slice 2).
  Malware scanning provider is **not selected** in the spec (R-07).
- **Notification service** (Resend + in-app) before invitations, proposals, timesheets.
- **Job runner** (Trigger.dev) before expiries, holds, 72h validation, reminders.
- **Fee rules + snapshot** must exist before contract acceptance (Slice 3/4 boundary), even
  though payments are Slice 5.

## 2. Ambiguities and gaps (need decision or default)

| ID   | Topic                                      | Ambiguity                                                                                                                              | Proposed default (reversible)                                                                                                                         |
| ---- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-01 | Account model                              | Can one user be both a talent and a company member?                                                                                    | Yes: one `user`, separate talent profile and org memberships; account "experience" chosen at onboarding, switchable. ADR-0006                         |
| A-02 | Company = organization                     | Spec has orgs for companies; are talents orgs?                                                                                         | Talents are individual (no org) in V1; "agencies representing talents" is V2                                                                          |
| A-03 | Professional status                        | "Valid professional status required before paid work" — which evidence (SIRET for auto-entrepreneur, URSSAF attestation de vigilance)? | Store `professional_documents` with type/expiry; paid work gate checks an approved, unexpired status record. Exact required documents → legal (OD-14) |
| A-04 | Company verification source                | "Official French business sources"                                                                                                     | INSEE SIRENE API (api.insee.fr) — needs credentials and network allowlisting; manual review fallback. OD-15                                           |
| A-05 | Instant booking                            | Requires "funding"; funding is post-contract.                                                                                          | Instant booking = auto-accept by talent; booking confirmed only after contract accepted and funding cleared                                           |
| A-06 | Mission `filled`                           | Derived from role capacity — capacity per role or per role×slot?                                                                       | Capacity per `mission_role`; slots are bookings under the contract                                                                                    |
| A-07 | Proposal acceptance creates contract draft | Who generates the contract version — platform template (none approved).                                                                | Generated from structured terms; template body flagged "not legally approved" in non-prod; production blocked by legal gate                           |
| A-08 | 72h auto-validation                        | Calendar hours or business hours? Timezone?                                                                                            | 72 elapsed hours from `submitted_at` (UTC). Configurable                                                                                              |
| A-09 | Review window                              | 14 days "pending policy review"                                                                                                        | Configurable setting, default 14 days                                                                                                                 |
| A-10 | Fee precedence                             | "contract exception > plan/volume tier > default" — volume measured how (rolling 12 months service GMV?)                               | Effective-dated rule rows with explicit priority; volume metric left configurable (OD-02)                                                             |
| A-11 | VAT                                        | Rates/regimes (franchise en base for micro-entrepreneurs, reverse charge for EU B2B)                                                   | Tax engine module with explicit regimes; values only after accountant review (OD-07)                                                                  |
| A-12 | Locale routing                             | Public routes in spec have no locale prefix                                                                                            | Cookie/Accept-Language locale without URL prefix (ADR-0005). SEO for English marketing pages is weaker — OD-12                                        |
| A-13 | "Unlisted" missions                        | Link-accessible but not authorization for private data                                                                                 | Unlisted = not indexed/listed; viewing still requires login + eligibility                                                                             |
| A-14 | Social login                               | Apple/LinkedIn "where supported"                                                                                                       | Email+password first; Google next; Apple/LinkedIn after app registration (OD-10)                                                                      |
| A-15 | MFA                                        | "MFA required for sensitive roles"                                                                                                     | Better Auth `twoFactor` (TOTP + backup codes); enforced for staff and org owner/finance before sensitive actions                                      |
| A-16 | Benchmarks                                 | Minimum cohort size unspecified                                                                                                        | k ≥ 10 placeholder, disabled until OD-11                                                                                                              |
| A-17 | Sales commission basis                     | Eligible-sales definition is per contract                                                                                              | Contract stores structured attribution terms; commissions computed only from finalized metrics                                                        |
| A-18 | Currency                                   | EUR only at launch                                                                                                                     | `currency` column everywhere with check `= 'EUR'` in V1, lifted in V3                                                                                 |
| A-19 | Commission-only                            | Requires legal clearance                                                                                                               | Feature flag `commission_only` off; server rejects                                                                                                    |
| A-20 | Talent age 18+                             | How verified?                                                                                                                          | Self-declared DOB at onboarding + KYC via Stripe at payout readiness; human reviewer check                                                            |
| A-21 | Admin "dual approval"                      | "proposed"                                                                                                                             | Implemented for refunds/manual adjustments above a configurable threshold                                                                             |
| A-22 | Phase-8 design                             | Provisional                                                                                                                            | Implement via tokens so palette/font swaps are one-file changes                                                                                       |

## 3. Implementation risks

| ID   | Risk                                                                                                                  | Severity | Mitigation                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| R-01 | Stripe Connect model (destination charges vs separate charges & transfers; holding limits; SEPA delays) not validated | High     | ADR before Slice 5; sandbox spikes; never call funds "escrow"                                                      |
| R-02 | Invoice issuer / self-billing / French e-invoicing (2026–2027 reform)                                                 | High     | Invoice module designed for issuer abstraction + numbering scopes; legal gate blocks production invoices           |
| R-03 | Independent-contractor reclassification                                                                               | High     | No platform-imposed schedules, no punitive scoring; legal review                                                   |
| R-04 | EU AI Act: matching may be "employment/access to work" high-risk                                                      | High     | AI ranking behind flag; assessment before enabling; explanations + human validation                                |
| R-05 | TikTok Shop partner access                                                                                            | Medium   | Manual/CSV path complete first; connector gated                                                                    |
| R-06 | Calendar sync (Apple has no OAuth calendar API; CalDAV + app-specific password)                                       | Medium   | ICS export first; Google/Outlook OAuth after verification                                                          |
| R-07 | Upload malware scanning provider unspecified                                                                          | Medium   | Quarantine state is mandatory; choose provider (OD-16) before Slice 2 ships                                        |
| R-08 | Booking double-booking under concurrency + DST recurrence                                                             | High     | PostgreSQL `EXCLUDE USING gist` on `tstzrange`; recurrence stored as local wall time + IANA zone; tests across DST |
| R-09 | Cross-tenant leaks (search, embeddings, Ably, signed URLs, exports)                                                   | High     | Central `authorize()`; scoped repositories; integration tests per surface                                          |
| R-10 | Webhook replay / out-of-order                                                                                         | High     | Durable inbox (unique provider event id), idempotent processors, reconciliation jobs                               |
| R-11 | Scope size: substantial V1                                                                                            | High     | Vertical slices with matrix tracking; beta milestone first                                                         |
| R-12 | External doc sites blocked in this dev environment                                                                    | Low      | Verified from official GitHub doc sources and installed packages (`TECH_VERIFICATION.md`)                          |
| R-13 | Neon extension availability (pgvector, btree_gist, citext) and EU region                                              | Medium   | Verify on first Neon project creation (OD-13)                                                                      |
| R-14 | Better Auth org plugin vs custom business permissions duplication                                                     | Medium   | Better Auth owns identity/membership tables; Kastoo `authorize()` owns business permission checks (ADR-0003)       |
| R-15 | Next.js 16 Cache Components + per-request auth/locale                                                                 | Medium   | Cache Components disabled initially (ADR-0004); revisit for marketing performance                                  |
| R-16 | Drizzle v1 is RC; docs site documents v1                                                                              | Low      | Pin 0.45.x stable; avoid v1-only APIs; plan upgrade ADR                                                            |

## 4. Spec internal tensions noted

- §2 "Registration is free" vs §5 "Pro subscription" — consistent (registration free; Pro optional).
- §4 "instant booking" vs §5 "no unfunded confirmed paid work" — resolved by A-05.
- §8 route `/talent/[slug]` (public mini-portfolio) and `/talent-app/*` (talent app) — distinct;
  `/talents` (marketing) also distinct. No collision.
- §9 "Better Auth with Organization plugin and PostgreSQL business permissions" — interpreted
  as Better Auth org/member tables + Kastoo-defined permission map (ADR-0003).
- §9.1 lists `modules/auth` and `integrations/auth` — integrations/auth holds OAuth provider
  config; modules/auth holds domain logic.
