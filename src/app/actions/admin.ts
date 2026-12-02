"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionResult } from "@/lib/action-result";
import {
  claimVerification,
  decideCompanyVerification,
  decideTalentVerification,
} from "@/modules/administration/service";
import { requireServiceContext } from "@/modules/auth/session";

export async function claimVerificationAction(id: string): Promise<ActionResult> {
  const ctx = await requireServiceContext(`/admin/verifications/${id}`);
  const result = await runAction(() => claimVerification(ctx, id), ctx.requestId);
  revalidatePath(`/admin/verifications/${id}`);
  return result;
}

export async function decideVerificationAction(
  id: string,
  subject: "talent_profile" | "organization",
  input: { decision: string; reasonCode: string; notes?: string },
): Promise<ActionResult> {
  const ctx = await requireServiceContext(`/admin/verifications/${id}`);
  const result = await runAction(
    () =>
      subject === "talent_profile"
        ? decideTalentVerification(ctx, id, input)
        : decideCompanyVerification(ctx, id, input),
    ctx.requestId,
  );
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath(`/admin/verifications/${id}`);
  }
  return result;
}
