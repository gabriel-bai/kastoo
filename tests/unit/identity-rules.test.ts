import { describe, expect, it } from "vitest";
import { renderEmail } from "@/emails/templates";
import { safeNextPath } from "@/lib/safe-redirect";
import { companyDecisionSchema, talentDecisionSchema } from "@/modules/administration/validators";
import { isValidSiren, isValidSiret, luhnValid } from "@/modules/organizations/siren";
import { canRecruit, canTransitionCompany } from "@/modules/organizations/state-machine";
import {
  companyVerificationSchema,
  slugify,
  workspaceSchema,
} from "@/modules/organizations/validators";
import { canTransition, isPubliclyVisible, TALENT_STATUSES } from "@/modules/talents/state-machine";
import { ageOn, missingForSubmission, talentDraftSchema } from "@/modules/talents/validators";

describe("talent lifecycle (§2)", () => {
  it.each([
    ["draft", "submitted", true],
    ["submitted", "under_review", true],
    ["under_review", "approved", true],
    ["under_review", "changes_requested", true],
    ["changes_requested", "submitted", true],
    ["approved", "suspended", true],
    ["suspended", "approved", true],
    ["draft", "approved", false],
    ["submitted", "approved", false],
    ["rejected", "submitted", false],
    ["archived", "approved", false],
  ] as const)("%s → %s = %s", (from, to, ok) => expect(canTransition(from, to)).toBe(ok));

  it("only approved profiles are publicly visible (AC-01)", () => {
    expect(TALENT_STATUSES.filter(isPubliclyVisible)).toEqual(["approved"]);
  });
});

describe("company lifecycle (§2)", () => {
  it("allows only documented transitions and recruiting when verified", () => {
    expect(canTransitionCompany("unverified", "pending")).toBe(true);
    expect(canTransitionCompany("unverified", "verified")).toBe(false);
    expect(canTransitionCompany("pending", "verified")).toBe(true);
    expect(canTransitionCompany("verified", "unverified")).toBe(false);
    expect(
      ["unverified", "pending", "verified", "restricted"].filter((s) => canRecruit(s as never)),
    ).toEqual(["verified"]);
  });
});

describe("minimum age 18", () => {
  it("computes calendar age including birthdays and leap days", () => {
    expect(ageOn("2008-12-02", "2026-12-02")).toBe(18);
    expect(ageOn("2008-12-03", "2026-12-02")).toBe(17);
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });

  it("lists missing fields and validates the draft", () => {
    expect(missingForSubmission({ displayName: "A", headline: " " })).toEqual([
      "headline",
      "bio",
      "dateOfBirth",
      "city",
      "countryCode",
    ]);
    expect(talentDraftSchema.safeParse({ dateOfBirth: "2026-02-30" }).success).toBe(false);
    expect(talentDraftSchema.parse({ countryCode: "fr" }).countryCode).toBe("FR");
  });
});

describe("SIREN / SIRET (format checks only)", () => {
  it("validates Luhn checksums", () => {
    expect(luhnValid("732829320")).toBe(true);
    expect(isValidSiren("732 829 320")).toBe(true);
    expect(isValidSiren("123456789")).toBe(false);
    expect(isValidSiren("12345678")).toBe(false);
    expect(isValidSiret("73282932000074")).toBe(true);
    expect(isValidSiret("73282932000075")).toBe(false);
  });

  it("applies the La Poste exception (sum of digits divisible by 5)", () => {
    expect(isValidSiret("35600000000056")).toBe(true); // digit sum 25
    expect(isValidSiret("35600000000048")).toBe(false); // digit sum 26
  });

  it("requires the SIRET to start with the SIREN", () => {
    const result = companyVerificationSchema.safeParse({
      legalName: "Acme",
      siren: "732829320",
      siret: "35600000000056",
      industry: "beauty",
      size: "solo",
    });
    expect(result.success).toBe(false);
  });
});

describe("workspace slugs", () => {
  it("slugifies names and rejects reserved or malformed slugs", () => {
    expect(slugify("Étoile Beauté & Co.")).toBe("etoile-beaute-co");
    expect(workspaceSchema.safeParse({ name: "Admin", slug: "admin" }).success).toBe(false);
    expect(workspaceSchema.safeParse({ name: "Acme", slug: "Acme--x" }).success).toBe(false);
    expect(workspaceSchema.safeParse({ name: "Acme", slug: "acme-studio" }).success).toBe(true);
  });
});

describe("admin decisions require coherent reason codes", () => {
  it("approve needs meets_criteria; negative decisions need notes", () => {
    expect(
      talentDecisionSchema.safeParse({ decision: "approve", reasonCode: "meets_criteria" }).success,
    ).toBe(true);
    expect(
      talentDecisionSchema.safeParse({ decision: "approve", reasonCode: "underage" }).success,
    ).toBe(false);
    expect(
      talentDecisionSchema.safeParse({ decision: "reject", reasonCode: "underage" }).success,
    ).toBe(false);
    expect(
      talentDecisionSchema.safeParse({
        decision: "reject",
        reasonCode: "underage",
        notes: "Below the minimum age.",
      }).success,
    ).toBe(true);
    expect(
      companyDecisionSchema.safeParse({ decision: "verify", reasonCode: "registry_confirmed" })
        .success,
    ).toBe(true);
  });
});

describe("open redirect guard", () => {
  it.each([
    ["/company/acme", "/company/acme"],
    ["//evil.example", "/onboarding"],
    ["/\\evil.example", "/onboarding"],
    ["https://evil.example", "/onboarding"],
    ["/api/auth/sign-out", "/onboarding"],
    [null, "/onboarding"],
  ])("%s → %s", (input, expected) => expect(safeNextPath(input)).toBe(expected));
});

describe("transactional email templates", () => {
  it("renders localized subject/text and escapes HTML", () => {
    const fr = renderEmail("org-invitation", "fr", {
      url: "https://app.example/invitations/1",
      vars: { org: "<b>Acme</b>", inviter: "Alex", role: "recruiter" },
    });
    expect(fr.subject).toBe("Invitation à rejoindre <b>Acme</b> sur Kastoo");
    expect(fr.html).toContain("&lt;b&gt;Acme&lt;/b&gt;");
    expect(fr.html).not.toContain("<b>Acme</b>");
    expect(fr.text).toContain("https://app.example/invitations/1");
    expect(renderEmail("verify-email", "en", { url: "u" }).subject).toBe(
      "Confirm your email address",
    );
  });
});
