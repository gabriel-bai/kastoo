# KASTOO --- Master Product & Engineering Specification

**Version:** 1.0 \| **Date:** 2026-12-02 \| **Audience:** Claude Code and founding team \| **Language:** English

## 0. Authority and implementation contract

This is the master specification for Kastoo. MUST denotes a requirement; SHOULD denotes a recommended implementation. Confirmed product decisions are distinguished from proposed engineering defaults and open launch gates. Phase 8 visual choices are provisional defaults, not explicitly approved. The first public release is a substantial V1, not a minimal MVP. Deliver a private beta incrementally, then complete V1 before broad public rollout. Do not silently drop requirements. Maintain a traceability matrix mapping each requirement to implementation, tests, release and status. Never claim an integration works without testing against real documented interfaces. Do not invent credentials, endpoints, legal texts or production data.

## 1. Vision and positioning (confirmed)

Kastoo is an independent, self-service B2B marketplace connecting brands with professional live commerce presenters. It is not a streaming platform, influencer agency, studio operator or employer. Start in France, progressively expand across Europe, with global ambition. Serve SMEs, ecommerce merchants, large brands, retailers and agencies purchasing services. Initial acquisition verticals: beauty, fashion, lifestyle and technology. Talent need not have followers: selling and presentation skills matter more than audience size. Support remote and onsite work, brand-owned and talent-owned broadcast accounts, and all external broadcast platforms through generic platform records. TikTok Shop is the only priority commerce API integration; other platforms can be represented manually. No proprietary player or streaming infrastructure.

Core loop: discover → recruit → negotiate → contract → fund → prepare → deliver → validate → pay → review → rebook. Value proposition: discover qualified presenters, reduce operational friction, and understand commercial performance. Suggested tagline: Where talent meets commerce / Les talents qui font vendre. Do not claim traction or verified sales without evidence.

Personas: new presenter without audience; experienced freelance host; brand ecommerce manager; agency recruiter buying on behalf of clients; finance manager; organization owner; internal moderator/support/finance administrator. Agencies representing multiple talents are later scope, distinct from agencies purchasing services.

## 2. Marketplace, identity and profiles (confirmed)

Two distinct account experiences: talent and company. Public registration for both. Talent profile requires automated checks and human approval before publication; minimum age 18. Company verification via official French business sources with manual review of anomalies before recruitment/contact. Registration is free. Valid professional status is required before paid work; KYC/KYB and payout readiness are separate gates. Do not assume identity verification proves professional status. Allow incomplete drafts and resumption. Public profile preview; detailed profile accessible after login subject to privacy settings and permissions. Never expose contact details, identity documents or confidential performance evidence publicly.

Talent profile fields: photo, biography, mandatory introduction video, previous live portfolio, languages and proficiency, location and mobility, industry specialties, supported platforms, social follower counts, hourly and daily rates, availability calendar, work experience, sales/conversion statistics, company reviews, equipment (camera, lighting, studio), verification badges and certifications. Distinguish self-declared, counterparty-confirmed and API-verified data. Missing metrics are unknown, not zero. No audience minimum. Provide profile completion guidance, preview, edit, submission, review feedback and resubmission. Material changes can trigger re-review; preserve approved public snapshot until reviewed where safe.

Company fields: name, logo, description, website and social accounts, industry, size, SIREN/SIRET, locations and studio addresses, mission history, talent reviews, organization members, broadcast accounts and ecommerce shops. Multi-member workspaces with roles and permissions. Directory with intelligent recommendations, filters, sorting, saved searches and favorites; company shared talent lists. Public indexing only for approved public fields. Search must not reveal hidden profiles or private data through snippets, counts or embeddings.

Suggested lifecycle: draft → submitted → under_review → approved / changes_requested / rejected; approved → suspended → restored or archived. Verification records retain source, timestamp, outcome, expiry and reviewer. Company state unverified/pending/verified/restricted; only verified companies may recruit. User suspension blocks new transactions but preserves legitimate access to existing contractual obligations through controlled support workflows.

## 3. Missions and recruitment (confirmed)

Three acquisition paths: direct recruitment, published mission applications, intelligent matching. Support one-off sessions, recurring lives and multi-session campaigns; multiple talents with distinct roles and time slots. Mission visibility public, invite-only or unlisted; unlisted links are not authorization for private data. Budget fixed, range or negotiable. Applications include custom message, proposed price and availability. Structured proposals and counteroffers; asynchronous video audition or live interview via external link initially. Pipeline with statuses, internal notes and favorites. Reusable templates and duplication; shared talent lists.

Mission fields: title, description, commercial objectives, products, industry, broadcast platform, brand/talent account, location and remote/onsite modality, dates/times/durations, number of talents, required languages, experience and skills, budget and remuneration type, optional sales commission, equipment required/provided, sales objectives and KPIs, product brief and attachments, training/preparation, application deadline, content reuse rights, special conditions and exclusivity. Validate required fields by mission type. Store timezone and currency explicitly. Drafts autosave; duplication excludes applications, payments and private notes.

Talent features: matching mission alerts, saved missions, advanced search/filters, saved searches, personalized recommendations, application history and withdrawal. Company features: direct invitations, compatibility indicator, custom screening questions, private candidate notes, optional rejection reason. Automatically expire missions and proposals; allow suspicious mission reporting. Publish immediately with automated controls and human moderation when necessary. Auditions must not be used to extract unpaid productive work.

Proposed state machines (enforce transitions server-side): mission draft → published → recruiting → filled → active → completed → archived; cancellation/expiry branches; derive filled from role capacity, not a single candidate. Application submitted → shortlisted → audition → negotiation → accepted/rejected/withdrawn/expired; stages may be skipped with authorization. Proposal pending → countered/accepted/declined/withdrawn/expired; immutable revisions; only one accepted revision per negotiation. Accepting a proposal creates contract draft transactionally, not a paid booking. Concurrent acceptance must not exceed capacity. Private notes never visible to talent. Record status history and actor. Reject invalid transitions with conflict response.

