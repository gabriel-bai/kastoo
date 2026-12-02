import { z } from "zod";

export const TALENT_REASON_CODES = [
  "meets_criteria",
  "incomplete_profile",
  "inappropriate_content",
  "underage",
  "identity_mismatch",
  "duplicate_account",
  "other",
] as const;

export const COMPANY_REASON_CODES = [
  "registry_confirmed",
  "registry_mismatch",
  "inactive_company",
  "incomplete_information",
  "suspicious_activity",
  "other",
] as const;

const notes = z.string().trim().max(2000).optional();

/** Approval needs a reason code; negative decisions also need explanatory notes for the user. */
export const talentDecisionSchema = z
  .object({
    decision: z.enum(["approve", "request_changes", "reject"]),
    reasonCode: z.enum(TALENT_REASON_CODES),
    notes,
  })
  .refine((v) => v.decision === "approve" || (v.notes?.length ?? 0) >= 10, {
    path: ["notes"],
    message: "notes_required",
  })
  .refine((v) => (v.decision === "approve") === (v.reasonCode === "meets_criteria"), {
    path: ["reasonCode"],
    message: "reason_inconsistent",
  });

export const companyDecisionSchema = z
  .object({
    decision: z.enum(["verify", "request_changes", "restrict"]),
    reasonCode: z.enum(COMPANY_REASON_CODES),
    notes,
  })
  .refine((v) => v.decision === "verify" || (v.notes?.length ?? 0) >= 10, {
    path: ["notes"],
    message: "notes_required",
  })
  .refine((v) => (v.decision === "verify") === (v.reasonCode === "registry_confirmed"), {
    path: ["reasonCode"],
    message: "reason_inconsistent",
  });
