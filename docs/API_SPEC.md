# API specification

Derived from master §9.4. Internal app mutations use **Server Actions**; external REST under
`/api/v1` only where needed (integrations, webhooks, mobile/PWA needs). Both call the same
domain services and authorization. Paths below are **proposed internal contracts**, not
third-party endpoints. Minimize public write APIs.

## Conventions

- Zod-validated input/output; OpenAPI generated from schemas (FND-18).
- Cursor pagination `?cursor=&limit=` (limit bounded, default 20, max 100); response `{ data, nextCursor }`.
- ISO 8601 timestamps (UTC, `Z`); money as `{ amountMinor: string, currency: "EUR" }` (string to avoid JS precision loss).
- `Idempotency-Key` header required on booking and financial commands; same key + different payload → 409.
- Errors: `{ error: { code, message, requestId, fieldErrors? } }`, no secrets/stack traces.

| Status | Code examples                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------ |
| 400    | `INVALID_INPUT`                                                                                  |
| 401    | `UNAUTHENTICATED`                                                                                |
| 403    | `FORBIDDEN`                                                                                      |
| 404    | `NOT_FOUND` (also for hidden resources — never reveal existence)                                 |
| 409    | `CONFLICT`, `INVALID_TRANSITION`, `CAPACITY_EXCEEDED`, `BOOKING_OVERLAP`, `IDEMPOTENCY_MISMATCH` |
| 422    | `BUSINESS_RULE_VIOLATION`, `VERIFICATION_REQUIRED`                                               |
| 429    | `RATE_LIMITED`                                                                                   |
| 503    | `DEPENDENCY_UNAVAILABLE`                                                                         |

## Endpoints (planned; permission in brackets)

| Method/path                                                    | Purpose                                                                 |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| GET /talents; GET /talents/:id                                 | public approved preview / authenticated permitted detail                |
| PATCH /me/talent; POST /me/talent/submit                       | own profile update / submission                                         |
| GET, POST /organizations/:orgId/missions                       | scoped list / create [mission.create]                                   |
| PATCH /missions/:id; POST /missions/:id/publish                | owner org; state + moderation [mission.update/publish]                  |
| GET /missions; POST /missions/:id/applications                 | visibility gate; eligible talent                                        |
| POST /applications/:id/transition                              | recruiter or own withdrawal; state machine                              |
| POST /missions/:id/invitations                                 | verified company recruiter                                              |
| POST /negotiations/:id/proposals; POST /proposals/:id/accept   | parties only; revision + capacity checks                                |
| POST /contracts/:id/accept                                     | authorized party; exact version hash [contract.sign]                    |
| POST /bookings; POST /bookings/:id/reschedule                  | party; conflict checks; Idempotency-Key                                 |
| POST /sessions/:id/timesheets; POST /timesheets/:id/approve    | participant submit; company approve [timesheet.approve]                 |
| POST /timesheets/:id/dispute                                   | party; pauses affected release                                          |
| GET, POST /conversations/:id/messages                          | conversation membership; client message id dedup                        |
| POST /assets/upload-intent; POST /assets/:id/finalize          | scoped upload; scan before availability                                 |
| POST /payments/fund; GET /payments/:id                         | [payment.authorize]; PSP-backed status; Idempotency-Key                 |
| GET /invoices/:id; POST /refunds                               | parties / restricted staff finance                                      |
| POST /sessions/:id/metrics; POST /metrics/:id/validate         | party; evidence + version checks                                        |
| POST /metrics/imports; GET /reports/:id                        | scoped import/export                                                    |
| POST /search; POST /ai/generations                             | scoped search; quota-controlled generation                              |
| POST /reviews; POST /disputes; POST /support/tickets           | eligible participant / authenticated                                    |
| POST /integrations/:provider/connect; DELETE /integrations/:id | [integration.manage]; OAuth state/PKCE; revocation                      |
| POST /webhooks/stripe; POST /webhooks/:provider                | signature verification, durable inbox, dedup; ack after durable receipt |
| POST /admin/verifications/:id/decision; POST /admin/moderation | staff permission, reason, audit                                         |

## Auth endpoints

Better Auth handler mounted at `/api/auth/[...all]` (`toNextJsHandler`). Not part of `/api/v1`.

## Downloads

Signed, short-lived URLs issued only after authorization; never public bucket URLs for private assets.
