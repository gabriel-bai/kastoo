import { eq } from "drizzle-orm";
import { talentProfileStatusHistory, talentProfiles, verifications } from "../../db/schema";
import type { Db } from "../../db/types";
import { AppError, fieldErrorsFromIssues } from "../../lib/errors";
import { assertActive } from "../auth/authorize";
import { enqueueEvent, recordAudit } from "../platform/audit";
import type { ServiceContext } from "../platform/context";
import { canTransition, EDITABLE_STATUSES, type TalentStatus } from "./state-machine";
import { ageOn, MINIMUM_TALENT_AGE, missingForSubmission, talentDraftSchema } from "./validators";

export type TalentProfile = typeof talentProfiles.$inferSelect;

export const todayUtc = (now = new Date()) => now.toISOString().slice(0, 10);

export async function getOwnTalentProfile(ctx: ServiceContext): Promise<TalentProfile | null> {
  const rows = await ctx.db
    .select()
    .from(talentProfiles)
    .where(eq(talentProfiles.userId, ctx.actor.userId))
    .limit(1);
  return rows[0] ?? null;
}

/** Idempotent: returns the existing profile or creates an empty draft. */
export async function ensureTalentDraft(ctx: ServiceContext): Promise<TalentProfile> {
  assertActive(ctx.actor);
  const existing = await getOwnTalentProfile(ctx);
  if (existing) return existing;
  return ctx.db.transaction(async (tx) => {
    const [created] = await tx
      .insert(talentProfiles)
      .values({ userId: ctx.actor.userId, displayName: ctx.actor.name || null })
      .onConflictDoNothing({ target: talentProfiles.userId })
      .returning();
    if (!created) {
      const again = await tx
        .select()
        .from(talentProfiles)
        .where(eq(talentProfiles.userId, ctx.actor.userId));
      return again[0]!;
    }
    await tx.insert(talentProfileStatusHistory).values({
      talentProfileId: created.id,
      fromStatus: null,
      toStatus: "draft",
      actorUserId: ctx.actor.userId,
      actorType: "user",
    });
    return created;
  });
}

export async function updateTalentDraft(
  ctx: ServiceContext,
  input: unknown,
): Promise<TalentProfile> {
  assertActive(ctx.actor);
  const parsed = talentDraftSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("INVALID_INPUT", "Some fields are invalid.", {
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    });
  }
  const profile = await ensureTalentDraft(ctx);
  if (!EDITABLE_STATUSES.includes(profile.status)) {
    // Approved-profile edits go through versioned re-review (Slice 2, VER-08).
    throw new AppError(
      "BUSINESS_RULE_VIOLATION",
      "This profile can't be edited in its current state.",
    );
  }
  const [updated] = await ctx.db
    .update(talentProfiles)
    .set(parsed.data)
    .where(eq(talentProfiles.id, profile.id))
    .returning();
  return updated!;
}

async function transition(
  db: Db,
  profileId: string,
  from: TalentStatus,
  to: TalentStatus,
  actor: { userId: string | null; type: "user" | "staff" | "system" },
  reason?: string | null,
  extra: Partial<typeof talentProfiles.$inferInsert> = {},
) {
  if (!canTransition(from, to)) {
    throw new AppError("INVALID_TRANSITION", `Cannot move profile from ${from} to ${to}.`);
  }
  const updated = await db
    .update(talentProfiles)
    .set({ status: to, ...extra })
    .where(eq(talentProfiles.id, profileId))
    .returning({ id: talentProfiles.id });
  if (updated.length !== 1) throw new AppError("CONFLICT", "Profile changed concurrently.");
  await db.insert(talentProfileStatusHistory).values({
    talentProfileId: profileId,
    fromStatus: from,
    toStatus: to,
    actorUserId: actor.userId,
    actorType: actor.type,
    reason: reason ?? null,
  });
}

export { transition as transitionTalentProfile };

/**
 * Submit for human review. Runs automated checks (completeness, 18+) and opens a pending
 * verification in the admin queue. Under-18 applicants are refused before review.
 */
export async function submitTalentProfile(
  ctx: ServiceContext,
  now = new Date(),
): Promise<TalentProfile> {
  assertActive(ctx.actor);
  if (!ctx.actor.emailVerified) {
    throw new AppError("VERIFICATION_REQUIRED", "Verify your email address first.");
  }
  return ctx.db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(talentProfiles)
      .where(eq(talentProfiles.userId, ctx.actor.userId))
      .for("update");
    const profile = rows[0];
    if (!profile) throw new AppError("NOT_FOUND", "Profile not found.");

    const missing = missingForSubmission(profile);
    if (missing.length > 0) {
      throw new AppError("BUSINESS_RULE_VIOLATION", "Complete your profile before submitting.", {
        fieldErrors: Object.fromEntries(missing.map((m) => [m, ["Required"]])),
      });
    }
    const age = ageOn(profile.dateOfBirth!, todayUtc(now));
    if (age < MINIMUM_TALENT_AGE) {
      throw new AppError(
        "BUSINESS_RULE_VIOLATION",
        "You must be at least 18 to join as a talent.",
        {
          fieldErrors: { dateOfBirth: ["minimum_age"] },
        },
      );
    }

    await transition(
      tx,
      profile.id,
      profile.status,
      "submitted",
      { userId: ctx.actor.userId, type: "user" },
      null,
      {
        submittedAt: now,
      },
    );
    await tx.insert(verifications).values({
      subjectType: "talent_profile",
      subjectId: profile.id,
      type: "talent_profile_review",
      source: "automated_check",
      status: "pending",
      checks: {
        completeness: { passed: true },
        minimum_age: { passed: true, detail: `self-declared age ${age}` },
        email_verified: { passed: true },
      },
    });
    await recordAudit(tx, {
      actorUserId: ctx.actor.userId,
      actorType: "user",
      action: "talent_profile.submitted",
      subjectType: "talent_profile",
      subjectId: profile.id,
      requestId: ctx.requestId,
    });
    await enqueueEvent(tx, {
      type: "talent_profile.submitted",
      aggregateType: "talent_profile",
      aggregateId: profile.id,
      payload: { talentProfileId: profile.id },
    });
    const [fresh] = await tx.select().from(talentProfiles).where(eq(talentProfiles.id, profile.id));
    return fresh!;
  });
}
