"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/modules/auth/client";

const MIN_PASSWORD = 12;

export function SignUpForm({ defaultExperience }: { defaultExperience: "talent" | "company" }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [experience, setExperience] = useState(defaultExperience);
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = String(form.get("name") ?? "").trim();
        const email = String(form.get("email") ?? "").trim();
        const password = String(form.get("password") ?? "");
        setError(null);
        if (password.length < MIN_PASSWORD) {
          setPasswordError(t("auth.passwordTooShort"));
          return;
        }
        setPasswordError(null);
        startTransition(async () => {
          const { error: apiError } = await authClient.signUp.email({
            name,
            email,
            password,
            callbackURL: `/onboarding?experience=${experience}`,
          });
          if (apiError) {
            setError(
              apiError.status === 429
                ? t("common.rateLimited")
                : (apiError.message ?? t("common.unexpected")),
            );
            return;
          }
          router.push(`/check-email?email=${encodeURIComponent(email)}`);
        });
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{t("auth.iAm")}</legend>
        {(["talent", "company"] as const).map((value) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-3 rounded-md border border-input px-3 py-2.5 text-sm has-checked:border-foreground has-checked:bg-muted"
          >
            <input
              type="radio"
              name="experience"
              value={value}
              checked={experience === value}
              onChange={() => setExperience(value)}
              className="accent-foreground"
            />
            {value === "talent" ? t("auth.experienceTalent") : t("auth.experienceCompany")}
          </label>
        ))}
      </fieldset>
      <Field label={t("auth.name")}>
        <Input name="name" autoComplete="name" required minLength={2} maxLength={80} />
      </Field>
      <Field label={t("auth.email")}>
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t("auth.password")} hint={t("auth.passwordHint")} error={passwordError}>
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
        />
      </Field>
      {error ? <Alert tone="error" live title={error} /> : null}
      <Button type="submit" loading={pending}>
        {pending ? t("auth.creating") : t("auth.createAccount")}
      </Button>
    </form>
  );
}
