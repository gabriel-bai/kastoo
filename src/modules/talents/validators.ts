import { z } from "zod";

export const MINIMUM_TALENT_AGE = 18;

/** Whole years between an ISO date of birth and `today` (both YYYY-MM-DD, calendar-based). */
export function ageOn(dateOfBirth: string, today: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

export const isoDate = z.iso.date();

/** Draft autosave: every field optional, but each one validated when present. */
export const talentDraftSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(4000).optional(),
  dateOfBirth: isoDate.optional(),
  city: z.string().trim().max(120).optional(),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/)
    .optional(),
});
export type TalentDraftInput = z.infer<typeof talentDraftSchema>;

/** Fields required before submission for review (Slice 2 adds video, languages, rates…). */
export const REQUIRED_FOR_SUBMISSION = [
  "displayName",
  "headline",
  "bio",
  "dateOfBirth",
  "city",
  "countryCode",
] as const;

export function missingForSubmission(
  profile: Partial<Record<(typeof REQUIRED_FOR_SUBMISSION)[number], string | null>>,
): string[] {
  return REQUIRED_FOR_SUBMISSION.filter((key) => !profile[key]?.trim());
}
