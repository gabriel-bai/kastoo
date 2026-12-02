/**
 * Talent profile lifecycle (master spec §2, BUSINESS_RULES.md).
 * draft → submitted → under_review → approved | changes_requested | rejected;
 * changes_requested → submitted; approved → suspended → approved (restored) | archived;
 * approved → archived.
 */
export const TALENT_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "changes_requested",
  "approved",
  "rejected",
  "suspended",
  "archived",
] as const;
export type TalentStatus = (typeof TALENT_STATUSES)[number];

const TRANSITIONS: Record<TalentStatus, readonly TalentStatus[]> = {
  draft: ["submitted"],
  submitted: ["under_review"],
  under_review: ["approved", "changes_requested", "rejected"],
  changes_requested: ["submitted"],
  approved: ["suspended", "archived"],
  rejected: [],
  suspended: ["approved", "archived"],
  archived: [],
};

export const canTransition = (from: TalentStatus, to: TalentStatus): boolean =>
  TRANSITIONS[from].includes(to);

/** Statuses in which the talent may edit the draft content directly. */
export const EDITABLE_STATUSES: readonly TalentStatus[] = ["draft", "changes_requested"];

/** Only approved profiles are publicly visible (AC-01). */
export const isPubliclyVisible = (status: TalentStatus): boolean => status === "approved";
