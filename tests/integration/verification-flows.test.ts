import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import {
  auditLogs,
  organizationProfiles,
  talentProfileStatusHistory,
  talentProfiles,
  verifications,
} from "../../src/db/schema";
import {
  claimVerification,
  decideCompanyVerification,
  decideTalentVerification,
  listVerificationQueue,
} from "../../src/modules/administration/service";
import { submitCompanyVerification } from "../../src/modules/organizations/service";
import {
  ensureTalentDraft,
  submitTalentProfile,
  updateTalentDraft,
} from "../../src/modules/talents/service";
import {
  createOrganization,
  createTestDb,
  createUser,
  ctxFor,
  VALID_SIREN,
  VALID_SIRET,
} from "./support/db";

const { db, pool } = createTestDb();
afterAll(() => pool.end());

const NOW = new Date("2026-12-02T12:00:00Z");
const completeDraft = {
  displayName: "Camille D.",
  headline: "Beauty live host, FR/EN",
  bio: "Five years presenting skincare and makeup live.",
  dateOfBirth: "1995-04-12",
  city: "Lyon",
  countryCode: "fr",
};

async function submittedTalent() {
  const userId = await createUser(db);
  const ctx = await ctxFor(db, userId);
  await ensureTalentDraft(ctx);
  await updateTalentDraft(ctx, completeDraft);
  const profile = await submitTalentProfile(ctx, NOW);
  const [record] = await db
    .select()
    .from(verifications)
    .where(eq(verifications.subjectId, profile.id));
  return { userId, ctx, profile, verificationId: record!.id };
}

