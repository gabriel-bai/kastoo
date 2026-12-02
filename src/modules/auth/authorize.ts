import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/types";
import { member, organizationProfiles, staffMembers, user, userProfiles } from "../../db/schema";
import { AppError } from "../../lib/errors";
import type { Actor, ServiceContext } from "../platform/context";
import {
  parseRoles,
  rolesGrant,
  staffCan,
  type OrgRole,
  type Permission,
  type StaffPermission,
} from "./permissions";

/** Load the actor from the database. Returns null if the user does not exist. */
export async function loadActor(db: Db, userId: string): Promise<Actor | null> {
  const rows = await db
    .select({
      userId: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      status: userProfiles.status,
      staffRole: staffMembers.role,
    })
    .from(user)
    .leftJoin(userProfiles, eq(userProfiles.userId, user.id))
    .leftJoin(staffMembers, and(eq(staffMembers.userId, user.id), isNull(staffMembers.revokedAt)))
    .where(eq(user.id, userId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    twoFactorEnabled: row.twoFactorEnabled ?? false,
    status: row.status ?? "active",
    staffRole: row.staffRole ?? null,
  };
}

/** Suspended/closed users cannot start new transactions (§2). */
export function assertActive(actor: Actor): void {
  if (actor.status !== "active") {
    throw new AppError("FORBIDDEN", "Your account is restricted. Contact support.");
  }
}

export interface Membership {
  organizationId: string;
  roles: OrgRole[];
}

/**
 * Membership for the TARGET organization, re-read from PostgreSQL on every call (§9.3).
 * Non-members get 404 so organization existence is not revealed.
 */
export async function requireMembership(
  ctx: ServiceContext,
  organizationId: string,
): Promise<Membership> {
  const rows = await ctx.db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), eq(member.userId, ctx.actor.userId)))
    .limit(1);
  const row = rows[0];
  if (!row) throw new AppError("NOT_FOUND", "Not found.");
  return { organizationId, roles: parseRoles(row.role) };
}

export async function requireOrgPermission(
  ctx: ServiceContext,
  organizationId: string,
  permission: Permission,
): Promise<Membership> {
  const membership = await requireMembership(ctx, organizationId);
  if (!rolesGrant(membership.roles, permission)) {
    throw new AppError("FORBIDDEN", "You don't have permission to do this.");
  }
  return membership;
}

/** Contact, publication/recruitment and payment require a verified company (§2, AC-02). */
export async function requireVerifiedOrganization(db: Db, organizationId: string): Promise<void> {
  const rows = await db
    .select({ status: organizationProfiles.verificationStatus })
    .from(organizationProfiles)
    .where(eq(organizationProfiles.organizationId, organizationId))
    .limit(1);
  if (rows[0]?.status !== "verified") {
    throw new AppError("VERIFICATION_REQUIRED", "Your company must be verified first.");
  }
}

/** Gate for recruiting actions (contact talents, publish missions, invite). */
export async function assertCanRecruit(
  ctx: ServiceContext,
  organizationId: string,
): Promise<Membership> {
  assertActive(ctx.actor);
  const membership = await requireOrgPermission(ctx, organizationId, "mission:publish");
  await requireVerifiedOrganization(ctx.db, organizationId);
  return membership;
}

/** Staff authorization: role permission + MFA (when required) + active account. */
export function requireStaff(ctx: ServiceContext, permission: StaffPermission): void {
  assertActive(ctx.actor);
  if (!staffCan(ctx.actor.staffRole, permission)) {
    // Hide the admin surface from non-staff.
    throw new AppError("NOT_FOUND", "Not found.");
  }
  if (ctx.staffMfaRequired && !ctx.actor.twoFactorEnabled) {
    throw new AppError("FORBIDDEN", "Two-factor authentication is required for staff actions.");
  }
}
