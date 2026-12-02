"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations();
  return (
    <main
      id="main"
      role="alert"
      className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-4 px-5 py-24"
    >
      <h1 className="text-3xl font-semibold tracking-tight">{t("errors.genericTitle")}</h1>
      <p className="text-muted-foreground">{t("errors.genericBody")}</p>
      {error.digest ? (
        <p className="text-muted-foreground font-mono text-xs">
          {t("errors.reference", { digest: error.digest })}
        </p>
      ) : null}
      <Button variant="outline" onClick={reset}>
        {t("common.retry")}
      </Button>
    </main>
  );
}
