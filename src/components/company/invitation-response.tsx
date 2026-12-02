"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { respondToInvitationAction } from "@/app/actions/invitations";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function InvitationResponse({ id }: { id: string }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const respond = (accept: boolean) =>
    startTransition(async () => {
      const result = await respondToInvitationAction(id, accept);
      setMessage(
        result.ok
          ? { tone: "success", text: t("invitation.declined") }
          : { tone: "error", text: t("invitation.invalid") },
      );
    });
  if (message?.tone === "success") return <Alert tone="success" live title={message.text} />;
  return (
    <div className="grid gap-4">
      <div className="flex gap-3">
        <Button loading={pending} onClick={() => respond(true)}>
          {t("invitation.accept")}
        </Button>
        <Button variant="outline" disabled={pending} onClick={() => respond(false)}>
          {t("invitation.decline")}
        </Button>
      </div>
      {message ? <Alert tone={message.tone} live title={message.text} /> : null}
    </div>
  );
}