## 4. Booking, contracts and collaboration (confirmed)

Booking request with acceptance or instant booking according to talent preferences; instant booking still requires verified parties, valid terms, availability and funding. Internal calendar plus Google, Apple and Outlook synchronization; ICS export; validate provider capabilities (Apple sync may require a different mechanism). Recurring slots individually editable; exceptions do not mutate historical sessions. Personal talent calendar, global company calendar, talent/campaign views, conflict detection, timezones, reminders and reschedule requests. Store UTC instants and IANA timezone; handle DST and recurring local wall time. Use database exclusion constraints or transactional locks to prevent overlapping confirmed bookings, including concurrent requests; expire temporary holds. External busy data is advisory and may be stale.

Contracts generated automatically or imported by company; immutable accepted versions, parties, rates, fee snapshots, schedule, deliverables, rights, cancellation policy, commission attribution, bonus rules and acceptance evidence. Material amendments require both parties to accept; never overwrite signed terms. Use legally reviewed templates and signature process. Renewable contracts with sessions and periodic billing. Standard cancellation policy with contract-specific options; define notice, partial fees and refund handling before launch. External interview links initially; integrated video conferencing later.

Messaging: verified companies can contact talents; direct and mission group conversations, files, proposals, notifications and system messages. Durable PostgreSQL messages, Ably delivery notifications, scoped channel authorization, pagination, unread counts, deduplication and reconnect recovery. Internal notes remain separate. File scanning and signed access; block/report abuse. No autonomous AI messages without explicit approval.

Structured brief: products, selling points, scripts, instructions, preparation checklist, version history and read acknowledgment. Company product and reusable script libraries. Manual sample shipment tracking with carrier/tracking number and receipt status; no physical fulfillment by Kastoo. Track absences and lateness. Talent submits actual hours and overtime; company approves or contests; overtime requires approval. Automatic validation after 72 hours without dispute (timer starts on valid submission; notify both parties). Disputes pause automatic validation and payout for affected amounts. Rebooking former collaborators; email and in-app notifications. Blind mutual reviews published after both submit or review window expires; proposed window 14 days, configurable and pending policy review. No editing after reveal except audited moderation.

Suggested states: contract draft/offered/accepted/active/completed/terminated; booking requested/held/confirmed/reschedule_pending/cancelled/completed; session scheduled/in_progress/delivered/validation_pending/approved/disputed/cancelled; timesheet draft/submitted/approved/auto_approved/disputed/superseded. Keep payment state separate. Every reschedule or cancellation records actor, reason, previous schedule and financial impact.

## 5. Payments and business model (confirmed)

EUR only at launch. Free talent registration; free company tier and optional Pro subscription. Both parties pay Kastoo fees; rates variable by volume, subscription, side and contractual exception. No exact rates or subscription price approved. Admin-configurable effective-dated rules; snapshot the resolved rules at contract acceptance. Explicit precedence proposed: contract exception \> plan/volume tier \> default. Display fee breakdown before commitment. Talent remuneration hourly, daily, flat fee and sales commission; commission-only permitted only with explicit talent consent and legal clearance. Fixed and variable remuneration subject to same applicable side-specific Kastoo fee rate. Prepayment for one-off work, periodic funding for recurring work; payout after approved sessions, grouped periodically. No unfunded confirmed paid work except approved commission-only arrangement with a documented collection mechanism and risk controls.

Stripe Connect is selected. Use regulated PSP capabilities; do not describe funds as escrow unless legally and technically supported. Validate Connect account type, charge/transfer model, settlement timing, refund/chargeback liability, supported French payment methods and maximum holding periods before production. Card, bank transfer and SEPA direct debit requested; asynchronous methods require cleared funds, not merely initiated payment. No raw card or bank credentials stored. Stripe-hosted onboarding, KYC/KYB, bank verification and capability status; payout blocked when requirements unmet. Reconcile provider events and balances. Never manually mark payment successful without authoritative evidence.

Financial features: secure prefunding, recurring payments, approved overtime billing, sales commission calculation, PDF invoices, credit notes/refunds, transaction history, company financial dashboard, talent earnings dashboard, pending payments and bank payout tracking, CSV accounting export, VAT, promo codes, referral credits, subscriptions and plan changes, payment notifications, failure handling, disputes and chargebacks, financial audit log. Automatic invoice generation with external invoice import option; legal review of self-billing mandate, invoice issuer, numbering, VAT, French e-invoicing and retention. Prevent duplicate invoices for same supply. Separate talent service invoice, platform fees and subscription invoice as applicable. Never treat gross merchandise sales as Kastoo service GMV.

Calculation example (illustrative, not pricing): eligible sales EUR 10,000 less EUR 800 refunds = EUR 9,200; 5% talent sales commission = EUR 460; fixed EUR 400 gives gross service remuneration EUR 860. At illustrative talent fee 5% and brand fee 10%, talent net before taxes EUR 817, brand cost EUR 946, platform gross fees EUR 129, excluding VAT/PSP fees. Use integer minor units, decimal rates, explicit rounding policy and currency; compute server-side. Store gross, fees, tax, discounts, refunds and net separately. Ledger entries immutable and balanced per transaction; corrections via reversal/adjustment. Unique idempotency keys for financial commands; signed webhooks with durable event inbox, deduplication, retries and out-of-order handling. Reconciliation jobs compare ledger, PSP and bank payout statuses. Partial refunds, failed transfers, negative balances and chargebacks require explicit handling. Never pay twice on replay.

Payment lifecycle proposed: funding_required → processing → funded → release_pending → transferred → paid_out; failed/cancelled/refunded/partially_refunded/disputed branches. Transfer and bank payout are distinct. Disputes: amicable resolution, then Kastoo mediation using evidence and terms; PSP chargebacks separate. Restrict admin financial actions, require reason and audit; dual approval for high-risk actions is proposed. Commission-only and delayed sales adjustments need legally approved collection and settlement rules before enablement.

## 6. Live commerce and analytics (confirmed)

