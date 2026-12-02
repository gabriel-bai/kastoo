import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AppHeader, AppMain } from "@/components/layouts/app-header";
import { Alert } from "@/components/ui/alert";
import { requireServiceContext } from "@/modules/auth/session";

/** Admin area: separate authorization (§8). Non-staff get a 404, not a hint that it exists. */
export default async function AdminLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireServiceContext("/admin");
  if (!ctx.actor.staffRole) notFound();
  const t = await getTranslations("admin");
  const mfaMissing = ctx.staffMfaRequired && !ctx.actor.twoFactorEnabled;
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader homeHref="/admin" context={t("title")} />
      <AppMain>
        {mfaMissing ? (
          // Staff actions are also refused server-side until 2FA is enabled (requireStaff).
          <Alert tone="error" title={t("mfaRequired")} />
        ) : (
          children
        )}
      </AppMain>
    </div>
  );
}
