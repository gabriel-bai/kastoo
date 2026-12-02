import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { organization, organizationProfiles } from "../../src/db/schema";
import {
  assertCanRecruit,
  requireOrgPermission,
  requireStaff,
} from "../../src/modules/auth/authorize";
import {
  countOwners,
  getWorkspaceBySlug,
  submitCompanyVerification,
} from "../../src/modules/organizations/service";
import {
  addMember,
  createOrganization,
  createTestDb,
  createUser,
  ctxFor,
  VALID_SIREN,
} from "./support/db";

const { db, pool } = createTestDb();
afterAll(() => pool.end());

const companyInput = {
  legalName: "Acme SAS",
  siren: VALID_SIREN,
  industry: "beauty",
  size: "11_50",
};

describe("tenant isolation (AC-14, IDN-09)", () => {
  it("hides other organizations behind 404 for permission checks and slug lookups", async () => {
    const ownerA = await createUser(db);
    const ownerB = await createUser(db);
    const orgB = await createOrganization(db, ownerB, "Org B");
    const ctxA = await ctxFor(db, ownerA);
    await expect(requireOrgPermission(ctxA, orgB, "mission:create")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    const [row] = await db
      .select({ slug: organization.slug })
      .from(organization)
      .where(eq(organization.id, orgB));
    await expect(getWorkspaceBySlug(ctxA, row!.slug)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("enforces role permissions inside an organization", async () => {
    const owner = await createUser(db);
    const recruiter = await createUser(db);
    const org = await createOrganization(db, owner);
    await addMember(db, org, recruiter, "recruiter");
    const ctx = await ctxFor(db, recruiter);
    await expect(requireOrgPermission(ctx, org, "mission:publish")).resolves.toMatchObject({
      roles: ["recruiter"],
    });
    await expect(requireOrgPermission(ctx, org, "payment:authorize")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(submitCompanyVerification(ctx, org, companyInput)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("unverified companies cannot recruit (AC-02, VER-05)", () => {
  it("rejects recruiting until the company is verified", async () => {
    const owner = await createUser(db);
    const org = await createOrganization(db, owner);
    const ctx = await ctxFor(db, owner);

    await expect(assertCanRecruit(ctx, org)).rejects.toMatchObject({
      code: "VERIFICATION_REQUIRED",
      status: 422,
    });
    await submitCompanyVerification(ctx, org, companyInput);
    await expect(assertCanRecruit(ctx, org)).rejects.toMatchObject({
      code: "VERIFICATION_REQUIRED",
    });

    await db
      .update(organizationProfiles)
      .set({ verificationStatus: "restricted" })
      .where(eq(organizationProfiles.organizationId, org));
    await expect(assertCanRecruit(ctx, org)).rejects.toMatchObject({
      code: "VERIFICATION_REQUIRED",
    });

    await db
      .update(organizationProfiles)
      .set({ verificationStatus: "verified" })
      .where(eq(organizationProfiles.organizationId, org));
    await expect(assertCanRecruit(ctx, org)).resolves.toBeDefined();
  });

  it("rejects analysts and suspended users even in verified companies", async () => {
    const owner = await createUser(db);
    const analyst = await createUser(db);
    const suspended = await createUser(db, { status: "suspended" });
    const org = await createOrganization(db, owner);
    await addMember(db, org, analyst, "analyst");
    await addMember(db, org, suspended, "recruiter");
    await db
      .update(organizationProfiles)
      .set({ verificationStatus: "verified" })
      .where(eq(organizationProfiles.organizationId, org));
    await expect(assertCanRecruit(await ctxFor(db, analyst), org)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(assertCanRecruit(await ctxFor(db, suspended), org)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("owners and staff", () => {
  it("counts owners including multi-role members", async () => {
    const owner = await createUser(db);
    const coOwner = await createUser(db);
    const org = await createOrganization(db, owner);
    expect(await countOwners(db, org)).toBe(1);
    await addMember(db, org, coOwner, "finance, owner");
    expect(await countOwners(db, org)).toBe(2);
  });

  it("hides staff capabilities from non-staff and requires MFA when configured", async () => {
    const regular = await createUser(db);
    const moderator = await createUser(db, { staffRole: "moderator" });
    const moderatorWithMfa = await createUser(db, {
      staffRole: "moderator",
      twoFactorEnabled: true,
    });
    const regularCtx = await ctxFor(db, regular);
    expect(() => requireStaff(regularCtx, "verification:decide")).toThrow(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
    const noMfa = await ctxFor(db, moderator, true);
    expect(() => requireStaff(noMfa, "verification:decide")).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    const withMfa = await ctxFor(db, moderatorWithMfa, true);
    expect(() => requireStaff(withMfa, "verification:decide")).not.toThrow();
    expect(() => requireStaff(withMfa, "staff:manage")).toThrow(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
  });
});
