"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { claimVerificationAction, decideVerificationAction } from "@/app/actions/admin";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { NativeSelect, Textarea } from "@/components/ui/input";

export function ClaimButton({ id }: { id: string }) {
  const t = useTranslations("admin");
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="sm"
      loading={pending}
      onClick={() => startTransition(async () => void (await claimVerificationAction(id)))}
    >
      {t("claim")}
    </Button>
  );
}

export function DecisionForm({
  id,
  subject,
  decisions,
  reasons,
}: {
  id: string;
  subject: "talent_profile" | "organization";
  decisions: readonly string[];
  reasons: readonly string[];
}) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const decisionKey =
    subject === "talent_profile" ? "admin.talentDecisions" : "admin.companyDecisions";

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const res = await decideVerificationAction(id, subject, {
            decision: String(data.get("decision")),
            reasonCode: String(data.get("reasonCode")),
            notes: String(data.get("notes") ?? "") || undefined,
          });
          setResult(
            res.ok
              ? { tone: "success", text: t("admin.decided") }
              : {
                  tone: "error",
                  text: res.fieldErrors
                    ? Object.values(res.fieldErrors).flat().join(", ")
                    : res.message,
                },
          );
        });
      }}
    >
      <Field label={t("admin.decision")}>
        <NativeSelect name="decision" required defaultValue="">
          <option value="" disabled>
            —
          </option>
          {decisions.map((d) => (
            <option key={d} value={d}>
              {t(`${decisionKey}.${d}` as "admin.talentDecisions.approve")}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={t("admin.reasonCode")}>
        <NativeSelect name="reasonCode" required defaultValue="">
          <option value="" disabled>
            —
          </option>
          {reasons.map((r) => (
            <option key={r} value={r}>
              {t(`admin.reasons.${r}` as "admin.reasons.other")}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={t("admin.notes")} hint={t("admin.notesHint")}>
        <Textarea name="notes" maxLength={2000} rows={4} />
      </Field>
      {result ? <Alert tone={result.tone} live title={result.text} /> : null}
      <div>
        <Button type="submit" loading={pending} disabled={result?.tone === "success"}>
          {pending ? t("admin.deciding") : t("admin.decide")}
        </Button>
      </div>
    </form>
  );
}
