import { getTranslations } from "next-intl/server";
import { TwoFactorForm } from "@/components/auth/password-reset-forms";

export default async function TwoFactorPage() {
  const t = await getTranslations("auth");
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t("twoFactorTitle")}</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("twoFactorLead")}</p>
      <TwoFactorForm />
    </>
  );
}
