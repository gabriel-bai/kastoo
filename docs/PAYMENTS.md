# Payments

Derived from master §5. **Stripe Connect** selected; architecture details gated by OD-03. Never
describe funds as "escrow" unless legally and technically supported.

## Business model

- EUR only at launch. Free talent registration; free company tier + optional Pro subscription (price OD-02).
- Both parties pay Kastoo fees, rates variable by volume, subscription, side and contractual exception.
- Effective-dated, admin-configurable fee rules; precedence **contract exception > plan/volume tier > default**; resolved rules snapshotted at contract acceptance; fee breakdown shown before commitment.
- Remuneration types: hourly, daily, flat, sales commission (commission-only gated, OD-06). Fixed and variable remuneration use the same side-specific fee rate.

## Worked example (illustrative only — not pricing)

Eligible sales 10,000.00 − refunds 800.00 = 9,200.00 → 5% commission = 460.00; fixed 400.00 →
gross service remuneration 860.00. Talent fee 5% → talent net 817.00; brand fee 10% → brand cost
946.00; platform gross fees 129.00 (excl. VAT/PSP fees). Encoded as unit test
`tests/unit/money.test.ts` using minor units.

## Calculation rules

- Integer minor units (`bigint`), decimal rates (string/`numeric`), explicit rounding mode per step
  (default half-up to the cent per line; documented in `src/lib/money.ts`), computed server-side only.
- Store gross, fees, tax, discounts, refunds, net separately.

## Ledger

Double-entry, immutable, balanced per transaction (DB trigger), unique source event, corrections via
reversal/adjustment. Accounts (proposed): `brand_funding_receivable`, `funds_held_at_psp`,
`talent_payable`, `platform_fee_revenue_brand`, `platform_fee_revenue_talent`, `vat_payable`,
`refunds`, `chargeback_losses`, `psp_fees`.

## Lifecycle

`funding_required → processing → funded → release_pending → transferred → paid_out`;
branches `failed`, `cancelled`, `refunded`, `partially_refunded`, `disputed`. Transfer (to
connected account) ≠ bank payout. Asynchronous methods (SEPA DD, bank transfer) count only when
**cleared**, never on initiation.

## Stripe integration requirements

Stripe-hosted onboarding (KYC/KYB, bank verification, capability status); payout blocked while
requirements are unmet; no raw card/bank data stored; signed webhooks → `webhook_events` inbox →
idempotent processors; handle out-of-order events by reading authoritative object state;
reconciliation jobs (ledger vs PSP balance vs payouts); sandbox tests for failures, async methods,
retries. Validate before production: Connect account type, charge/transfer model, settlement
timing, refund/chargeback liability, French payment methods, maximum holding periods.

## Invoicing (gated OD-07)

Automatic generation + external import; separate talent service invoice, platform fee invoice, and
subscription invoice; no duplicate invoice per supply; credit notes for refunds; legal numbering
scope; VAT; French e-invoicing; retention. Self-billing mandate requires counsel review.

## Disputes

Amicable resolution → Kastoo mediation using evidence and terms. PSP chargebacks are a separate
flow. Disputes pause only affected amounts.

## Admin finance

Restricted staff finance role; every action requires reason + audit; dual approval above a
configurable threshold for refunds/manual adjustments. Never mark a payment successful without
authoritative PSP evidence.
