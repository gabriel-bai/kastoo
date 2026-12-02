# UX flows and information architecture

Derived from master §8. Route groups are organizational (`(marketing)`, `(auth)`, …) and do not
appear in URLs.

## Public

`/` landing · `/brands` · `/talents` · `/discover` · `/talent/[slug]` (public mini-portfolio) ·
`/pricing` · `/how-it-works` · `/about` · `/blog` · `/help` · `/contact` · `/legal/*` ·
`/sign-in` · `/sign-up`.
Landing sections: editorial hero, dual brand/talent CTA, talent discovery (real approved profiles
only — hidden until data exists), workflow explanation, platform compatibility, trust, transparent
pricing (shows real configured fees only; until OD-02 resolves: "pricing to be announced", no invented
numbers), FAQ. No invented testimonials or metrics.

## Onboarding (`(onboarding)`)

Progressive, saved, resumable. Sign-up chooses experience (talent | company).

- **Talent**: identity basics + DOB → profile content (bio, languages, location, specialties,
  platforms, rates, equipment) → intro video → portfolio → professional status → preview → submit.
  Status banner shows verification state and actionable reviewer feedback.
- **Company**: create workspace (name, slug) → legal entity (SIREN/SIRET) → profile → invite team →
  verification pending state explaining what is blocked until verified.

## Company app `/company/[orgSlug]/…`

overview · discover · missions · missions/[id] · recruitment · favorites · collaborations ·
calendar · messages · products · sessions · analytics · reports · finances · team · integrations ·
automations · settings. Overview prioritizes pending approvals, upcoming sessions, recruiting, spend.

## Talent app `/talent-app/…`

overview · missions · applications · saved · collaborations · calendar · messages · performance ·
earnings · invoices · profile · portfolio · development · settings. Overview prioritizes
verification, relevant jobs, upcoming sessions, tasks, earnings.

## Admin `/admin/…`

Separate authorization (staff roles). Queues: talents, companies, documents, missions, profiles,
reports, disputes, payments, support; plus configuration areas (master §10).

## Shell & navigation

Distinct company/talent shells on a shared design system; collapsible sidebar; contextual sub-nav;
breadcrumbs on every detail page; command palette (⌘/Ctrl+K); global search; notification center.

## State requirements (every screen)

Skeleton loading · useful empty state with CTA · error with recovery action · toast feedback ·
mutation pending/success/error · confirm destructive actions · optimistic updates only when
reversible · localized dates/currency/timezones · mobile list views for tables/calendars.

## Key end-to-end flows (E2E coverage targets)

1. Talent sign-up → onboarding → submission → admin approval → public profile.
2. Company sign-up → workspace → verification → mission publish.
3. Mission → application → shortlist → proposal/counter → accept → contract → booking → funding.
4. Session → timesheet → approval/auto-approval → payout → blind reviews → rebook.
5. Dispute → mediation → refund/credit note.
6. CSV metrics import → validation → dashboard → report export.
7. Admin moderation with reason + audit.
