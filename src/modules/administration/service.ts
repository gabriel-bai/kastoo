import { and, asc, eq, sql } from "drizzle-orm";
import {
  organization,
  organizationProfiles,
  talentProfiles,
  user,
  verifications,
} from "../../db/schema";
import { AppError, fieldErrorsFromIssues } from "../../lib/errors";
import { requireStaff } from "../auth/authorize";
import { transitionCompany } from "../organizations/service";
import { enqueueEvent, recordAudit } from "../platform/audit";
import type { ServiceContext } from "../platform/context";
import { todayUtc, transitionTalentProfile } from "../talents/service";
import { ageOn, MINIMUM_TALENT_AGE } from "../talents/validators";
import { companyDecisionSchema, talentDecisionSchema } from "./validators";

type Subject = "talent_profile" | "organization";

export async function listVerificationQueue(ctx: ServiceContext, subjectType: Subject) {
  requireStaff(ctx, "verification:decide");
  return ctx.db
    .select({
      id: verifications.id,
      subjectId: verifications.subjectId,
      type: verifications.type,
      status: verifications.status,
      checks: verifications.checks,
      assignedTo: verifications.assignedTo,
      createdAt: verifications.createdAt,
      subjectLabel: sql<string | null>`coalesce(
        (select ${talentProfiles.displayName} from ${talentProfiles} where ${talentProfiles.id} = ${verifications.subjectId}),
        (select ${organization.name} from ${organization} where ${organization.id} = ${verifications.subjectId})
      )`,
    })
    .from(verifications)
    .where(and(eq(verifications.subjectType, subjectType), eq(verifications.status, "pending")))
    .orderBy(asc(verifications.createdAt))
    .limit(100);
}

export async function getVerificationDetail(ctx: ServiceContext, verificationId: string) {
  requireStaff(ctx, "verification:decide");
  const rows = await ctx.db
    .select()
    .from(verifications)
    .where(eq(verifications.id, verificationId))
    .limit(1);
  const record = rows[0];
  if (!record) throw new AppError("NOT_FOUND", "Not found.");

  if (record.subjectType === "talent_profile") {
    const subject = await ctx.db
      .select({ profile: talentProfiles, email: user.email, emailVerified: user.emailVerified })
      .from(talentProfiles)
      .innerJoin(user, eq(user.id, talentProfiles.userId))
      .where(eq(talentProfiles.id, record.subjectId))
      .limit(1);
    return { record, talent: subject[0] ?? null, company: null };
  }
  const subject = await ctx.db
    .select({ name: organization.name, slug: organization.slug, profile: organizationProfiles })
    .from(organization)
    .innerJoin(organizationProfiles, eq(organizationProfiles.organizationId, organization.id))
    .where(eq(organization.id, record.subjectId))
    .limit(1);
  return { record, talent: null, company: subject[0] ?? null };
}

/** Claim a pending item (queue assignment). Talent profiles move to `under_review`. */
export async function claimVerification(
  ctx: ServiceContext,
  verificationId: string,
): Promise<void> {
  requireStaff(ctx, "verification:decide");
  await ctx.db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(verifications)
      .where(eq(verifications.id, verificationId))
      .for("update");
    const record = rows[0];
    if (!record) throw new AppError("NOT_FOUND", "Not found.");
    if (record.status !== "pending")
      throw new AppError("CONFLICT", "This item is already decided.");
    await tx
      .update(verifications)
      .set({ assignedTo: ctx.actor.userId })
      .where(eq(verifications.id, verificationId));
    if (record.subjectType === "talent_profile") {
      const [profile] = await tx
        .select({ status: talentProfiles.status })
        .from(talentProfiles)
        .where(eq(talentProfiles.id, record.subjectId))
        .for("update");
      if (profile?.status === "submitted") {
        await transitionTalentProfile(tx, record.subjectId, "submitted", "under_review", {
          userId: ctx.actor.userId,
          type: "staff",
        });
      }
    }
    await recordAudit(tx, {
      actorUserId: ctx.actor.userId,
      actorType: "staff",
      action: "verification.claimed",
      subjectType: "verification",
      subjectId: verificationId,
      requestId: ctx.requestId,
    });
  });
}

async function lockPending(
  ctx: ServiceContext,
  tx: ServiceContext["db"],
  verificationId: string,
  subject: Subject,
) {
  const rows = await tx
    .select()
    .from(verifications)
    .where(eq(verifications.id, verificationId))
    .for("update");
  const record = rows[0];
  if (!record || record.subjectType !== subject) throw new AppError("NOT_FOUND", "Not found.");
  if (record.status !== "pending") throw new AppError("CONFLICT", "This item is already decided.");
  return record;
}

