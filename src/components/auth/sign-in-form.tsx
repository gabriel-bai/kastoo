"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/modules/auth/client";

export function SignInForm({ next }: { next: string }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const email = String(form.get("email") ?? "").trim();
        const password = String(form.get("password") ?? "");
        setError(null);
        startTransition(async () => {
          const { data, error: apiError } = await authClient.signIn.email({
            email,
            password,
            callbackURL: next,
          });
          if (apiError) {
            if (apiError.status === 403) setError(t("auth.emailNotVerified"));
            else if (apiError.status === 429) setError(t("common.rateLimited"));
            else setError(t("auth.invalidCredentials"));
            return;
          }
          // Two-factor users are redirected by the client plugin.
          if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return;
          window.location.assign(next);
        });
      }}
    >
      <Field label={t("auth.email")}>
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t("auth.password")}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="-mt-2 text-right text-sm">
        <Link
          href="/forgot-password"
          className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {t("auth.forgot")}
        </Link>
      </div>
      {error ? <Alert tone="error" live title={error} /> : null}
      <Button type="submit" loading={pending}>
        {pending ? t("auth.signingIn") : t("auth.signIn")}
      </Button>
    </form>
  );
}