Broadcast entirely externally. Manual entry, CSV import and progressive API integrations; TikTok Shop only priority. Both parties submit metrics with evidence and validation. Support multiple social accounts and shops per workspace, product catalog, replay links and uploaded excerpts for portfolios. Track session, participant, talent, mission, campaign, product and company dimensions. Aggregated talent metrics visible; detailed commercial data private. Distinguish declared, mutually confirmed and API-verified metrics. Do not silently overwrite evidence or merge incompatible definitions. Record source, source ID, currency, period, denominator, timestamp, version and verification state. Corrections append versions; audit changes and notify affected parties. CSV preview, mapping, validation, row errors, duplicate detection and idempotent imports.

Attribution configurable by session, tracked link, promo code or platform data. Contract specifies eligible sales basis (tax/shipping/discount treatment), attribution window, overlap/deduplication, multi-host allocation, returns/cancellation window, evidence and closing date. Deduct refunds and cancellations from eligible commission. Do not count same order twice; use stable external order identifiers when available, otherwise documented aggregate reconciliation. Separate preliminary and finalized metrics. Post-close adjustments use ledger corrections and dispute workflow. Measurable goals and contractual bonuses; bonus formulas fixed before session. UTM links and promo codes are tracking aids, not proof of purchase.

### KPI dictionary

  ------------------------------------------------------------------------------------------------------------------------------------------------
  KPI                                 Definition / implementation rule
  ----------------------------------- ------------------------------------------------------------------------------------------------------------
  Gross merchandise value             Gross attributed sales under recorded source definition

  Net sales                           Gross eligible sales less cancellations/refunds; tax basis recorded

  Orders                              Distinct attributed orders

  Units sold                          Sum of attributed quantities

  Average order value                 Sales / orders, disclose gross or net basis

  Conversion rate                     Orders or purchasers / defined eligible audience or clicks; label denominator

  Unique viewers                      Platform-reported distinct viewers; do not sum across overlapping sessions as unique

  Peak concurrent viewers             Maximum concurrent viewers

  Average watch time                  Watch time / defined viewer or view count

  Likes and comments                  Platform-reported counts

  Engagement rate                     Defined interactions / defined audience

  Product clicks                      Recorded product clicks

  CTR                                 Clicks / impressions or defined exposure

  Sales per live hour                 Attributed sales / actual live hours

  Orders per live hour                Orders / actual live hours

  Cost per order                      Defined collaboration cost / orders

  Collaboration cost                  Talent pay + brand fees + applicable selected costs

  ROAS                                Attributed revenue / ad spend, only if available

  ROI                                 (Attributed contribution before investment − investment) / investment, only with required margin/cost data

  Return/cancellation rate            Returned/cancelled orders or units / corresponding total

  Product performance                 Metrics grouped by product

  Sales progression                   Time-bucketed sales series

  Goal attainment                     Actual / target for comparable metric
  ------------------------------------------------------------------------------------------------------------------------------------------------

Zero denominator or missing data yields null/not available. Never invent unavailable platform metrics. Provide filters by period, platform, campaign, talent, product; comparisons across own collaborations and anonymized sector benchmarks when sufficiently populated; suppress small cohorts and protect confidentiality. Contextualize product price, audience, ad spend, duration and sector. Personalized talent rankings by relevant skills, industry and performance; no universal leaderboard. Talent dashboard tracks progression. Company dashboard includes goals, comparisons, PDF/CSV reports and configurable scheduled delivery. Anomaly alerts, evidence upload, replay history, portfolio excerpts, correction history and dual validation. API connector must use documented scopes, token encryption, revocation, rate limits, retries, pagination, checkpoints and reconciliation. TikTok access is an unresolved launch gate; manual workflow must remain functional independently.

## 7. AI and automation (confirmed)

AI is embedded discreetly, not the primary interface. Both parties use natural-language search. Hybrid matching: hard eligibility filters, deterministic scoring, embeddings and LLM interpretation/explanations. No automatic final hiring/rejection; assisted shortlist with human validation. Explain score factors and uncertainty; do not equate score to success probability. New talents without history must not be systematically penalized. Exclude protected characteristics, biometric/emotion analysis and proxies where inappropriate. Private presentation coaching based on transcript/content only. Assess EU AI Act and GDPR obligations before enabling employment/access-to-work ranking; human review alone does not establish compliance.

Required AI capabilities: talent/mission matching and explanations; semantic search both sides; mission generation from free text, product website or imported documents; structured briefs and scripts with selling points, FAQ, objections and calls to action; profile onboarding guidance and description improvement; application drafting and contextual rate recommendations; video transcription and private coaching; replay transcription, product identification and commercial recommendations; translation of briefs/messages; conversation and campaign summaries; performance analysis, anomalies, next-session suggestions and narrative reports; training recommendations; contextual assistant on selected pages; support assistance with human handoff. No fabricated credentials, statistics, reviews or product claims. User validates generated commercial content. Explicit approval before sending messages. Optional AI features can be disabled. Essential features free, advanced features included in Pro; exact quotas and talent access policy open.

Architecture: Vercel AI SDK behind internal provider interface; task-specific routing, structured output validated with Zod, versioned prompts, pgvector embeddings, PostgreSQL full-text search, asynchronous transcription and replay jobs, usage/cost accounting, quotas and feature flags. Choose concrete models through evaluation; do not require multiple providers at launch. Scope retrieval to authorized data before ranking; treat websites/files as untrusted, prevent prompt injection and SSRF, strip secrets and sensitive fields, restrict tool calls, validate generated outputs. No LLM financial calculations, contract acceptance, payment authorization or autonomous hiring. Store minimal logs with retention/redaction; provider data processing and transfer review required. Evaluate relevance, fairness, factuality, latency and cost with curated test sets. Suggested scoring weights are not approved; calibrate using pilot data and explainability tests.

