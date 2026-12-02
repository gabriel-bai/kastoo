"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/modules/auth/client";

export function ResendVerification({ email }: { email: string }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  return (
    <div className="grid gap-3">
      <Button
        variant="outline"
        loading={pending}
        disabled={!email}
        onClick={() =>
          startTransition(async () => {
            const { error } = await authClient.sendVerificationEmail({
              email,
              callbackURL: "/onboarding",
            });
            setMessage(
              error?.status === 429
                ? { tone: "error", text: t("common.rateLimited") }
                : { tone: "success", text: t("auth.resent") },
            );
          })
        }
      >
        {t("auth.resend")}
      </Button>
      {message ? <Alert tone={message.tone} live title={message.text} /> : null}
    </div>
  );
}
