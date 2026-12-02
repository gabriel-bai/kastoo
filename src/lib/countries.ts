/**
 * Countries offered at onboarding: France first (launch market), then EU/EEA + CH + UK.
 * Names localized via Intl.DisplayNames — no hardcoded translations.
 */
export const COUNTRY_CODES = [
  "FR",
  "BE",
  "CH",
  "LU",
  "MC",
  "DE",
  "ES",
  "IT",
  "NL",
  "PT",
  "IE",
  "AT",
  "GB",
  "DK",
  "SE",
  "FI",
  "NO",
  "PL",
  "CZ",
  "GR",
  "RO",
  "HU",
  "SK",
  "SI",
  "HR",
  "BG",
  "EE",
  "LV",
  "LT",
  "CY",
  "MT",
  "IS",
  "LI",
] as const;

export function localizedCountries(locale: string): Array<{ code: string; name: string }> {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const [first, ...rest] = COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code }));
  return [first!, ...rest.sort((a, b) => a.name.localeCompare(b.name, locale))];
}
