import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { chooseExperienceAction } from "@/app/actions/onboarding";
import { Button } from "@/components/ui/button";
import { requireServiceContext } from "@/modules/auth/session";
import { getUserProfile } from "@/modules/onboarding/service";
import { listOwnWorkspaces } from "@/modules/organizations/service";
import { getOwnTalentProfile } from "@/modules/talents/service";
import { EDITABLE_STATUSES } from "@/modules/talents/state-machine";

/** Routes a signed-in user to the right next step; asks for the experience when unknown. */
export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const ctx = await requireServiceContext("/onboarding");
  const t = await getTranslations("onboarding");
  const profile = await getUserProfile(ctx);
  const { experience: hinted } = await searchParams;

  if (ctx.actor.staffRole && !profile?.primaryExperience) redirect("/admin");

  if (profile?.primaryExperience === "talent") {
    const talent = await getOwnTalentProfile(ctx);
    redirect(
      !talent || EDITABLE_STATUSES.includes(talent.status) ? "/onboarding/talent" : "/talent-app",
    );
  }
  if (profile?.primaryExperience === "company") {
    const [first] = await listOwnWorkspaces(ctx);
    redirect(first ? `/company/${first.slug}` : "/onboarding/company");
  }

  const preselected = hinted === "company" ? "company" : "talent";
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("chooseTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("chooseLead")}</p>
      <form action={chooseExperienceAction} className="mt-8 grid gap-4">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">{t("chooseTitle")}</legend>
          {(["talent", "company"] as const).map((value) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col gap-1 rounded-lg border border-input bg-background p-5 has-checked:border-foreground has-checked:ring-2 has-checked:ring-accent"
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="experience"
                  value={value}
                  defaultChecked={value === preselected}
                  className="accent-foreground"
                />
                {value === "talent" ? t("talentCardTitle") : t("companyCardTitle")}
              </span>
              <span className="text-sm text-muted-foreground">
                {value === "talent" ? t("talentCardBody") : t("companyCardBody")}
              </span>
            </label>
          ))}
        </fieldset>
        <div>
          <Button type="submit">{(await getTranslations("common"))("continue")}</Button>
        </div>
      </form>
    </>
  );
}
