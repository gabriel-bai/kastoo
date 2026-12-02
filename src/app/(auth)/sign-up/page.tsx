import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/components/auth/sign-up-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("signUpTitle") };
}

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const t = await getTranslations("auth");
  const { as } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{t("signUpTitle")}</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("signUpLead")}</p>
      <SignUpForm defaultExperience={as === "company" ? "company" : "talent"} />
      <p className="mt-6 text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">
          {t("signIn")}
        </Link>
      </p>
    </>
  );
}