export async function decideTalentVerification(
  ctx: ServiceContext,
  verificationId: string,
  input: unknown,
  now = new Date(),
): Promise<void> {
  requireStaff(ctx, "verification:decide");
  const parsed = talentDecisionSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("INVALID_INPUT", "Invalid decision.", {
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    });
  }
  const { decision, reasonCode, notes } = parsed.data;
  const staff = { userId: ctx.actor.userId, type: "staff" as const };

  await ctx.db.transaction(async (tx) => {
    const record = await lockPending(ctx, tx, verificationId, "talent_profile");
    const [profile] = await tx
      .select()
      .from(talentProfiles)
      .where(eq(talentProfiles.id, record.subjectId))
      .for("update");
    if (!profile) throw new AppError("NOT_FOUND", "Profile not found.");
    if (profile.userId === ctx.actor.userId) {
      throw new AppError("FORBIDDEN", "Staff cannot review their own profile.");
    }

    let status = profile.status;
    if (status === "submitted") {
      await transitionTalentProfile(tx, profile.id, "submitted", "under_review", staff);
      status = "under_review";
    }
    if (decision === "approve") {
      if (!profile.dateOfBirth || ageOn(profile.dateOfBirth, todayUtc(now)) < MINIMUM_TALENT_AGE) {
        throw new AppError("BUSINESS_RULE_VIOLATION", "Minimum age requirement not met.");
      }
      await transitionTalentProfile(tx, profile.id, status, "approved", staff, reasonCode, {
        approvedAt: now,
        reviewFeedback: null,
      });
    } else if (decision === "request_changes") {
      await transitionTalentProfile(
        tx,
        profile.id,
        status,
        "changes_requested",
        staff,
        reasonCode,
        {
          reviewFeedback: notes ?? null,
        },
      );
    } else {
      await transitionTalentProfile(tx, profile.id, status, "rejected", staff, reasonCode, {
        reviewFeedback: notes ?? null,
      });
    }

    await tx
      .update(verifications)
      .set({
        status:
          decision === "approve"
            ? "approved"
            : decision === "reject"
              ? "rejected"
              : "changes_requested",
        source: "manual_review",
        reasonCode,
        notes: notes ?? null,
        reviewerUserId: ctx.actor.userId,
        decidedAt: now,
      })
      .where(eq(verifications.id, verificationId));
    await recordAudit(tx, {
      actorUserId: ctx.actor.userId,
      actorType: "staff",
      action: `talent_profile.${decision}`,
      subjectType: "talent_profile",
      subjectId: profile.id,
      reason: reasonCode,
      metadata: { verificationId },
      requestId: ctx.requestId,
    });
    await enqueueEvent(tx, {
      type: `talent_profile.review_decided`,
      aggregateType: "talent_profile",
      aggregateId: profile.id,
      payload: { decision, reasonCode },
    });
  });
}

export async function decideCompanyVerification(
  ctx: ServiceContext,
  verificationId: string,
  input: unknown,
  now = new Date(),
): Promise<void> {
  requireStaff(ctx, "verification:decide");
  const parsed = companyDecisionSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("INVALID_INPUT", "Invalid decision.", {
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    });
  }
  const { decision, reasonCode, notes } = parsed.data;

  await ctx.db.transaction(async (tx) => {
    const record = await lockPending(ctx, tx, verificationId, "organization");
    const target =
      decision === "verify" ? "verified" : decision === "restrict" ? "restricted" : "unverified";
    await transitionCompany(
      tx,
      record.subjectId,
      "pending",
      target,
      { userId: ctx.actor.userId, type: "staff" },
      reasonCode,
      decision === "verify" ? { verifiedAt: now } : {},
    );
    await tx
      .update(verifications)
      .set({
        status:
          decision === "verify"
            ? "approved"
            : decision === "restrict"
              ? "rejected"
              : "changes_requested",
        source: "manual_review",
        reasonCode,
        notes: notes ?? null,
        reviewerUserId: ctx.actor.userId,
        decidedAt: now,
      })
      .where(eq(verifications.id, verificationId));
    await recordAudit(tx, {
      actorUserId: ctx.actor.userId,
      actorType: "staff",
      action: `organization.${decision}`,
      subjectType: "organization",
      subjectId: record.subjectId,
      organizationId: record.subjectId,
      reason: reasonCode,
      metadata: { verificationId },
      requestId: ctx.requestId,
    });
    await enqueueEvent(tx, {
      type: "organization.verification_decided",
      aggregateType: "organization",
      aggregateId: record.subjectId,
      payload: { decision, reasonCode },
    });
  });
}

/**
 * Latest verification for a subject (shown to the subject as actionable feedback).
 * Callers MUST have authorized access to the subject first (e.g. workspace membership).
 */
export async function latestDecision(ctx: ServiceContext, subjectType: Subject, subjectId: string) {
  const rows = await ctx.db
    .select({
      status: verifications.status,
      notes: verifications.notes,
      decidedAt: verifications.decidedAt,
    })
    .from(verifications)
    .where(and(eq(verifications.subjectType, subjectType), eq(verifications.subjectId, subjectId)))
    .orderBy(asc(verifications.createdAt));
  return rows.at(-1) ?? null;
}
