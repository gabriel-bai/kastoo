"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { runAction, type ActionResult } from "@/lib/action-result";
import { AppError } from "@/lib/errors";
import { getAuth } from "@/modules/auth/server";
import { requireServiceContext } from "@/modules/auth/session";

export async function respondToInvitationAction(
  id: string,
  accept: boolean,
): Promise<ActionResult> {
  const ctx = await requireServiceContext(`/invitations/${id}`);
  const result = await runAction(async () => {
    if (ctx.actor.status !== "active") throw new AppError("FORBIDDEN", "Account restricted.");
    const h = await headers();
    if (accept) {
      const accepted = await getAuth().api.acceptInvitation({
        body: { invitationId: id },
        headers: h,
      });
      const { organization } = await import("@/db/schema");
      const { eq } = await import("drizzle-orm");
      const [org] = await ctx.db
        .select({ slug: organization.slug })
        .from(organization)
        .where(eq(organization.id, accepted!.member.organizationId));
      return org?.slug ?? null;
    }
    await getAuth().api.rejectInvitation({ body: { invitationId: id }, headers: h });
    return null;
  }, ctx.requestId);
  if (result.ok && result.data) redirect(`/company/${result.data}`);
  return result.ok ? { ok: true, data: undefined } : result;
}
