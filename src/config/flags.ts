/**
 * Feature flags (master spec §7, §9.5). Static defaults for Slice 0; DB-backed, admin-editable
 * flags arrive in Slice 6 (FND-12). A flag being off means the feature is hidden and the server
 * rejects its commands — never a fake/placeholder UI.
 */
export const FLAG_DEFAULTS = {
  /** OD-06: requires legal clearance. */
  commission_only: false,
  /** OD-04: TikTok Shop partner access. */
  tiktok_shop: false,
  /** OD-09. */
  calendar_sync: false,
  /** OD-11. */
  sector_benchmarks: false,
  /** OD-18: AI ranking requires AI Act assessment. */
  ai_matching: false,
  ai_generation: false,
  /** OD-07: production invoicing requires legal sign-off. */
  invoicing: false,
} as const satisfies Record<string, boolean>;

export type FlagKey = keyof typeof FLAG_DEFAULTS;

export function isFlagEnabled(
  key: FlagKey,
  overrides: Partial<Record<FlagKey, boolean>> = {},
): boolean {
  return overrides[key] ?? FLAG_DEFAULTS[key];
}