describe("talent onboarding and review (VER-01..03, VER-06)", () => {
  it("creates one draft per user, idempotently", async () => {
    const ctx = await ctxFor(db, await createUser(db));
    const a = await ensureTalentDraft(ctx);
    const b = await ensureTalentDraft(ctx);
    expect(a.id).toBe(b.id);
    expect(a.status).toBe("draft");
  });

  it("validates draft fields and refuses incomplete or under-18 submissions", async () => {
    const ctx = await ctxFor(db, await createUser(db));
    await expect(updateTalentDraft(ctx, { countryCode: "France" })).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    await ensureTalentDraft(ctx);
    await expect(submitTalentProfile(ctx, NOW)).rejects.toMatchObject({
      code: "BUSINESS_RULE_VIOLATION",
    });
    await updateTalentDraft(ctx, { ...completeDraft, dateOfBirth: "2008-12-03" }); // 17 on NOW
    await expect(submitTalentProfile(ctx, NOW)).rejects.toMatchObject({
      fieldErrors: { dateOfBirth: ["minimum_age"] },
    });
    await updateTalentDraft(ctx, { dateOfBirth: "2008-12-02" }); // 18 today
    await expect(submitTalentProfile(ctx, NOW)).resolves.toMatchObject({ status: "submitted" });
  });

  it("requires a verified email before submission", async () => {
    const ctx = await ctxFor(db, await createUser(db, { emailVerified: false }));
    await updateTalentDraft(ctx, completeDraft);
    await expect(submitTalentProfile(ctx, NOW)).rejects.toMatchObject({
      code: "VERIFICATION_REQUIRED",
    });
  });

  it("opens a queue item with automated checks, history and audit; locks editing", async () => {
    const { ctx, profile, verificationId } = await submittedTalent();
    const [record] = await db
      .select()
      .from(verifications)
      .where(eq(verifications.id, verificationId));
    expect(record).toMatchObject({ status: "pending", subjectType: "talent_profile" });
    expect(record!.checks?.minimum_age?.passed).toBe(true);
    const history = await db
      .select()
      .from(talentProfileStatusHistory)
      .where(eq(talentProfileStatusHistory.talentProfileId, profile.id));
    expect(history.map((h) => h.toStatus)).toEqual(["draft", "submitted"]);
    const audit = await db.select().from(auditLogs).where(eq(auditLogs.subjectId, profile.id));
    expect(audit.map((a) => a.action)).toContain("talent_profile.submitted");
    await expect(updateTalentDraft(ctx, { headline: "changed" })).rejects.toMatchObject({
      code: "BUSINESS_RULE_VIOLATION",
    });
  });

  it("lets a moderator approve with a reason code; only once", async () => {
    const { profile, verificationId } = await submittedTalent();
    const staff = await ctxFor(db, await createUser(db, { staffRole: "moderator" }));
    const queue = await listVerificationQueue(staff, "talent_profile");
    expect(queue.map((q) => q.id)).toContain(verificationId);

    await claimVerification(staff, verificationId);
    await decideTalentVerification(
      staff,
      verificationId,
      { decision: "approve", reasonCode: "meets_criteria" },
      NOW,
    );
    const [after] = await db.select().from(talentProfiles).where(eq(talentProfiles.id, profile.id));
    expect(after).toMatchObject({ status: "approved" });
    expect(after!.approvedAt?.toISOString()).toBe(NOW.toISOString());
    await expect(
      decideTalentVerification(
        staff,
        verificationId,
        { decision: "approve", reasonCode: "meets_criteria" },
        NOW,
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const audit = await db.select().from(auditLogs).where(eq(auditLogs.subjectId, profile.id));
    expect(audit.find((a) => a.action === "talent_profile.approve")).toMatchObject({
      actorType: "staff",
      reason: "meets_criteria",
    });
  });

  it("requests changes with actionable feedback, then accepts a resubmission", async () => {
    const { ctx, profile, verificationId } = await submittedTalent();
    const staff = await ctxFor(db, await createUser(db, { staffRole: "trust_safety" }));
    await expect(
      decideTalentVerification(staff, verificationId, {
        decision: "request_changes",
        reasonCode: "incomplete_profile",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT", fieldErrors: { notes: ["notes_required"] } });
    await decideTalentVerification(staff, verificationId, {
      decision: "request_changes",
      reasonCode: "incomplete_profile",
      notes: "Please describe the brands you have presented for.",
    });
    const [after] = await db.select().from(talentProfiles).where(eq(talentProfiles.id, profile.id));
    expect(after).toMatchObject({
      status: "changes_requested",
      reviewFeedback: "Please describe the brands you have presented for.",
    });
    await updateTalentDraft(ctx, { bio: "Updated bio with brand experience." });
    await expect(submitTalentProfile(ctx, NOW)).resolves.toMatchObject({ status: "submitted" });
  });

  it("denies non-staff, support staff, and self-review", async () => {
    const { userId, verificationId } = await submittedTalent();
    const decision = { decision: "approve", reasonCode: "meets_criteria" };
    await expect(
      decideTalentVerification(await ctxFor(db, await createUser(db)), verificationId, decision),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      decideTalentVerification(
        await ctxFor(db, await createUser(db, { staffRole: "support" })),
        verificationId,
        decision,
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await db
      .insert((await import("../../src/db/schema")).staffMembers)
      .values({ userId, role: "moderator" });
    await expect(
      decideTalentVerification(await ctxFor(db, userId), verificationId, decision),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("company verification (VER-04..06)", () => {
  it("validates identifiers, moves to pending, flags duplicate SIREN, and is decided by staff", async () => {
    const owner = await createUser(db);
    const org = await createOrganization(db, owner);
    const ctx = await ctxFor(db, owner);
    await expect(
      submitCompanyVerification(ctx, org, {
        legalName: "Acme",
        siren: "123456789",
        industry: "beauty",
        size: "solo",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT", fieldErrors: { siren: ["siren_invalid"] } });
    await expect(
      submitCompanyVerification(ctx, org, {
        legalName: "Acme",
        siren: VALID_SIREN,
        siret: "11111111111111",
        industry: "beauty",
        size: "solo",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });

    await submitCompanyVerification(ctx, org, {
      legalName: "Acme SAS",
      siren: "732 829 320",
      siret: VALID_SIRET,
      industry: "beauty",
      size: "11_50",
      website: "https://acme.example",
    });
    await expect(
      submitCompanyVerification(ctx, org, {
        legalName: "Acme SAS",
        siren: VALID_SIREN,
        industry: "beauty",
        size: "11_50",
      }),
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    const [profile] = await db
      .select()
      .from(organizationProfiles)
      .where(eq(organizationProfiles.organizationId, org));
    expect(profile).toMatchObject({
      verificationStatus: "pending",
      siren: VALID_SIREN,
      siret: VALID_SIRET,
    });

    const [record] = await db.select().from(verifications).where(eq(verifications.subjectId, org));
    expect(record!.checks?.official_registry?.passed).toBe(false); // never faked
    const staff = await ctxFor(db, await createUser(db, { staffRole: "moderator" }));
    await expect(
      decideCompanyVerification(staff, record!.id, {
        decision: "verify",
        reasonCode: "registry_mismatch",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await decideCompanyVerification(staff, record!.id, {
      decision: "verify",
      reasonCode: "registry_confirmed",
    });
    const [verified] = await db
      .select()
      .from(organizationProfiles)
      .where(eq(organizationProfiles.organizationId, org));
    expect(verified!.verificationStatus).toBe("verified");
  });

  it("returns a company to unverified on change requests so it can resubmit", async () => {
    const owner = await createUser(db);
    const org = await createOrganization(db, owner);
    const ctx = await ctxFor(db, owner);
    const input = { legalName: "Beta SAS", siren: VALID_SIREN, industry: "fashion", size: "2_10" };
    await submitCompanyVerification(ctx, org, input);
    const [record] = await db.select().from(verifications).where(eq(verifications.subjectId, org));
    expect(record!.checks?.siren_unique?.passed).toBe(false); // another test workspace used this SIREN
    const staff = await ctxFor(db, await createUser(db, { staffRole: "super_admin" }));
    await decideCompanyVerification(staff, record!.id, {
      decision: "request_changes",
      reasonCode: "incomplete_information",
      notes: "Please provide the SIRET of your head office.",
    });
    await expect(submitCompanyVerification(ctx, org, input)).resolves.toBeUndefined();
  });
});

describe("append-only records", () => {
  it("rejects updates and deletes on audit_logs", async () => {
    const appendOnly = {
      cause: expect.objectContaining({ message: expect.stringMatching(/append-only/) }),
    };
    await expect(db.update(auditLogs).set({ action: "tampered" })).rejects.toMatchObject(
      appendOnly,
    );
    await expect(db.delete(auditLogs)).rejects.toMatchObject(appendOnly);
  });
});
