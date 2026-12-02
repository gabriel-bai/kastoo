import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { requireServiceContext } from "@/modules/auth/session";
import { getOwnTalentProfile } from "@/modules/talents/service";
import { EDITABLE_STATUSES } from "@/modules/talents/state-machine";

export default async function TalentOverviewPage() {
  const ctx = await requireServiceContext("/talent-app");
  const t = await getTranslations("talentApp");
  const profile = await getOwnTalentProfile(ctx);
  if (!profile) redirect("/onboarding");

  const editable = EDITABLE_STATUSES.includes(profile.status);
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t("overviewTitle")}</h1>
      <section aria-labelledby="verification-title" className="rounded-lg border border-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="verification-title" className="text-lg font-semibold">
            {t("verificationTitle")}
          </h2>
          <StatusBadge status={profile.status} label={t(`status.${profile.status}`)} />
        </div>
        <p className="mt-2 text-muted-foreground">{t(`statusBody.${profile.status}`)}</p>
        {profile.reviewFeedback && ["changes_requested", "rejected"].includes(profile.status) ? (
          <Alert tone="warning" title={t("feedback")} className="mt-4">
            {profile.reviewFeedback}
          </Alert>
        ) : null}
        {editable ? (
          <Link href="/onboarding/talent" className={buttonVariants({ className: "mt-5" })}>
            {profile.status === "draft" ? t("continueProfile") : t("editProfile")}
          </Link>
        ) : null}
      </section>
      <p className="text-sm text-muted-foreground">{t("nextSteps")}</p>
    </div>
  );
}
