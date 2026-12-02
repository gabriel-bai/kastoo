"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { runAction, type ActionResult } from "@/lib/action-result";
import { AppError, fieldErrorsFromIssues } from "@/lib/errors";
import { requireOrgPermission } from "@/modules/auth/authorize";
import { INVITABLE_ROLES } from "@/modules/auth/permissions";
import { getAuth } from "@/modules/auth/server";
import { requireServiceContext } from "@/modules/auth/session";
import { getWorkspaceBySlug, submitCompanyVerification } from "@/modules/organizations/service";

export async function submitCompanyVerificationAction(
  orgSlug: string,
  input: Record<string, string>,
): Promise<ActionResult> {
  const ctx = await requireServiceContext(`/company/${orgSlug}`);
  const result = await runAction(async () => {
    const workspace = await getWorkspaceBySlug(ctx, orgSlug);
    await submitCompanyVerification(ctx, workspace.id, input);
    return undefined;
  }, ctx.requestId);
  if (result.ok) revalidatePath(`/company/${orgSlug}`);
  return result;
}

const inviteSchema = z.object({
  email: z.email(),
  // Ownership is never granted by invitation (owner transfer flow only, §9.3).
  role: z.enum(INVITABLE_ROLES),
});

export async function inviteMemberAction(
  orgSlug: string,
  input: { email: string; role: string },
): Promise<ActionResult> {
  const ctx = await requireServiceContext(`/company/${orgSlug}`);
  const result = await runAction(async () => {
    const workspace = await getWorkspaceBySlug(ctx, orgSlug);
    await requireOrgPermission(ctx, workspace.id, "member:create");
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError("INVALID_INPUT", "Invalid invitation.", {
        fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
      });
    }
    await getAuth().api.createInvitation({
      body: { email: parsed.data.email, role: parsed.data.role, organizationId: workspace.id },
      headers: await headers(),
    });
    return undefined;
  }, ctx.requestId);
  if (result.ok) revalidatePath(`/company/${orgSlug}`);
  return result;
}