Automation catalog: session reminders; hours validation reminders; automatic approval after 72 hours absent dispute; proposal and mission expiry; matching mission/talent alerts; contract and payment reminders; calendar conflict alerts; sample nonreceipt alerts; periodic commercial reports; renewal reminders; review requests; goal attainment notifications; profile update reminders; unanswered application follow-ups; expiring professional documents; configurable workspace automations. Use deterministic Trigger.dev jobs, not LLMs, for deadlines and financial transitions. Rules have trigger, condition, action, scope, enabled state, version and execution history. Deduplicate per event/rule/recipient, honor notification preferences except mandatory transactional notices, retry safely, provide dead-letter review and cancellation on state change. No arbitrary executable user code.

## 8. Design and UX (provisional defaults)

Phase 8 was advanced without explicit questionnaire submission. Use these reversible defaults pending founder approval: hybrid creative identity and professional app; Electric Lime #DDFB72 accent, #161616 ink, #F8F7F3 marketing background, neutral white/black app; lowercase wordmark kastoo.; Geist for app and expressive display typography (exact second font open); light/dark/system themes; fine borders and modest radii; restrained motion; authentic creator/studio photography with product screenshots and editorial typography. Inspiration: Linear, Airbnb, Contra, Attio, Stripe and Framer, not replicas. No generic purple gradients, gratuitous glassmorphism, excessive shadows or card nesting. Centralized semantic tokens for color, spacing, typography, radius, elevation, focus and motion. Lime on dark text, verify contrast. shadcn/ui heavily customized, Tailwind, Lucide. French and English localization, French talent tutoiement and company vouvoiement proposed; professional accessible tone. Responsive PWA proposed, no native apps initially. WCAG 2.2 AA target, keyboard navigation, reduced motion, focus management, semantic labels, accessible charts/tables and non-drag alternatives.

Public routes: /, /brands, /talents, /discover, /talent/\[slug\], /pricing, /how-it-works, /about, /blog, /help, /contact, /legal/\*, /sign-in, /sign-up. Landing: editorial hero, dual brand/talent CTA, talent discovery, workflow explanation, platform compatibility, trust and transparent pricing, FAQ. No invented testimonials or metrics. Public mini-portfolios with slug and controlled customization. Onboarding progressive, saved and resumable; verification status and actionable feedback. Distinct company and talent shells, shared design system, collapsible sidebar, contextual navigation, command palette Cmd/Ctrl+K, global search. Fixed dashboards initially; advanced tables with filters, sorting, configurable columns and persistent preferences.

Company routes under /company/\[orgSlug\]: overview, discover, missions, missions/\[id\], recruitment, favorites, collaborations, calendar, messages, products, sessions, analytics, reports, finances, team, integrations, automations, settings. Talent routes under /talent-app: overview, missions, applications, saved, collaborations, calendar, messages, performance, earnings, invoices, profile, portfolio, development, settings. Admin under /admin with separate authorization. Route groups are organizational, not URL prefixes; avoid Next.js route collisions. Each detail page has explicit authorization and breadcrumbs. Company overview prioritizes pending approvals, upcoming sessions, recruiting and spending; talent overview prioritizes verification, relevant jobs, upcoming sessions, tasks and earnings.

UX requirements: skeletons, empty states with useful CTA, errors with recovery, toast feedback, upload progress, file previews, notification center, preferences, accessible drag/drop pipeline, keyboard shortcuts, responsive layouts, localized dates/currency, custom error pages. Every mutation has pending/success/error state; destructive actions confirm; optimistic updates only when reversible. No dead buttons, fake charts or placeholder success. Dashboard data from real queries; seed data clearly confined to development. Mobile calendar and tables use suitable list views. Document component variants and visual regression snapshots.

## 9. Technical architecture (confirmed unless noted)

Next.js App Router, TypeScript strict, modular monolith, Neon PostgreSQL, Drizzle ORM, Better Auth with Organization plugin and PostgreSQL business permissions (phase 10 explicitly supersedes Clerk), email/Google/Apple/LinkedIn where supported, Cloudflare R2, specialized video service Mux or Cloudflare Stream (choice open), internal Server Actions and versioned REST API for integrations, Trigger.dev, Ably, PostgreSQL full-text search + pgvector, multi-provider AI via Vercel AI SDK, Resend + React Email, Vercel, EU regions preferred with transfer controls, pnpm, single modular repository, Vitest/integration/Playwright, GitHub Actions and Vercel deployments, development/staging/production, PostHog, Sentry. Verify actual provider regions, subprocessors, pricing, OAuth approvals and data processing agreements. Pin supported versions after consulting official docs. No Clerk dependency.

### 9.1 Repository and boundaries

``` text
kastoo/
  CLAUDE.md README.md .env.example pnpm-lock.yaml
  docs/  public/  tests/{unit,integration,e2e}/
  src/
    app/{(marketing),(auth),(onboarding),(company),(talent),(admin),api}/
    modules/{auth,organizations,talents,marketplace,missions,applications,matching,bookings,contracts,collaborations,calendar,messaging,payments,billing,commerce,analytics,integrations,reviews,notifications,automations,ai,administration}/
    components/{ui,shared,layouts,marketing}/
    db/{schema,migrations,seeds}/
    integrations/{stripe,auth,tiktok,calendars,storage,video,ai}/
    jobs/ emails/ hooks/ lib/ types/ i18n/ config/
  .github/workflows/
```

Each module owns domain services, repositories, validators, permission checks, types and tests. UI calls authorized application services, never direct DB writes. Server-only modules marked appropriately. Cross-module effects use transactional outbox and explicit interfaces. Do not introduce microservices without measured need. Use direct signed uploads to R2, quarantine until scanning; specialized video service for encoding/playback, signed playback for private assets. No heavy video processing in request handlers. Store object metadata and ownership, not binary blobs in PostgreSQL. Ably is transport, DB is durable truth. Trigger.dev handles asynchronous tasks with retry/backoff, idempotency and observability. Resend sends localized transactional templates with delivery tracking. PostHog events exclude PII and private content; consent where required. Sentry redacts secrets and personal data.

### 9.2 Data model blueprint

