"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/modules/auth/client";

export function ForgotPasswordForm() {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
        startTransition(async () => {
          const { error } = await authClient.requestPasswordReset({
            email,
            redirectTo: "/reset-password",
          });
          // Same message whether or not the account exists (no enumeration).
          setResult(
            error?.status === 429
              ? { tone: "error", text: t("common.rateLimited") }
              : { tone: "success", text: t("auth.forgotSent") },
          );
        });
      }}
    >
      <Field label={t("auth.email")}>
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      {result ? <Alert tone={result.tone} live title={result.text} /> : null}
      <Button type="submit" loading={pending}>
        {pending ? t("auth.sending") : t("auth.sendLink")}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "done" | "invalid" | "short">(
    token ? "idle" : "invalid",
  );
  if (state === "done") {
    return (
      <div className="grid gap-4">
        <Alert tone="success" live title={t("auth.resetDone")} />
        <Link href="/sign-in" className="text-sm underline underline-offset-4">
          {t("auth.signIn")}
        </Link>
      </div>
    );
  }
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const newPassword = String(new FormData(event.currentTarget).get("password") ?? "");
        if (newPassword.length < 12) return setState("short");
        startTransition(async () => {
          const { error } = await authClient.resetPassword({ newPassword, token: token ?? "" });
          setState(error ? "invalid" : "done");
        });
      }}
    >
      <Field
        label={t("auth.newPassword")}
        hint={t("auth.passwordHint")}
        error={state === "short" ? t("auth.passwordTooShort") : null}
      >
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
        />
      </Field>
      {state === "invalid" ? (
        <Alert tone="error" live title={t("auth.resetInvalid")}>
          <Link href="/forgot-password" className="underline underline-offset-4">
            {t("auth.forgotTitle")}
          </Link>
        </Alert>
      ) : null}
      <Button type="submit" loading={pending} disabled={!token}>
        {t("auth.resetSubmit")}
      </Button>
    </form>
  );
}

export function TwoFactorForm() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
        startTransition(async () => {
          const { error: apiError } = await authClient.twoFactor.verifyTotp({ code });
          if (apiError)
            return setError(
              apiError.status === 429 ? t("common.rateLimited") : t("auth.invalidCode"),
            );
          router.replace("/onboarding");
          router.refresh();
        });
      }}
    >
      <Field label={t("auth.code")}>
        <Input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </Field>
      {error ? <Alert tone="error" live title={error} /> : null}
      <Button type="submit" loading={pending}>
        {pending ? t("auth.verifying") : t("auth.verify")}
      </Button>
    </form>
  );
}
