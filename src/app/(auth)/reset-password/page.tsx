import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/password-reset-forms";

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const t = await getTranslations("auth");
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && !error ? token : null;
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">{t("resetTitle")}</h1>
      <ResetPasswordForm token={valid} />
    </>
  );
}
