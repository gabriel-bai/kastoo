import { getTranslations } from "next-intl/server";
import { CreateWorkspaceForm } from "@/components/onboarding/create-workspace-form";
import { requireServiceContext } from "@/modules/auth/session";

export default async function CompanyOnboardingPage() {
  await requireServiceContext("/onboarding/company");
  const t = await getTranslations("onboarding");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("companyTitle")}</h1>
      <p className="mt-2 mb-8 text-muted-foreground">{t("companyLead")}</p>
      <div className="rounded-lg border border-border bg-background p-6">
        <CreateWorkspaceForm />
      </div>
    </>
  );
}
