# kastoo.

Self-service B2B marketplace connecting brands with professional live-commerce presenters.

- **Master specification**: [`docs/KASTOO_SPEC.md`](docs/KASTOO_SPEC.md) (authority)
- Working rules for contributors and Claude Code: [`CLAUDE.md`](CLAUDE.md)
- Requirement traceability: [`docs/REQUIREMENTS_MATRIX.md`](docs/REQUIREMENTS_MATRIX.md) · Roadmap: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- Open decisions / launch gates: [`docs/OPEN_DECISIONS.md`](docs/OPEN_DECISIONS.md) · ADRs: [`docs/adr/`](docs/adr)
- Domain docs: PRODUCT_SPEC, BUSINESS_RULES, DESIGN_SYSTEM, UX_FLOWS, ARCHITECTURE, DATABASE_SCHEMA, API_SPEC, AI_SPEC, SECURITY, PAYMENTS, TESTING (all in `docs/`)

## Requirements

- Node.js ≥ 22, pnpm 10 (`corepack enable`)
- PostgreSQL 16 with extensions `vector` (pgvector), `btree_gist`, `citext`

## Setup

```bash
pnpm install
cp .env.example .env.local      # fill BETTER_AUTH_SECRET (openssl rand -base64 32)
createdb kastoo_dev && createdb kastoo_test
pnpm db:migrate                 # uses DATABASE_URL_UNPOOLED ?? DATABASE_URL
pnpm dev
```

## First staff account

Sign up normally, confirm the email, then grant a role from a machine with database access:

```bash
pnpm staff:grant you@example.com super_admin
```

In development and test, emails are not sent: they are captured in `email_deliveries.captured_body`
(see ADR-0009). Set `RESEND_API_KEY` and `EMAIL_FROM` to send real email.

## Quality gates

| Command                 | What                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| `pnpm lint`             | ESLint (zero warnings)                                              |
| `pnpm typecheck`        | route type generation + `tsc --noEmit` (strict)                     |
| `pnpm test`             | unit tests                                                          |
| `pnpm test:integration` | integration tests on a real PostgreSQL (`DATABASE_URL_TEST`, wiped) |
| `pnpm build`            | production build                                                    |
| `pnpm test:e2e`         | Playwright against the production build (run `pnpm build` first)    |
| `pnpm verify`           | lint + typecheck + unit + build                                     |

CI (`.github/workflows/ci.yml`) runs all of the above with a pgvector PostgreSQL service.
