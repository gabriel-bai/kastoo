import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { TalentProfileForm } from "@/components/onboarding/talent-profile-form";
import { Alert } from "@/components/ui/alert";
import { localizedCountries } from "@/lib/countries";
import { requireServiceContext } from "@/modules/auth/session";
import { ensureTalentDraft } from "@/modules/talents/service";
import { EDITABLE_STATUSES } from "@/modules/talents/state-machine";

export default async function TalentOnboardingPage() {
  const ctx = await requireServiceContext("/onboarding/talent");
  const [t, tApp, locale] = await Promise.all([
    getTranslations("onboarding"),
    getTranslations("talentApp"),
    getLocale(),
  ]);
  const profile = await ensureTalentDraft(ctx);
  if (!EDITABLE_STATUSES.includes(profile.status)) redirect("/talent-app");

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("talentTitle")}</h1>
      <p className="mt-2 mb-8 text-muted-foreground">{t("talentLead")}</p>
      {profile.status === "changes_requested" && profile.reviewFeedback ? (
        <Alert tone="warning" title={tApp("feedback")} className="mb-6">
          {profile.reviewFeedback}
        </Alert>
      ) : null}
      <div className="rounded-lg border border-border bg-background p-6">
        <TalentProfileForm
          countries={localizedCountries(locale)}
          initial={{
            displayName: profile.displayName ?? "",
            headline: profile.headline ?? "",
            bio: profile.bio ?? "",
            dateOfBirth: profile.dateOfBirth ?? "",
            city: profile.city ?? "",
            countryCode: profile.countryCode ?? "",
          }}
        />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{t("comingNext")}</p>
    </>
  );
}
