import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ResendVerification } from "@/components/auth/resend-verification";

export default async function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  const t = await getTranslations("auth");
  const { email } = await searchParams;
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t("checkEmailTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("checkEmailBody")}</p>
      <ResendVerification email={typeof email === "string" ? email : ""} />
      <Link href="/sign-in" className="text-sm underline underline-offset-4">
        {t("backToSignIn")}
      </Link>
    </div>
  );
}
