# Design system (provisional — OD-01)

Phase-8 choices are **provisional defaults**, not founder-approved. Everything visual flows from
semantic tokens in `src/app/globals.css`, so palette/typography changes are one-file edits.

## Identity

- Hybrid: creative editorial marketing + professional, calm app.
- Wordmark: lowercase **kastoo.** (`src/components/shared/wordmark.tsx`), Geist semibold, the period in accent.
- Inspiration (not replicas): Linear, Airbnb, Contra, Attio, Stripe, Framer.
- Avoid: generic purple gradients, gratuitous glassmorphism, heavy shadows, nested cards, emoji labels, fake metrics.

## Color tokens

| Token                                                                                                                                             | Light                                            | Dark              | Use                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------- | ------------------------------------------------------------- |
| `--background`                                                                                                                                    | #FFFFFF                                          | #0E0E0E           | app canvas                                                    |
| `--background-marketing`                                                                                                                          | #F8F7F3                                          | #121211           | marketing canvas                                              |
| `--foreground` / ink                                                                                                                              | #161616                                          | #F2F2EF           | text                                                          |
| `--muted` / `--muted-foreground`                                                                                                                  | #F3F3F1 / #5E5E5A                                | #1C1C1B / #A3A39E | secondary surfaces/text                                       |
| `--accent` (Electric Lime)                                                                                                                        | #DDFB72                                          | #DDFB72           | highlights, primary CTA surface                               |
| `--accent-foreground`                                                                                                                             | #161616                                          | #161616           | **text on lime is always ink** (lime on white fails contrast) |
| `--primary` / `--primary-foreground`                                                                                                              | #161616 / #FFFFFF                                | #F2F2EF / #161616 | default buttons                                               |
| `--border`, `--input`, `--ring`                                                                                                                   | fine neutral borders; focus ring ink + lime halo |
| `--destructive`, `--success`, `--warning`, `--info`                                                                                               | status colors, each with `-foreground`           |
| Contrast: ink on lime ≈ 15.9:1; ink on #F8F7F3 ≈ 16.8:1; muted-foreground on white ≥ 4.5:1 (verified by unit test `tests/unit/contrast.test.ts`). |

## Typography

Geist Sans (app + display), Geist Mono (numbers/code). Second expressive display font: open (OD-01).
Scale: 12/14/16/18/20/24/30/36/48/60/72 with tight tracking on display sizes. Tabular numerals for money/metrics.

## Shape, elevation, motion

- Radius: `--radius` 0.5rem (modest); sm/md/lg derived.
- Borders: 1px hairlines; elevation by border + subtle shadow only on overlays.
- Motion: 150–200 ms ease-out; all non-essential motion disabled under `prefers-reduced-motion`.
- Focus: visible 2px ring (`--ring`) with offset; never removed.

## Components (`src/components/ui`)

shadcn pattern on radix-ui + CVA (ADR-0008). Each documents variants, states (default, hover,
focus-visible, disabled, loading), and accessibility notes. Visual regression snapshots via Playwright (planned FND-19).

## Theming

light / dark / system, stored in `theme` cookie + `localStorage`, applied before paint (no flash).

## Content & tone

fr + en. Proposed: talents addressed with _tu_, companies with _vous_ (OD-01). Professional, plain,
accessible. Lucide icons. Authentic creator/studio photography (licensed; none bundled yet — no stock fakes).

## Accessibility (WCAG 2.2 AA target)

Keyboard navigation everywhere, skip link, landmarks, labelled controls, focus management in
dialogs, non-drag alternatives (pipeline), accessible charts (table fallback), reduced motion,
target size ≥ 24×24.
