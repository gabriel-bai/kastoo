import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import fr from "@messages/fr.json";
import { negotiateLocale, resolveLocale } from "@/i18n/config";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("i18n", () => {
  it("fr and en catalogs have identical keys", () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort());
  });

  it("negotiates Accept-Language with q-values", () => {
    expect(negotiateLocale("de-DE,en;q=0.8,fr;q=0.9")).toBe("fr");
    expect(negotiateLocale("en-GB,en;q=0.9")).toBe("en");
    expect(negotiateLocale("de")).toBeUndefined();
    expect(negotiateLocale(null)).toBeUndefined();
  });

  it("resolves preference > cookie > header > default fr", () => {
    expect(resolveLocale({ preference: "en", cookie: "fr" })).toBe("en");
    expect(resolveLocale({ cookie: "en", acceptLanguage: "fr" })).toBe("en");
    expect(resolveLocale({ cookie: "xx", acceptLanguage: "en" })).toBe("en");
    expect(resolveLocale({})).toBe("fr");
  });
});
