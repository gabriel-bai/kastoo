import { getFormatter, getTranslations } from "next-intl/server";
import { CompanyVerificationForm } from "@/components/company/company-verification-form";
import { InviteMemberForm } from "@/components/company/invite-member-form";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/ui/alert";
import { latestDecision } from "@/modules/administration/service";
import { isOrgRole, parseRoles, rolesGrant } from "@/modules/auth/permissions";
import { requireServiceContext } from "@/modules/auth/session";
import {
  getWorkspaceBySlug,
  listMembers,
  listPendingInvitations,
} from "@/modules/organizations/service";

export default async function CompanyOverviewPage({ params }: PageProps<"/company/[orgSlug]">) {
  const { orgSlug } = await params;
  const ctx = await requireServiceContext(`/company/${orgSlug}`);
  const [t, format] = await Promise.all([getTranslations("company"), getFormatter()]);
  const workspace = await getWorkspaceBySlug(ctx, orgSlug);
  const status = workspace.profile.verificationStatus;
  const roles = workspace.membership.roles;
  const canSubmit = rolesGrant(roles, "organization:update");
  const canInvite = rolesGrant(roles, "member:create");
  const [members, invitations, decision] = await Promise.all([
    listMembers(ctx, workspace.id),
    canInvite ? listPendingInvitations(ctx, workspace.id) : Promise.resolve([]),
    latestDecision(ctx, "organization", workspace.id),
  ]);

  const roleLabel = (raw: string) =>
    parseRoles(raw)
      .filter(isOrgRole)
      .map((r) => t(`role.${r}`))
      .join(", ");

  return (
    <div className="grid gap-10">
      <h1 className="text-3xl font-semibold tracking-tight">{t("overviewTitle")}</h1>

      <section aria-labelledby="verification-title" className="rounded-lg border border-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="verification-title" className="text-lg font-semibold">
            {t("verificationTitle")}
          </h2>
          <StatusBadge status={status} label={t(`status.${status}`)} />
        </div>
        <p className="mt-2 max-w-3xl text-muted-foreground">{t(`statusBody.${status}`)}</p>
        {status === "unverified" && decision?.status === "changes_requested" && decision.notes ? (
          <Alert tone="warning" title={t("feedback")} className="mt-4">
            {decision.notes}
          </Alert>
        ) : null}
        {status === "unverified" ? (
          <div className="mt-6 max-w-2xl">
            {canSubmit ? (
              <CompanyVerificationForm orgSlug={workspace.slug} />
            ) : (
              <Alert tone="info" title={t("onlyAdmins")} />
            )}
          </div>
        ) : null}
      </section>

      <section aria-labelledby="team-title" className="grid gap-4">
        <h2 id="team-title" className="text-lg font-semibold">
          {t("teamTitle")}
        </h2>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
            >
              <span>
                <span className="font-medium">{m.name}</span>
                <span className="ml-2 text-muted-foreground">{m.email}</span>
              </span>
              <span className="text-muted-foreground">{roleLabel(m.role)}</span>
            </li>
          ))}
        </ul>
        {canInvite ? (
          <div className="grid gap-4 rounded-lg border border-border p-5">
            <h3 className="font-medium">{t("inviteTitle")}</h3>
            <InviteMemberForm orgSlug={workspace.slug} />
            {invitations.length > 0 ? (
              <div>
                <h4 className="mb-2 text-sm font-medium">{t("pendingInvitations")}</h4>
                <ul className="grid gap-1 text-sm text-muted-foreground">
                  {invitations.map((inv) => (
                    <li key={inv.id}>
                      {inv.email} · {inv.role ? roleLabel(inv.role) : "—"} ·{" "}
                      {t("expires", {
                        date: format.dateTime(inv.expiresAt, { dateStyle: "medium" }),
                      })}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <p className="text-sm text-muted-foreground">{t("nextSteps")}</p>
    </div>
  );
}
