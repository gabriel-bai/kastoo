/** Company verification lifecycle (§2): unverified → pending → verified | restricted. */
export const COMPANY_STATUSES = ["unverified", "pending", "verified", "restricted"] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

const TRANSITIONS: Record<CompanyStatus, readonly CompanyStatus[]> = {
  unverified: ["pending"],
  // Reviewer may verify, restrict, or send back for corrections.
  pending: ["verified", "restricted", "unverified"],
  verified: ["restricted"],
  restricted: ["verified", "pending"],
};

export const canTransitionCompany = (from: CompanyStatus, to: CompanyStatus): boolean =>
  TRANSITIONS[from].includes(to);

/** Only verified companies may contact talents, publish/recruit or pay (§2). */
export const canRecruit = (status: CompanyStatus): boolean => status === "verified";
