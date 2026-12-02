import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** WCAG 2.x relative luminance contrast for the semantic token pairs (DESIGN_SYSTEM.md). */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
function tokens(selector: string): Record<string, string> {
  const block = css.slice(css.indexOf(selector)).split("}")[0] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]),
  );
}

describe.each([
  ["light", tokens(":root {")],
  ["dark", tokens('[data-theme="dark"] {')],
])("%s theme contrast (AA)", (_name, t) => {
  const pairs: Array<[string, string, number]> = [
    ["foreground", "background", 4.5],
    ["foreground", "background-marketing", 4.5],
    ["muted-foreground", "background", 4.5],
    ["muted-foreground", "background-marketing", 4.5],
    ["muted-foreground", "muted", 4.5],
    ["primary-foreground", "primary", 4.5],
    ["accent-foreground", "accent", 4.5],
    ["destructive-foreground", "destructive", 4.5],
    ["success-foreground", "success", 4.5],
    ["warning-foreground", "warning", 4.5],
    ["info-foreground", "info", 4.5],
    ["ring", "background", 3],
  ];
  it.each(pairs)("%s on %s ≥ %s:1", (fg, bg, min) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(min);
  });
});
