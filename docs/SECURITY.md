# Security

Derived from master §9.3, §9.5. All listed controls are required.

## Controls checklist

| Control                                | Approach                                                                                                                                 | Slice |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| MFA                                    | Better Auth `twoFactor` (TOTP + backup codes); mandatory for staff and org owner/finance before sensitive actions                        | 1     |
| Reauthentication                       | Fresh-session check (≤ 10 min) for owner transfer, payout/bank changes, staff access, data export                                        | 1/5   |
| RBAC + workspace isolation             | `authorize()` + scoped repositories (ADR-0003); never trust client orgId                                                                 | 1     |
| Rate limits                            | Better Auth rate limit (DB storage) + per-route limiter for public forms/APIs                                                            | 1     |
| CSRF/XSS                               | Server Actions origin check (Next), Better Auth origin/trustedOrigins, React escaping, CSP, no `dangerouslySetInnerHTML` on user content | 0/1   |
| Input validation                       | Zod on every boundary                                                                                                                    | all   |
| SQL injection                          | Drizzle parameterized queries; `sql` template only with bound params                                                                     | all   |
| Private assets                         | Signed short-lived URLs post-authorization; quarantine + malware scan; MIME sniffing + size limits                                       | 2     |
| Encryption                             | TLS in transit; provider at-rest encryption; integration tokens encrypted with app-level key (AES-256-GCM, key from env/KMS)             | 2/9   |
| Secrets                                | Env only, validated, never committed; rotated; scoped per environment                                                                    | 0     |
| Webhooks                               | Signature verification, durable inbox, dedup, replay-safe                                                                                | 5     |
| Financial idempotency                  | `idempotency_keys`, unique source events, balanced ledger trigger                                                                        | 5     |
| Double booking/payment                 | DB constraints (see DATABASE_SCHEMA)                                                                                                     | 4/5   |
| Audit logs                             | Sensitive actions with actor, reason, redacted before/after                                                                              | 1     |
| Backups/restore                        | Neon PITR + restore drill                                                                                                                | 10    |
| Session revocation                     | Better Auth session list/revoke; revoke on password reset                                                                                | 1     |
| Anti-spam/bot                          | Rate limits; CAPTCHA provider OD-19                                                                                                      | 1     |
| Abuse/fraud detection                  | Reports, velocity checks, self-referral checks, evidence anomaly flags                                                                   | 6/7   |
| Prompt injection                       | See AI_SPEC                                                                                                                              | 8     |
| GDPR                                   | Consent records, export, deletion/anonymization with legal holds, retention jobs                                                         | 6     |
| Tenant isolation tests                 | `tests/integration/tenant-isolation.test.ts` per surface (API, signed URL, export, search, realtime, AI retrieval)                       | 1+    |
| Dependency scanning                    | `pnpm audit` in CI (+ Dependabot recommended)                                                                                            | 0     |
| CSP, secure cookies, origin validation | Headers in `next.config.ts`; Better Auth secure cookies in production                                                                    | 0/1   |
| SSRF                                   | URL ingestion guard (AI_SPEC)                                                                                                            | 8     |
| CSV formula injection                  | Prefix `= + - @ \t \r` cells with `'` on export                                                                                          | 5/7   |
| Redacted logs                          | `src/lib/logger.ts` redacts keys matching secret/PII patterns                                                                            | 0     |

## Threat model (initial)

| Threat                    | Vector                                         | Mitigations                                                                                                                                  |
| ------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Account takeover          | credential stuffing, phishing, session theft   | rate limits, email verification, MFA for sensitive roles, secure/HttpOnly/SameSite cookies, session revocation, new-device notices (planned) |
| IDOR                      | guessing UUIDs across orgs                     | every service authorizes against the resource's owning org; 404 for hidden; isolation tests                                                  |
| Payment replay            | duplicate webhooks/commands                    | inbox dedup, idempotency keys, unique ledger sources                                                                                         |
| Fraudulent sales evidence | doctored screenshots/CSV                       | dual validation, provenance/version, API-verified flag, anomaly alerts, dispute workflow                                                     |
| Malicious uploads         | malware, polyglots, SVG XSS                    | quarantine, scanning, MIME sniff, no inline SVG from users, content-disposition attachment                                                   |
| Cross-tenant search       | snippets/counts/embeddings leaking hidden data | index only approved public fields; authorization filter in SQL before ranking                                                                |
| Admin misuse              | over-privileged staff                          | least privilege staff roles, reason-bound read-only exceptional access, audit, dual approval for high-risk finance actions, no impersonation |
| Platform circumvention    | moving deals off-platform                      | proportionate clauses, value-add; no coercive surveillance                                                                                   |

## Staff access

Exceptional access: read-only, reason required, time-limited grant, fully audited, visible in admin audit log. Staff mutations only via dedicated admin actions.
