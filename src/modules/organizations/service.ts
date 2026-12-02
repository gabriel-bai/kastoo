import { and, eq, sql } from "drizzle-orm";
import {
  invitation,
  member,
  organization,
  organizationProfiles,
  organizationStatusHistory,
  user,
  verifications,
} from "../../db/schema";
import type { Db } from "../../db/types";
import { AppError, fieldErrorsFromIssues } from "../../lib/errors";
import { assertActive, requireMembership, requireOrgPermission } from "../auth/authorize";
import { enqueueEvent, recordAudit } from "../platform/audit";
import type { ServiceContext } from "../platform/context";
import { canTransitionCompany, type CompanyStatus } from "./state-machine";
import { companyVerificationSchema } from "./validators";

/** Better Auth hook: every new organization starts `unverified` (§2). Idempotent. */
export async function onOrganizationCreated(
  db: Db,
  input: { organizationId: string; userId: string },
): Promise<void> {
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(organizationProfiles)
      .values({ organizationId: input.organizationId })
      .onConflictDoNothing()
      .returning({ id: organizationProfiles.organizationId });
    if (inserted.length === 0) return;
    await tx.insert(organizationStatusHistory).values({
      organizationId: input.organizationId,
      fromStatus: null,
      toStatus: "unverified",
      actorUserId: input.userId,
      actorType: "user",
    });
    await recordAudit(tx, {
      actorUserId: input.userId,
      actorType: "user",
      action: "organization.created",
      subjectType: "organization",
      subjectId: input.organizationId,
      organizationId: input.organizationId,
    });
  });
}

export async function countOwners(db: Db, organizationId: string): Promise<number> {
  const rows = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(member)
    .where(
      and(
        eq(member.organizationId, organizationId),
        sql`'owner' = any(string_to_array(replace(${member.role}, ' ', ''), ','))`,
      ),
    );
  return rows[0]?.n ?? 0;
}

export async function transitionCompany(
  db: Db,
  organizationId: string,
  from: CompanyStatus,
  to: CompanyStatus,
  actor: { userId: string | null; type: "user" | "staff" | "system" },
  reason: string | null,
  extra: Partial<typeof organizationProfiles.$inferInsert> = {},
): Promise<void> {
  if (!canTransitionCompany(from, to)) {
    throw new AppError("INVALID_TRANSITION", `Cannot move company from ${from} to ${to}.`);
  }
  const updated = await db
    .update(organizationProfiles)
    .set({ verificationStatus: to, ...extra })
    .where(
      and(
        eq(organizationProfiles.organizationId, organizationId),
        eq(organizationProfiles.verificationStatus, from),
      ),
    )
    .returning({ id: organizationProfiles.organizationId });
  if (updated.length !== 1) throw new AppError("CONFLICT", "Company status changed concurrently.");
  await db.insert(organizationStatusHistory).values({
    organizationId,
    fromStatus: from,
    toStatus: to,
    actorUserId: actor.userId,
    actorType: actor.type,
    reason,
  });
}

/** Resolve an organization by slug for a member; 404 for non-members (no existence leak). */
export async function getWorkspaceBySlug(ctx: ServiceContext, slug: string) {
  const rows = await ctx.db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      profile: organizationProfiles,
    })
    .from(organization)
    .innerJoin(organizationProfiles, eq(organizationProfiles.organizationId, organization.id))
    .where(eq(organization.slug, slug))
    .limit(1);
  const row = rows[0];
  if (!row) throw new AppError("NOT_FOUND", "Not found.");
  const membership = await requireMembership(ctx, row.id);
  return { ...row, membership };
}

export async function listOwnWorkspaces(ctx: ServiceContext) {
  return ctx.db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      role: member.role,
      status: organizationProfiles.verificationStatus,
    })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .innerJoin(organizationProfiles, eq(organizationProfiles.organizationId, organization.id))
    .where(eq(member.userId, ctx.actor.userId))
    .orderBy(organization.name);
}

/**
 * Submit legal details for verification (owner/admin: `organization:update`).
 * Automated format checks run now; existence/activity is confirmed by a human reviewer
 * (and later the INSEE SIRENE API, OD-15).
 */
export async function submitCompanyVerification(
  ctx: ServiceContext,
  organizationId: string,
  input: unknown,
  now = new Date(),
): Promise<void> {
  assertActive(ctx.actor);
  await requireOrgPermission(ctx, organizationId, "organization:update");
  const parsed = companyVerificationSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("INVALID_INPUT", "Some fields are invalid.", {
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    });
  }
  const data = parsed.data;

  await ctx.db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(organizationProfiles)
      .where(eq(organizationProfiles.organizationId, organizationId))
      .for("update");
    const profile = rows[0];
    if (!profile) throw new AppError("NOT_FOUND", "Not found.");
    if (profile.verificationStatus !== "unverified") {
      throw new AppError("INVALID_TRANSITION", "Verification has already been submitted.");
    }
    const sameSiren = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(organizationProfiles)
      .where(
        and(
          eq(organizationProfiles.siren, data.siren),
          sql`${organizationProfiles.organizationId} <> ${organizationId}`,
        ),
      );

    await transitionCompany(
      tx,
      organizationId,
      "unverified",
      "pending",
      { userId: ctx.actor.userId, type: "user" },
      null,
      {
        legalName: data.legalName,
        siren: data.siren,
        siret: data.siret ?? null,
        industry: data.industry,
        size: data.size,
        website: data.website ?? null,
        submittedAt: now,
      },
    );
    await tx.insert(verifications).values({
      subjectType: "organization",
      subjectId: organizationId,
      type: "company_kyb",
      source: "automated_check",
      status: "pending",
      checks: {
        siren_checksum: { passed: true },
        siret_checksum: { passed: true, detail: data.siret ? "provided" : "not provided" },
        // Anomaly flag for the reviewer: another workspace already declares this SIREN.
        siren_unique: {
          passed: (sameSiren[0]?.n ?? 0) === 0,
          detail: `${sameSiren[0]?.n ?? 0} other workspace(s) with this SIREN`,
        },
        official_registry: {
          passed: false,
          detail: "not checked automatically — manual review (OD-15)",
        },
      },
    });
    await recordAudit(tx, {
      actorUserId: ctx.actor.userId,
      actorType: "user",
      action: "organization.verification_submitted",
      subjectType: "organization",
      subjectId: organizationId,
      organizationId,
      requestId: ctx.requestId,
    });
    await enqueueEvent(tx, {
      type: "organization.verification_submitted",
      aggregateType: "organization",
      aggregateId: organizationId,
      payload: { organizationId },
    });
  });
}

export async function listMembers(ctx: ServiceContext, organizationId: string) {
  await requireMembership(ctx, organizationId);
  return ctx.db
    .select({
      id: member.id,
      userId: member.userId,
      role: member.role,
      name: user.name,
      email: user.email,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(member.organizationId, organizationId))
    .orderBy(user.name);
}

export async function listPendingInvitations(
  ctx: ServiceContext,
  organizationId: string,
  now = new Date(),
) {
  await requireOrgPermission(ctx, organizationId, "member:create");
  return ctx.db
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, organizationId),
        eq(invitation.status, "pending"),
        sql`${invitation.expiresAt} > ${now.toISOString()}`,
      ),
    )
    .orderBy(invitation.createdAt);
}