Proposed logical schema; refine physical schema with migrations and ADRs. Use UUID identifiers, timestamptz, created_at/updated_at, explicit FKs and scoped unique constraints. All organization-owned records carry org_id or an enforceable parent relationship. Monetary values bigint minor units + ISO currency; rates numeric; durations integer minutes/seconds. Use enums/check constraints for stable states; admin taxonomies in tables. Index foreign keys and common scoped filters. Financial/contract/audit records are append-only or versioned; no cascade deletion of legally retained records.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Tables                                                                                        Key fields, relations and constraints
  --------------------------------------------------------------------------------------------- ----------------------------------------------------------------------------------------------------------------------------
  users, identities, sessions, user_preferences                                                 Better Auth-managed identities/session schema; unique provider account; account type, locale, timezone, consent and status

  organizations, memberships, invitations, roles, permissions                                   org slug unique; membership unique(org,user); owner invariant; invitation expiry; business permission mappings

  talent_profiles, talent_profile_versions                                                      user unique; slug unique; publication status; approved version; bio, location, rates, visibility, video asset

  skills, categories, languages, platforms, talent_skills, talent_languages, talent_platforms   admin taxonomy; join uniqueness; proficiency and verification metadata

  portfolio_items, social_accounts, equipment, certifications                                   talent FK; asset/link, consent, visibility, evidence

  verifications, professional_documents                                                         subject, type, status, source, reviewer, expiry, private asset

  company_locations, commerce_accounts                                                          org FK; SIREN/SIRET on legal entity; provider account IDs scoped unique; encrypted credentials separate

  favorites, talent_lists, talent_list_items, saved_searches                                    user/org scope; target uniqueness; serialized validated filters

  missions, mission_roles, mission_requirements, mission_templates                              org FK; visibility, status, deadlines, budget, role capacity, platform and modality

  applications, application_answers, invitations_to_missions, auditions, candidate_notes        mission/role/talent FK; unique active application; internal note access; audition asset/link

  negotiations, proposals, proposal_versions                                                    parties, amount, terms, expiry, accepted version; unique accepted revision

  contracts, contract_versions, contract_acceptances, collaborations                            accepted terms hash, party identity, fee snapshot, signatures/acceptance evidence; immutable versions

  availability_rules, availability_exceptions, calendar_connections, bookings                   talent, interval, timezone, recurrence, external ID, hold expiry; no overlapping active bookings

  campaigns, live_sessions, session_participants, timesheets, timesheet_versions                campaign/mission/contract links; participant role; scheduled/actual time; approval deadline and state

  briefs, brief_versions, scripts, checklists, checklist_items, brief_acknowledgments           org/session scope, immutable versions, reader/version unique

  products, session_products, sample_shipments                                                  org/product links; carrier, tracking, delivery state

  conversations, conversation_members, messages, attachments, read_receipts                     membership gate; client message ID unique per sender/conversation; ordered cursor

  assets, video_assets                                                                          owner, storage key, MIME, size, scan state, provider asset ID, visibility

  fee_rules, fee_snapshots, plans, subscriptions, promo_codes, referral_credits                 effective dates, side, tier, currency, caps; immutable resolved snapshots; redemption uniqueness

  payments, payment_attempts, transfers, payouts, refunds, chargebacks                          PSP IDs unique; amounts/status; contract/session allocation; idempotency keys

  ledger_accounts, ledger_transactions, ledger_entries                                          balanced transaction, currency, debit/credit; immutable; unique source event

  invoices, invoice_lines, credit_notes                                                         issuer/recipient snapshots, unique legal numbering scope, tax basis, PDF asset, linked supply

  attribution_rules, attribution_records, session_metrics, product_metrics                      source and version, verification, metric definitions, order deduplication, allocation and period

  performance_evidence, metric_validations, commission_calculations, bonuses                    private assets, approver, rule snapshot, calculation version, finalized state

  integration_connections, sync_jobs, webhook_events, outbox_events                             encrypted tokens, scopes, checkpoint, unique provider event, retries and processing state

  reports, report_schedules                                                                     scope, filters, snapshot, format, private asset, recipients

  reviews, review_submissions                                                                   collaboration/author unique, blind reveal timestamp, moderation status

  disputes, dispute_evidence, dispute_events, reports_of_abuse                                  affected entity, reason, status, evidence, resolution and audit

  notifications, notification_preferences, automation_rules, automation_runs                    recipient, channel, dedup key, trigger, conditions, status

  embeddings, matching_scores, ai_generations, ai_usage, prompt_versions                        authorized source/version, model, vector dimension, score factors, quotas, redacted metadata

  support_tickets, ticket_messages, moderation_actions, audit_logs, feature_flags               scoped access, reason, actor, timestamp, before/after redacted metadata

  legal_acceptances, consent_records, privacy_requests, retention_jobs                          document version, timestamp, lawful basis, request status and deadlines
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

Add state-history tables or typed domain events for critical entities. Use transaction isolation and unique constraints for acceptance, capacity, booking, payout, referral and invoice races. Do not rely on UI validation. Design retention/anonymization per data class; retain necessary financial records separately from public profile. Backup and restore drills. Consider PostgreSQL RLS as defense in depth after verifying connection pooling and policy behavior; mandatory application authorization regardless.

### 9.3 Authorization

Global account types and internal staff roles separate from organization roles. Suggested organization roles: owner (membership, billing, signing, deletion), admin (operations and team), recruiter (missions, candidates, collaboration operations), finance (funding, invoices, financial reports), optional read-only analyst. Explicit permissions for signing, payment authorization, data export and integration management; least privilege. Owner transfer requires reauthentication and preserves at least one owner. Staff roles: super admin, support, finance, trust & safety, moderator. Exceptional staff access is read-only, reason-bound, time-limited and audited; no impersonation. Staff mutations through dedicated authorized actions, not user sessions. Require MFA for sensitive roles and reauthentication for high-risk actions. Validate membership on every request and job; never trust orgId from client alone. Test cross-tenant IDs, search, attachments, realtime, exports and AI retrieval.

