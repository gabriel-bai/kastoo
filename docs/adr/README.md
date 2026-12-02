# Architecture Decision Records

Format: Context · Decision · Consequences · Status. Status is `accepted` (engineering default,
reversible) or `proposed` (awaiting founder). Founder-level product decisions live in
`../OPEN_DECISIONS.md`; ADRs record engineering choices and link to them.

| ADR  | Title                                                                 | Status           |
| ---- | --------------------------------------------------------------------- | ---------------- |
| 0001 | Record architecture decisions                                         | accepted         |
| 0002 | Version pinning: TypeScript 5.9, Drizzle 0.45 stable                  | accepted         |
| 0003 | Authentication vs business authorization split                        | accepted         |
| 0004 | Next.js Cache Components disabled initially                           | accepted         |
| 0005 | Locale resolution without URL prefix                                  | proposed (OD-12) |
| 0006 | Single user, dual experience account model                            | proposed         |
| 0007 | One PostgreSQL driver (`pg`) for local and Neon                       | accepted         |
| 0008 | UI components authored in shadcn pattern on radix-ui                  | accepted         |
| 0009 | Email delivery with a capture transport outside deployed environments | accepted         |
| 0010 | Staff role bootstrap by CLI                                           | accepted         |
