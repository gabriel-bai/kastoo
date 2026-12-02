import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { InvitationResponse } from "@/components/company/invitation-response";
import { AppHeader, AppMain } from "@/components/layouts/app-header";
import { Alert } from "@/components/ui/alert";
import { isOrgRole } from "@/modules/auth/permissions";
import { getAuth } from "@/modules/auth/server";
import { requireServiceContext } from "@/modules/auth/session";

export default async function InvitationPage({ params }: PageProps<"/invitations/[id]">) {
  const { id } = await params;
  await requireServiceContext(`/invitations/${id}`);
  const [t, tCompany] = await Promise.all([
    getTranslations("invitation"),
    getTranslations("company"),
  ]);
  // Better Auth checks the invitation belongs to the signed-in (verified) email and is pending.
  const invitation = await getAuth()
    .api.getInvitation({ query: { id }, headers: await headers() })
    .catch(() => null);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader homeHref="/onboarding" />
      <AppMain>
        <div className="mx-auto grid max-w-lg gap-4">
          {invitation ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">
                {t("title", { org: invitation.organizationName })}
              </h1>
              <p className="text-muted-foreground">
                {t("body", {
                  role:
                    invitation.role && isOrgRole(invitation.role)
                      ? tCompany(`role.${invitation.role}`)
                      : (invitation.role ?? ""),
                })}
              </p>
              <InvitationResponse id={id} />
            </>
          ) : (
            <Alert tone="error" title={t("invalid")} />
          )}
        </div>
      </AppMain>
    </div>
  );
}