### 9.4 API contract blueprint

Use internal Server Actions for app mutations; external REST under /api/v1 only where needed. Same domain services and authorization. Zod schemas, OpenAPI documentation, cursor pagination, bounded limits, ISO timestamps, minor-unit amounts. Standard errors: 400 invalid input, 401 unauthenticated, 403 forbidden, 404 missing or hidden resource, 409 conflict, 422 invalid business state, 429 rate limited, 503 temporary dependency failure. Error body code/message/requestId/fieldErrors; no secrets. Idempotency-Key for financial and booking commands. API paths below are proposed internal contracts, not third-party endpoints.

  ----------------------------------------------------------------------------------------------------------------------------
  Method/path                                                      Purpose / permission
  ---------------------------------------------------------------- -----------------------------------------------------------
  GET /talents; GET /talents/:id                                   public approved preview or authenticated permitted detail

  PATCH /me/talent; POST /me/talent/submit                         own profile update/submission

  GET/POST /organizations/:orgId/missions                          scoped list/create; recruiter permission

  PATCH /missions/:id; POST /missions/:id/publish                  owner org; validate state and moderation

  GET /missions; POST /missions/:id/applications                   visibility gate; eligible talent

  POST /applications/:id/transition                                recruiter or own withdrawal; state machine

  POST /missions/:id/invitations                                   verified company recruiter

  POST /negotiations/:id/proposals; POST /proposals/:id/accept     parties only; revision and capacity checks

  POST /contracts/:id/accept                                       authorized party; exact version hash

  POST /bookings; POST /bookings/:id/reschedule                    party; conflict checks and acceptance

  POST /sessions/:id/timesheets; POST /timesheets/:id/approve      participant submit; authorized company approve

  POST /timesheets/:id/dispute                                     party; pause affected release

  GET/POST /conversations/:id/messages                             conversation membership

  POST /assets/upload-intent; POST /assets/:id/finalize            scoped upload; scan before availability

  POST /payments/fund; GET /payments/:id                           finance authorization; PSP-backed status

  GET /invoices/:id; POST /refunds                                 authorized parties / restricted finance

  POST /sessions/:id/metrics; POST /metrics/:id/validate           party; evidence and version checks

  POST /metrics/imports; GET /reports/:id                          scoped import/export

  POST /search; POST /ai/generations                               scoped search and quota-controlled generation

  POST /reviews; POST /disputes; POST /support/tickets             eligible participant / authenticated user

  POST /integrations/:provider/connect; DELETE /integrations/:id   org permission; OAuth state and revocation

  POST /webhooks/stripe; POST /webhooks/:provider                  provider signature, durable inbox, deduplication

  POST /admin/verifications/:id/decision; POST /admin/moderation   staff permission, reason, audit
  ----------------------------------------------------------------------------------------------------------------------------

REST exposure should be minimized; do not publish public write APIs unnecessarily. Use signed short-lived download URLs after authorization. OAuth callback validates state, PKCE where supported and redirect allowlist. Webhook handler acknowledges only after durable receipt; async processing handles retries and reconciliation.

### 9.5 Security and engineering quality

All selected controls required: MFA, RBAC, workspace isolation, server permissions, rate limits, CSRF/XSS protection, Zod, parameterized SQL, signed private URLs, upload scanning, encryption in transit/at rest, secrets management, webhook signatures, financial idempotency, sensitive audit logs, double-booking/payment prevention, automated backups and restore procedure, session revocation, anti-spam/bot, abuse/fraud detection, prompt-injection protection, GDPR consent/export/deletion/retention, automated tenant isolation tests, dependency vulnerability scanning. Also enforce CSP, secure cookies, origin validation, SSRF protections for URL ingestion, MIME/size limits, malware quarantine, safe CSV exports against formula injection, redacted structured logs. Threat model account takeover, IDOR, payment replay, fraudulent sales evidence, malicious uploads, cross-tenant search and admin misuse.

Development requirements: strict TS, ESLint, Prettier, Conventional Commits, GitHub Actions, versioned migrations, fictitious dev seeds, feature flags, structured logs, OpenAPI, Vitest, integration tests, Playwright E2E, visual regression, accessibility tests, Stripe sandbox tests, documented environment variables, centralized errors, AI cost and API performance monitoring, maintained repository documentation. CI runs install frozen lockfile, lint, typecheck, unit/integration, build, migration checks and E2E as appropriate. Separate environments and credentials; no production data in dev. Preview deployments cannot use production PSP keys. Migration rollout expand/contract; backups before destructive changes; rollback plan and smoke tests. Define SLOs and alert thresholds after baseline; suggested initial availability target 99.9% for core flows, not a contractual SLA.

## 10. Administration, compliance and launch (confirmed)

Admin capabilities: global marketplace dashboard; users; companies/workspaces; talent profile validation; company verification; professional documents; mission moderation; profile/portfolio moderation; reports; disputes; refunds; payment and payout tracking; commission configuration; subscriptions; promo codes; referrals; categories/skills; broadcast platforms; public CMS; help articles; support tickets; email templates; feature flags; AI quotas; technical costs; marketplace analytics; administrative exports; admin audit log; staff roles; fraud detection. Each queue supports filtering, assignment, reason-coded decisions, evidence, history and escalation. Automated checks plus human talent approval; company official-source checks with manual anomaly review. Immediate mission publication with automated controls and human intervention when necessary. Graduated warnings, restrictions, suspensions and bans according to severity; appeal path and notification. Staff read-only exceptional account access, justified and audited. Support center, tickets and AI assistance with human handoff. Taxonomy editable with user suggestions and merge handling. Referral program both sides; anti-self-referral and abuse checks; credits ledger and clear eligibility. Proportionate anti-circumvention clauses and operational value, not coercive surveillance.

