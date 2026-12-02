"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { runAction, type ActionResult } from "@/lib/action-result";
import { AppError, fieldErrorsFromIssues } from "@/lib/errors";
import { getAuth } from "@/modules/auth/server";
import { requireServiceContext } from "@/modules/auth/session";
import { chooseExperience } from "@/modules/onboarding/service";
import { workspaceSchema } from "@/modules/organizations/validators";
import { submitTalentProfile, updateTalentDraft } from "@/modules/talents/service";

export async function chooseExperienceAction(formData: FormData): Promise<void> {
  const ctx = await requireServiceContext("/onboarding");
  const experience = await chooseExperience(ctx, formData.get("experience"), await getLocale());
  redirect(experience === "talent" ? "/onboarding/talent" : "/onboarding/company");
}

export interface DraftInput {
  displayName?: string;
  headline?: string;
  bio?: string;
  dateOfBirth?: string;
  city?: string;
  countryCode?: string;
}

/** Autosave / explicit save. Empty strings are treated as "not provided yet". */
export async function saveTalentDraftAction(
  input: DraftInput,
): Promise<ActionResult<{ savedAt: string }>> {
  const ctx = await requireServiceContext("/onboarding/talent");
  const cleaned = Object.fromEntries(
    Object.entries(input).filter(([, v]) => typeof v === "string" && v.trim() !== ""),
  );
  return runAction(async () => {
    await updateTalentDraft(ctx, cleaned);
    return { savedAt: new Date().toISOString() };
  }, ctx.requestId);
}

export async function submitTalentProfileAction(input: DraftInput): Promise<ActionResult> {
  const ctx = await requireServiceContext("/onboarding/talent");
  const cleaned = Object.fromEntries(
    Object.entries(input).filter(([, v]) => typeof v === "string" && v.trim() !== ""),
  );
  const result = await runAction(async () => {
    await updateTalentDraft(ctx, cleaned);
    await submitTalentProfile(ctx);
    return undefined;
  }, ctx.requestId);
  if (result.ok) redirect("/talent-app");
  return result;
}

export async function createWorkspaceAction(input: {
  name: string;
  slug: string;
}): Promise<ActionResult> {
  const ctx = await requireServiceContext("/onboarding/company");
  const result = await runAction(async () => {
    if (ctx.actor.status !== "active") throw new AppError("FORBIDDEN", "Account restricted.");
    const parsed = workspaceSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", "Invalid workspace.", {
        fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
      });
    }
    try {
      await getAuth().api.createOrganization({ body: parsed.data, headers: await headers() });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/slug/i.test(message) || /exists/i.test(message)) {
        throw new AppError("CONFLICT", "slug_taken", {
          fieldErrors: { slug: ["slug_taken"] },
          cause: error,
        });
      }
      throw error;
    }
    return parsed.data.slug;
  }, ctx.requestId);
  if (result.ok) redirect(`/company/${result.data}`);
  return result.ok ? { ok: true, data: undefined } : result;
}
