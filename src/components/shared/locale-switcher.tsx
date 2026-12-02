"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocaleAction } from "@/i18n/actions";
import { LOCALES, type Locale } from "@/i18n/config";

export function LocaleSwitcher({
  current,
  labels,
}: {
  current: Locale;
  labels: { label: string } & Record<Locale, string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="text-muted-foreground inline-flex items-center gap-2 text-sm">
      <span className="sr-only">{labels.label}</span>
      <select
        value={current}
        disabled={pending}
        aria-busy={pending || undefined}
        onChange={(event) => {
          const next = event.target.value;
          startTransition(async () => {
            if (await setLocaleAction(next)) router.refresh();
          });
        }}
        className="border-input bg-background text-foreground h-8 rounded-md border px-2 text-sm"
      >
        {LOCALES.map((locale) => (
          <option key={locale} value={locale}>
            {labels[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