Legal deliverables to review with qualified French/EU counsel: marketplace terms (CGU), service terms (CGV), privacy and cookie policies, legal notices, service contract templates, self-billing mandate if necessary, cancellation/refund policy, dispute policy, code of conduct, moderation policy, commercial content policy, image rights, intellectual property, sponsored content disclosures, GDPR, AI Act assessment, DSA/P2B applicability, DAC7 assessment, VAT and French e-invoicing, independent contractor reclassification risk, commercial influence obligations, retention policy and access/deletion requests. Determine controller/processor roles, lawful bases, DPIA needs, vendor DPAs and transfer safeguards; consent for nonessential cookies, data minimization, access/export/correction/deletion workflows and legal holds. No legal template is approved by this specification. Professional independence: avoid mandatory schedules outside accepted contracts, coercive pricing or exclusivity, and automated punitive scoring. Commission-only work, contractual signatures, PSP flows and invoice issuer require legal review. Do not assume every listed regulation applies or that compliance is achieved by a checkbox. Maintain legal decision register and versioned acceptance records. Trademark/domain availability not verified.

### 10.1 Release strategy

Confirmed: substantial V1 including majority of selected functionality; private beta then progressive public launch. The following allocation is proposed, not a reduction of the target scope. Beta is an internal milestone, not the public V1.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Release                             Scope
  ----------------------------------- ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Private beta                        End-to-end verified marketplace: profiles, search, missions, applications, proposals, contracts, booking, messaging, funding, timesheets, payouts, reviews, essential admin and legal gates

  Public V1                           Beta plus recurring/multi-talent campaigns, advanced pipeline, favorites, structured briefs, products, samples, calendar sync where verified, variable remuneration, subscriptions, invoicing, financial dashboards, manual/CSV analytics, attribution, reports, core hybrid matching and semantic search, AI writing/profile/script assistance, reminders, support, referrals, full operational admin and security

  V1 gated enhancements               TikTok Shop API when approved, replay analysis, advanced benchmarks once sufficient data exists, contextual AI analytics, configurable automations, provider-dependent calendar/payment features; enable only after testing and compliance

  V2                                  Remaining advanced AI/video, richer automation and benchmarks, agencies representing talents, deeper integrations, integrated video interviews

  V3                                  Progressive European expansion, localized compliance, currencies and languages, enterprise/public API and native apps if justified
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

Every confirmed feature remains in backlog; classify and explicitly track any deferred V1 item. Founder approves changes to release allocation. No launch with broken payment, privacy, access control or moderation. Manual fallback for unavailable integrations; clearly label unavailable functionality rather than fake it.

Go-to-market: manual talent recruitment, partnerships and ambassador program; target beauty, fashion, lifestyle, tech. Suggested pilot targets (not forecasts): interview 20 brands/agencies, recruit 50 qualified talents, 5 design partners, 20 paid missions, then 100 talents and 20 active companies before broader expansion. Measure repeated paid collaboration, not registrations alone. Proposed north star: paid completed live commerce hours/month. Internal KPIs: service GMV (gross talent service remuneration, not product sales), net platform revenue, transaction take rate, fill rate, time to hire, repeat booking, talent/company activation, CAC, LTV, MRR, churn, dispute/cancellation rates and contribution margin. Define cohort windows and denominators; separate subscription revenue from transaction take rate.

## 11. Implementation sequence and acceptance gates

Claude must implement vertical slices, not a single giant generation. Before coding inspect repository, current official docs and dependency compatibility. Create ADRs for unresolved decisions; ask founder only when materially blocking. Keep a working build after every slice. Use test doubles only in tests/dev, clearly marked. No destructive migrations or live payments without explicit authorization.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Slice                               Deliverable and acceptance gate
  ----------------------------------- ----------------------------------------------------------------------------------------------------------------------------------------------
  0 Foundations                       pnpm, Next, strict TS, tokens, i18n, CI, env validation, Neon migrations; clean install/build/test

  1 Identity                          Better Auth, organizations, RBAC, onboarding, verification, admin queues; cross-tenant and unverified recruitment denied

  2 Discovery                         profile versions, video upload, directory, filters, favorites; only approved public data exposed

  3 Recruitment                       mission lifecycle, applications, invitations, proposals, auditions, pipeline; concurrency and visibility tests

  4 Collaboration                     contract versions, booking, recurrence, messaging, brief, samples; conflicting bookings rejected and amendments reaccepted

  5 Financial                         Stripe sandbox funding, ledger, fees, invoices, timesheets, refunds, payouts, disputes; webhook replay and reconciliation tests

  6 Operations                        admin, support, moderation, subscriptions, referral, notifications; staff access audited and restricted

  7 Commerce                          sessions, CSV/manual metrics, attribution, commissions, goals, dashboards and exports; missing data and returns handled

  8 AI                                hybrid matching, semantic search, generation, transcription, quotas, opt-out and evaluations; no unauthorized retrieval or autonomous hiring

  9 Integrations                      documented TikTok/calendar/payment/video capabilities, feature gates, sync jobs, retries; real sandbox evidence or explicit disabled state

  10 Release                          security review, accessibility, load tests, backups/restore, legal approval, beta feedback and public V1 readiness
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

### 11.1 Critical acceptance scenarios

