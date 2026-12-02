import { and, desc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { parseServerEnv } from "../../src/config/env";
import { emailDeliveries, member, organizationProfiles, user } from "../../src/db/schema";
import { buildAuth } from "../../src/modules/auth/factory";
import { testDatabaseUrl } from "./setup/database-url";
import { createTestDb } from "./support/db";

const { db, pool } = createTestDb();
afterAll(() => pool.end());

const env = parseServerEnv({
  APP_ENV: "test",
  APP_URL: "http://localhost:3100",
  BETTER_AUTH_URL: "http://localhost:3100",
  BETTER_AUTH_SECRET: "integration-test-secret-0000000000000000",
  DATABASE_URL: testDatabaseUrl(),
});
const auth = buildAuth(db, env, { withNextCookies: false });

async function signUpAndVerify(email: string, password = "correct-horse-battery-staple") {
  await auth.api.signUpEmail({ body: { name: "Alex Test", email, password } });
  await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
  const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
  const cookie = response.headers.get("set-cookie") ?? "";
  return new Headers({ cookie: cookie.split(";")[0]! });
}

describe("Better Auth integration (IDN-01, IDN-04, IDN-06)", () => {
  it("captures a localized verification email and blocks sign-in until verified", async () => {
    const email = `signup-${Date.now()}@example.test`;
    // Through the HTTP handler, as the browser does (locale comes from the request).
    const response = await auth.handler(
      new Request("http://localhost:3100/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "accept-language": "en",
          origin: "http://localhost:3100",
        },
        body: JSON.stringify({ name: "Alex", email, password: "correct-horse-battery-staple" }),
      }),
    );
    expect(response.status).toBe(200);
    const [delivery] = await db
      .select()
      .from(emailDeliveries)
      .where(eq(emailDeliveries.toAddress, email))
      .orderBy(desc(emailDeliveries.createdAt));
    expect(delivery).toMatchObject({
      template: "verify-email",
      status: "captured",
      provider: "capture",
      locale: "en",
    });
    expect(delivery!.capturedBody).toMatch(
      /http:\/\/localhost:3100\/api\/auth\/verify-email\?token=/,
    );

    await expect(
      auth.api.signInEmail({ body: { email, password: "correct-horse-battery-staple" } }),
    ).rejects.toMatchObject({ status: "FORBIDDEN" });
  });

  it("rejects passwords shorter than 12 characters", async () => {
    await expect(
      auth.api.signUpEmail({
        body: { name: "Short", email: `short-${Date.now()}@example.test`, password: "short-pass" },
      }),
    ).rejects.toBeDefined();
  });

  it("creates an unverified company profile when an organization is created", async () => {
    const headers = await signUpAndVerify(`owner-${Date.now()}@example.test`);
    const org = await auth.api.createOrganization({
      body: { name: "Hooked Org", slug: `hooked-${Date.now()}` },
      headers,
    });
    const [profile] = await db
      .select()
      .from(organizationProfiles)
      .where(eq(organizationProfiles.organizationId, org!.id));
    expect(profile?.verificationStatus).toBe("unverified");
  });

  it("keeps at least one owner and forbids granting ownership via role updates", async () => {
    const ownerHeaders = await signUpAndVerify(`own2-${Date.now()}@example.test`);
    const org = await auth.api.createOrganization({
      body: { name: "Owner Org", slug: `owner-org-${Date.now()}` },
      headers: ownerHeaders,
    });
    const [ownerMember] = await db.select().from(member).where(eq(member.organizationId, org!.id));

    await expect(
      auth.api.updateMemberRole({
        body: { memberId: ownerMember!.id, role: "admin", organizationId: org!.id },
        headers: ownerHeaders,
      }),
    ).rejects.toBeDefined();

    const otherEmail = `mate-${Date.now()}@example.test`;
    await signUpAndVerify(otherEmail);
    const [other] = await db.select().from(user).where(eq(user.email, otherEmail));
    const added = await auth.api.addMember({
      body: { userId: other!.id, role: "recruiter", organizationId: org!.id },
    });
    await expect(
      auth.api.updateMemberRole({
        body: { memberId: added!.id, role: "owner", organizationId: org!.id },
        headers: ownerHeaders,
      }),
    ).rejects.toMatchObject({ status: "FORBIDDEN" });
    const [stillRecruiter] = await db
      .select()
      .from(member)
      .where(and(eq(member.organizationId, org!.id), eq(member.userId, other!.id)));
    expect(stillRecruiter!.role).toBe("recruiter");
  });
});
