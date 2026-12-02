import { z } from "zod";
import { isValidSiren, isValidSiret, normalizeIdentifier } from "./siren";

export const COMPANY_SIZES = ["solo", "2_10", "11_50", "51_250", "251_1000", "1000_plus"] as const;

export const workspaceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug_format")
    .refine((s) => !RESERVED_SLUGS.has(s), "slug_reserved"),
});

/** Slugs that would collide with app routes or impersonate the platform. */
export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "kastoo",
  "new",
  "settings",
  "support",
  "help",
  "billing",
  "talent",
  "company",
]);

export const companyVerificationSchema = z
  .object({
    legalName: z.string().trim().min(2).max(200),
    siren: z.string().transform(normalizeIdentifier).refine(isValidSiren, "siren_invalid"),
    siret: z
      .string()
      .transform(normalizeIdentifier)
      .refine((v) => v === "" || isValidSiret(v), "siret_invalid")
      .transform((v) => (v === "" ? undefined : v))
      .optional(),
    industry: z.string().trim().min(2).max(80),
    size: z.enum(COMPANY_SIZES),
    website: z
      .url({ protocol: /^https?$/ })
      .max(300)
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .refine((v) => !v.siret || v.siret.startsWith(v.siren), {
    path: ["siret"],
    message: "siret_siren_mismatch",
  });
export type CompanyVerificationInput = z.infer<typeof companyVerificationSchema>;

/** Derive a slug suggestion from a company name. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
