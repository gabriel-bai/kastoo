import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/shared/wordmark";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <main
      id="main"
      className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-4 px-5 py-24"
    >
      <Wordmark className="text-xl" />
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">{t("errors.notFoundTitle")}</h1>
      <p className="text-muted-foreground">{t("errors.notFoundBody")}</p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        {t("common.backHome")}
      </Link>
    </main>
  );
}