-   Given an unapproved talent, public directory and search never expose their draft; after approval only approved fields appear. Suspended talent cannot receive new bookings.
-   Given an unverified company, contact, publication/recruitment and payment actions requiring verification are rejected server-side.
-   Given two recruiters accepting the last role concurrently, only one succeeds; the other receives conflict without duplicate contract.
-   Given overlapping booking requests, only one confirmed reservation exists; expired holds release capacity. DST transition preserves intended local recurrence.
-   Given a contract amendment, original accepted version remains readable; both parties must accept the new version before it governs future sessions.
-   Given a submitted timesheet, automatic approval occurs once after 72 hours if undisputed; a timely dispute prevents release; approved overtime is separately billed.
-   Given a repeated or out-of-order Stripe event, ledger and transfer are not duplicated; asynchronous funding is not treated as cleared until confirmed.
-   Given a partial refund or chargeback, ledger corrections balance, invoices/credit notes reconcile, and payout liability is visible.
-   Given fee rules changed after acceptance, historical calculation uses original snapshot; both sides see correct fee breakdown.
-   Given commission-only mission, explicit consent and legal feature gate required; returned orders reduce eligible sales; multi-host attribution does not duplicate revenue.
-   Given CSV with invalid rows or duplicate external IDs, preview identifies errors; valid import is idempotent and preserves provenance.
-   Given missing conversion denominator, UI displays unavailable rather than zero; verified metrics distinguish source and version.
-   Given blind reviews, neither party sees the other's submission before both submit or deadline expires.
-   Given another workspace's asset ID, API, signed URL, export, search and Ably subscription deny access.
-   Given malicious instructions in a product URL/document, AI does not disclose secrets or perform unauthorized actions; user reviews generated content before publication.
-   Given optional AI disabled, manual workflows still work; new talents can appear in relevant recommendations without history.
-   Given staff exceptional access, reason and audit record required; no impersonation or unrestricted mutation.
-   Given deletion request, public data is removed/anonymized as applicable while legally required financial records are retained with restricted access.
-   Given provider outage, UI shows accurate pending/error state, retries safely, and no fabricated success.

### 11.2 Testing and operations

Unit: pricing/rounding, attribution, permissions, state transitions, recurrence, scoring, KPI denominators. Integration: real test PostgreSQL constraints, transactions, migrations, webhook inbox/outbox, auth and scoped queries. E2E: both registration flows, approval, mission-to-payment, recurring collaboration, dispute/refund, analytics import, admin moderation, mobile and keyboard. Stripe test mode for payment failures, asynchronous methods and webhook retries; verify supported Connect flows. AI evaluations include injection, factuality, relevance, cold start and fairness. Visual snapshots and accessibility automated checks plus manual keyboard/screen-reader review. Load test search, message pagination and concurrent booking/payment commands. Monitor error rate, p95 latency, queue age, webhook lag, failed jobs, reconciliation differences, upload failures, AI cost and provider limits. Runbooks for incidents, compromised accounts, payment mismatch, provider outage, restore and privacy requests. Document RPO/RTO after backup capability verification. Use synthetic data for tests, not customer records.

### 11.3 Environment configuration

Document required variables by environment and validate at startup: DATABASE_URL and migration connection, BETTER_AUTH_SECRET/URL, OAuth provider credentials, Stripe secret/publishable/webhook keys, R2 endpoint/bucket/access credentials, selected video provider keys, Trigger.dev credentials, Ably server key, Resend key/from address, AI provider keys, TikTok credentials when approved, calendar OAuth keys, PostHog and Sentry configuration, app URL, encryption key references. Names are proposed and must match actual SDK configuration. Never commit secrets; public variables only for explicitly public identifiers. Rotate keys, scope credentials and isolate environments.

## 12. Claude Code operating instructions

Read this file first. Generate CLAUDE.md with concise non-negotiables and split docs into PRODUCT_SPEC, BUSINESS_RULES, DESIGN_SYSTEM, UX_FLOWS, ARCHITECTURE, DATABASE_SCHEMA, API_SPEC, AI_SPEC, SECURITY, PAYMENTS, TESTING and ROADMAP. Maintain master as authority; record changes in ADRs and requirement matrix. For each task: inspect existing code; identify dependencies and acceptance criteria; propose concise plan; implement smallest complete vertical slice; add migration/tests/docs; run lint/typecheck/tests/build; report actual results, unresolved blockers and next steps. Never claim tests passed if not executed. No dummy production data, dead buttons, invented external endpoints, client-only authorization, floating-point money, mutable accepted contracts, duplicated financial effects or cross-tenant leaks. Do not silently downgrade V1 to MVP. Use official docs (Context7 if available), Playwright for real UI verification, GitHub for version control, Stripe sandbox, Neon and Sentry tools only with appropriate permissions. UI Taste Design may be used if installed; not a dependency. Do not install unnecessary packages or expose credentials. Ask before irreversible external actions, live transactions, destructive data changes or legal policy publication.

Definition of done: functional frontend and backend, validated inputs, server authorization, persisted state, migration, error/loading/empty/success states, responsive and accessible UI, tests for normal and adversarial paths, observability, documentation, no untracked blockers. A feature behind a disabled flag is not counted as production-ready. Release requires legal and security gates, real integration verification, reconciliation and founder approval.

## 13. Open decision and launch-gate register

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Item                                               Status / required resolution
  -------------------------------------------------- -----------------------------------------------------------------------------------------------------------
  Phase 8 branding and UX                            Provisional defaults; founder approval of palette, logo, fonts, language/PWA and navigation

  Fee rates, volume tiers, Pro price, credits        Unspecified; configure rather than hardcode; founder commercial approval

  Stripe Connect architecture                        Validate charge/transfer model, settlement, SEPA/bank transfer, liability, holding limits, payout cadence

  Commission-only work                               Legal clearance and collection/settlement rules before activation

  Contracts, invoices, cancellation, review window   Counsel-approved terms, VAT/self-billing/e-invoicing, exact windows

  TikTok Shop                                        Partner access, scopes, data availability, terms and sandbox verification

  Calendar sync and social login                     Verify Google/Apple/Outlook and LinkedIn support, approval and token lifecycle

  Video                                              Choose Mux or Cloudflare Stream after cost/privacy/playback evaluation

  AI                                                 Select models, quotas, score weights, evaluation thresholds and legal classification

  Benchmarks                                         Minimum cohort size, privacy methodology and adequate real data

  Hosting/data                                       Verify EU regions, transfers, DPAs, retention, backup/restore and vendor prices

  Trademark/domain                                   Check availability and rights before launch

  Release allocation                                 Founder confirmed substantial V1; exact deferred features and launch dates remain open
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

No provider capabilities, legal conclusions, costs or market forecasts have been independently verified in this specification. Resolve gates with documented evidence. The product requirements above remain the target; engineering proposals may be revised transparently without silently changing confirmed decisions.
