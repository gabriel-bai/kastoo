import { describe, expect, it } from "vitest";
import { parseRoles, rolesGrant, staffCan } from "@/modules/auth/permissions";

describe("organization permissions", () => {
  it("parses comma-separated roles and ignores unknown values", () => {
    expect(parseRoles("recruiter, finance,member,hacker")).toEqual(["recruiter", "finance"]);
    expect(parseRoles(null)).toEqual([]);
  });

  it.each([
    ["owner", "contract:sign", true],
    ["owner", "organization:delete", true],
    ["admin", "organization:delete", false],
    ["admin", "contract:sign", false],
    ["admin", "member:create", true],
    ["recruiter", "mission:publish", true],
    ["recruiter", "payment:authorize", false],
    ["recruiter", "member:create", false],
    ["finance", "payment:authorize", true],
    ["finance", "mission:create", false],
    ["analyst", "report:view", true],
    ["analyst", "report:export", false],
  ] as const)("%s → %s = %s", (role, permission, expected) => {
    expect(rolesGrant([role], permission)).toBe(expected);
  });

  it("unions multiple roles", () => {
    expect(rolesGrant(["recruiter", "finance"], "payment:authorize")).toBe(true);
    expect(rolesGrant([], "report:view")).toBe(false);
  });
});

describe("staff permissions", () => {
  it("separates staff duties", () => {
    expect(staffCan("moderator", "verification:decide")).toBe(true);
    expect(staffCan("support", "verification:decide")).toBe(false);
    expect(staffCan("finance", "finance:act")).toBe(true);
    expect(staffCan(null, "support:read")).toBe(false);
  });
});
