# Business rules and state machines

Derived from master §2–§7. All transitions are enforced server-side in
`src/modules/<domain>/state-machine.ts`; invalid transitions → 409 `INVALID_TRANSITION`
(or 422 when the business state forbids the action). Each transition writes a history row
`(entity_id, from, to, actor_id, actor_type, reason, at)`.

## Identity and verification

- Minimum talent age 18 (DOB at onboarding; reviewer confirms; KYC at payout readiness).
- Talent profile: `draft → submitted → under_review → approved | changes_requested | rejected`;
  `changes_requested → submitted`; `approved → suspended → approved (restored) | archived`;
  `approved → archived`. Only `approved` profiles appear publicly; material edits to an approved
  profile create a new version under review while the approved snapshot stays public (where safe).
- Company: `unverified → pending → verified | restricted`; `verified → restricted → verified`.
  Only `verified` companies may contact talents, publish/recruit, or pay.
- Verification record: subject, type, status, source, checked_at, outcome, expires_at, reviewer_id, evidence asset.
- Professional status (required before paid work) ≠ KYC/KYB ≠ payout readiness. Each is a separate gate.
- User suspension: blocks new transactions; existing contractual obligations remain accessible via support workflows.

## Missions

- `draft → published → recruiting → filled → active → completed → archived`;
  `draft|published|recruiting → cancelled`; `published|recruiting → expired` (deadline job).
- `filled` is **derived** when every `mission_role` has accepted count = capacity; reverts to `recruiting` if a contract is cancelled before start.
- Visibility: `public` (listed + searchable), `invite_only` (only invited talents), `unlisted` (not listed; link still requires login + eligibility).
- Duplication copies mission content only — never applications, payments, private notes.
- Required fields validated per mission type (one-off, recurring, campaign).

## Applications

`submitted → shortlisted → audition → negotiation → accepted | rejected | withdrawn | expired`.
Stages may be skipped by an authorized recruiter (e.g. `submitted → negotiation`). Talent may
withdraw any non-terminal application. One active application per (mission_role, talent).
Private candidate notes are org-internal and never returned to talent APIs.

## Negotiations and proposals

- Proposal: `pending → countered | accepted | declined | withdrawn | expired`.
- Each counteroffer creates a new immutable `proposal_version`. Unique partial index: one accepted version per negotiation.
- Accepting = single transaction: lock mission_role row (`SELECT … FOR UPDATE`), check remaining capacity, mark version accepted, create **contract draft** (not a paid booking). Concurrent acceptance beyond capacity → 409.

## Contracts and bookings

- Contract: `draft → offered → accepted → active → completed | terminated`. Accepted versions are immutable; amendments create a new version that governs future sessions only after both parties accept.
- Fee snapshot is resolved and frozen at acceptance (precedence: contract exception > plan/volume tier > default).
- Booking: `requested → held → confirmed → reschedule_pending → confirmed | cancelled → completed`. Holds expire (job). No overlapping `held|confirmed` bookings per talent (exclusion constraint).
- Instant booking (talent preference) auto-accepts the request; confirmation still requires verified parties, accepted terms, availability and cleared funding.
- Every reschedule/cancel records actor, reason, previous schedule, financial impact.

## Sessions and timesheets

- Session: `scheduled → in_progress → delivered → validation_pending → approved | disputed`; `scheduled → cancelled`.
- Timesheet: `draft → submitted → approved | auto_approved | disputed`; any → `superseded` by a corrected version.
- Auto-approval exactly once, 72h after valid submission absent dispute (A-08: elapsed hours, configurable). Both parties notified at submission and before deadline. Overtime requires explicit company approval and is billed as a separate line.
- A dispute pauses auto-validation and payout of the affected amounts only.

## Reviews

Blind mutual reviews; revealed when both submitted or window (default 14 days, configurable) expires. No edit after reveal except audited moderation.

## Payments (see PAYMENTS.md)

`funding_required → processing → funded → release_pending → transferred → paid_out`, with
`failed | cancelled | refunded | partially_refunded | disputed`. Payment state is separate from
session/contract state.

## Metrics and attribution (see master §6)

Declared → mutually confirmed → API-verified. Corrections append versions. Preliminary vs finalized.
Refunds/cancellations deducted from eligible commission. Same order never counted twice.
Missing data or zero denominators → `null` ("not available").

## Automation rules

Deterministic jobs only for deadlines/finance. Dedup key per (event, rule, recipient). Honor
preferences except mandatory transactional notices. Cancel scheduled jobs on state change.
