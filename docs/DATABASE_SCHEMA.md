# Database schema

Derived from master §9.2. Physical schema lives in `src/db/schema/*.ts`; migrations in
`src/db/migrations` (Drizzle Kit, versioned, reviewed). Expand/contract for changes; never
destructive without backup + founder approval.

## Conventions

- IDs: `uuid` (`gen_random_uuid()`) for Kastoo tables; Better Auth tables use its generated text ids (configured to UUID generation where supported).
- `created_at`/`updated_at` `timestamptz` everywhere; instants in UTC; local schedules store IANA timezone.
- Money: `bigint` minor units + `currency char(3)` (check `= 'EUR'` in V1). Rates: `numeric(9,6)`. Durations: integer minutes/seconds.
- Stable states: PostgreSQL enums or check constraints; admin taxonomies in tables.
- Org-owned rows carry `org_id` (or an enforceable parent). FKs indexed. Scoped unique constraints.
- Financial/contract/audit records append-only or versioned; **no cascade delete** of legally retained records (`ON DELETE RESTRICT`).
- Extensions (migration `0000`): `pgcrypto` (built-in `gen_random_uuid` in PG13+ anyway), `citext`, `btree_gist`, `vector`.

## Concurrency constraints (planned)

| Race                           | Constraint                                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| One accepted proposal revision | unique partial index on `proposal_versions(negotiation_id) WHERE status='accepted'`                                   |
| Role capacity                  | `SELECT … FOR UPDATE` on `mission_roles` + check `accepted_count <= capacity`                                         |
| Overlapping bookings           | `EXCLUDE USING gist (talent_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE (status IN ('held','confirmed'))` |
| Single active application      | unique partial index `(mission_role_id, talent_id) WHERE status NOT IN ('withdrawn','rejected','expired')`            |
| Webhook dedup                  | unique `(provider, provider_event_id)`                                                                                |
| Ledger source dedup            | unique `ledger_transactions(source_type, source_id)`; trigger asserting Σdebit = Σcredit per transaction              |
| Idempotency                    | `idempotency_keys(scope, key)` unique with stored response hash                                                       |
| Invoice numbering              | unique `(issuer_id, series, number)`                                                                                  |
| Referral redemption            | unique `(referral_code_id, referred_user_id)`                                                                         |

## Table inventory (by slice)

Full logical inventory: master §9.2 table. Mapping to slices:

- **S1**: Better Auth (`user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`, `two_factor`, `rate_limit`), `user_profiles`, `staff_roles`, `organization_profiles` (SIREN/SIRET, verification status), `verifications`, `professional_documents`, `audit_logs`, `outbox_events`, `legal_acceptances`, `consent_records`.
- **S2**: `talent_profiles`, `talent_profile_versions`, taxonomies + joins, `portfolio_items`, `social_accounts`, `equipment`, `certifications`, `assets`, `video_assets`, `favorites`, `talent_lists(+items)`, `saved_searches`, `company_locations`, `commerce_accounts`, `platforms`.
- **S3**: `missions`, `mission_roles`, `mission_requirements`, `mission_templates`, `applications`, `application_answers`, `invitations_to_missions`, `auditions`, `candidate_notes`, `negotiations`, `proposals`, `proposal_versions`, state history tables.
- **S4**: `contracts`, `contract_versions`, `contract_acceptances`, `collaborations`, `availability_rules`, `availability_exceptions`, `calendar_connections`, `bookings`, `conversations`, `conversation_members`, `messages`, `attachments`, `read_receipts`, `briefs`, `brief_versions`, `scripts`, `checklists(+items)`, `brief_acknowledgments`, `products`, `session_products`, `sample_shipments`.
- **S5**: `fee_rules`, `fee_snapshots`, `payments`, `payment_attempts`, `transfers`, `payouts`, `refunds`, `chargebacks`, `ledger_accounts`, `ledger_transactions`, `ledger_entries`, `invoices`, `invoice_lines`, `credit_notes`, `campaigns`, `live_sessions`, `session_participants`, `timesheets`, `timesheet_versions`, `reviews`, `review_submissions`, `disputes`, `dispute_evidence`, `dispute_events`, `webhook_events`, `idempotency_keys`.
- **S6**: `plans`, `subscriptions`, `promo_codes`, `referral_credits`, `notifications`, `notification_preferences`, `support_tickets`, `ticket_messages`, `moderation_actions`, `reports_of_abuse`, `feature_flags`, `privacy_requests`, `retention_jobs`.
- **S7**: `attribution_rules`, `attribution_records`, `session_metrics`, `product_metrics`, `performance_evidence`, `metric_validations`, `commission_calculations`, `bonuses`, `reports`, `report_schedules`.
- **S8**: `embeddings`, `matching_scores`, `ai_generations`, `ai_usage`, `prompt_versions`.
- **S9**: `integration_connections`, `sync_jobs`, `automation_rules`, `automation_runs`.

## Current physical schema

See `src/db/schema/` — updated each slice. Slice 0: extensions migration only.
