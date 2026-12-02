import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

/**
 * Organization roles and business permissions (master spec §9.3, ADR-0003).
 * Single source of truth: passed to the Better Auth organization plugin AND used by
 * Kastoo's `authorize()`. Pure module (shared by server and client UI hints);
 * UI hints never replace server checks.
 */
export const statements = {
  ...defaultStatements, // organization: update/delete, member: create/update/delete, invitation: create/cancel, team, ac
  mission: ["create", "update", "publish", "close"],
  candidate: ["view", "manage", "note"],
  contract: ["sign"],
  booking: ["manage"],
  payment: ["view", "authorize"],
  invoice: ["view"],
  report: ["view", "export"],
  integration: ["manage"],
  billing: ["manage"],
  settings: ["update"],
} as const;

export const ac = createAccessControl(statements);

/** owner: membership, billing, signing, deletion. */
export const owner = ac.newRole({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  mission: ["create", "update", "publish", "close"],
  candidate: ["view", "manage", "note"],
  contract: ["sign"],
  booking: ["manage"],
  payment: ["view", "authorize"],
  invoice: ["view"],
  report: ["view", "export"],
  integration: ["manage"],
  billing: ["manage"],
  settings: ["update"],
});

/** admin: operations and team (no deletion, billing or signing by default). */
export const admin = ac.newRole({
  organization: ["update"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  mission: ["create", "update", "publish", "close"],
  candidate: ["view", "manage", "note"],
  booking: ["manage"],
  payment: ["view"],
  invoice: ["view"],
  report: ["view", "export"],
  integration: ["manage"],
  settings: ["update"],
});

/** recruiter: missions, candidates, collaboration operations. */
export const recruiter = ac.newRole({
  mission: ["create", "update", "publish", "close"],
  candidate: ["view", "manage", "note"],
  booking: ["manage"],
  report: ["view"],
});

/** finance: funding, invoices, financial reports. */
export const finance = ac.newRole({
  payment: ["view", "authorize"],
  invoice: ["view"],
  report: ["view", "export"],
  billing: ["manage"],
});

/** analyst: optional read-only analytics. */
export const analyst = ac.newRole({
  report: ["view"],
});

export const orgRoles = { owner, admin, recruiter, finance, analyst } as const;
export type OrgRole = keyof typeof orgRoles;
export const ORG_ROLES = Object.keys(orgRoles) as OrgRole[];

export type Statements = typeof statements;
export type Resource = keyof Statements;
export type Permission = {
  [R in Resource]: `${R & string}:${Statements[R][number] & string}`;
}[Resource];

/** Roles that can be granted by invitation (never owner). */
export const INVITABLE_ROLES = [
  "admin",
  "recruiter",
  "finance",
  "analyst",
] as const satisfies readonly OrgRole[];

export const isOrgRole = (value: string): value is OrgRole =>
  (ORG_ROLES as string[]).includes(value);

/** Better Auth stores multiple roles comma-separated in `member.role`. */
export function parseRoles(raw: string | null | undefined): OrgRole[] {
  return (raw ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(isOrgRole);
}

export function rolesGrant(roles: readonly OrgRole[], permission: Permission): boolean {
  const [resource, action] = permission.split(":") as [Resource, string];
  return roles.some((role) => {
    const result = orgRoles[role].authorize({ [resource]: [action] } as never);
    return result.success;
  });
}

/** Staff roles are global and never mixed with organization roles (§9.3). */
export const STAFF_ROLES = [
  "super_admin",
  "support",
  "finance",
  "trust_safety",
  "moderator",
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_PERMISSIONS = {
  "verification:decide": ["super_admin", "trust_safety", "moderator"],
  "moderation:act": ["super_admin", "trust_safety", "moderator"],
  "staff:manage": ["super_admin"],
  "finance:act": ["super_admin", "finance"],
  "support:read": ["super_admin", "support", "trust_safety"],
  "audit:read": ["super_admin", "trust_safety"],
} as const satisfies Record<string, readonly StaffRole[]>;
export type StaffPermission = keyof typeof STAFF_PERMISSIONS;

export const staffCan = (
  role: StaffRole | null | undefined,
  permission: StaffPermission,
): boolean => role != null && (STAFF_PERMISSIONS[permission] as readonly string[]).includes(role);
