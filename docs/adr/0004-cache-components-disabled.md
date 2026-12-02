# ADR-0004 — Next.js Cache Components disabled initially

**Status**: accepted
**Context**: Next 16.5 `create-next-app` enables `cacheComponents` and `partialPrefetching`. With it, reading `cookies()`/`headers()` outside `<Suspense>` is a build error and cached scopes cannot read session data except via `use cache: private`. Nearly every Kastoo app route is per-user and authorization-dependent, and locale is cookie-based (ADR-0005).
**Decision**: Ship with `cacheComponents` off (dynamic rendering by default). Marketing pages remain fast via static content and CDN caching headers.
**Consequences**: Simpler, safer auth-dependent rendering; no accidental cross-user caching. Revisit for marketing/discovery performance once baseline metrics exist (spec: define SLOs after baseline).
