"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { inviteMemberAction } from "@/app/actions/company";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";

const ROLES = ["admin", "recruiter", "finance", "analyst"] as const;

export function InviteMemberForm({ orgSlug }: { orgSlug: string }) {
  const t = useTranslations();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  return (
    <form
      ref={formRef}
      className="grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await inviteMemberAction(orgSlug, {
            email: String(data.get("email") ?? ""),
            role: String(data.get("role") ?? ""),
          });
          if (result.ok) {
            formRef.current?.reset();
            setMessage({ tone: "success", text: t("company.invited") });
          } else {
            setMessage({
              tone: "error",
              text:
                result.code === "FORBIDDEN"
                  ? t("common.forbidden")
                  : result.fieldErrors
                    ? t("common.required")
                    : t("common.unexpected"),
            });
          }
        });
      }}
    >
      <Field label={t("company.inviteEmail")}>
        <Input name="email" type="email" required />
      </Field>
      <Field label={t("company.inviteRole")}>
        <NativeSelect name="role" defaultValue="recruiter">
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`company.role.${r}`)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" loading={pending}>
        {pending ? t("company.inviting") : t("company.invite")}
      </Button>
      {message ? (
        <Alert tone={message.tone} live title={message.text} className="sm:col-span-3" />
      ) : null}
    </form>
  );
}
