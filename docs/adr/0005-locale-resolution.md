# ADR-0005 — Locale resolution without URL prefix

**Status**: proposed (OD-12)
**Context**: Spec §8 lists public routes without a locale segment; French and English required; fr is the launch market.
**Decision**: next-intl "without i18n routing": locale = user preference (DB) → `NEXT_LOCALE` cookie → `Accept-Language` → `fr`. Supported: `fr`, `en`. Formatting (dates, EUR) uses the resolved locale and the user's IANA timezone.
**Consequences**: URLs match the spec. English marketing pages are not separately indexable; if SEO for English matters, switch public routes to `/[locale]` prefixes via next-intl routing (no app-route impact).
