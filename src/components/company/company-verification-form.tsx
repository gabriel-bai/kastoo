"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { submitCompanyVerificationAction } from "@/app/actions/company";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import type { FieldErrors } from "@/lib/errors";

const SIZES = ["solo", "2_10", "11_50", "51_250", "251_1000", "1000_plus"] as const;
const KNOWN_ERRORS = new Set(["siren_invalid", "siret_invalid", "siret_siren_mismatch"]);

export function CompanyVerificationForm({ orgSlug }: { orgSlug: string }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");

  const errorFor = (field: string) => {
    const code = errors[field]?.[0];
    if (!code) return null;
    return KNOWN_ERRORS.has(code)
      ? t(`company.errors.${code}` as "company.errors.siren_invalid")
      : t("common.required");
  };

  if (status === "done") return <Alert tone="success" live title={t("company.submitted")} />;

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<
          string,
          string
        >;
        startTransition(async () => {
          const result = await submitCompanyVerificationAction(orgSlug, data);
          if (result.ok) return setStatus("done");
          setErrors(result.fieldErrors ?? {});
          setStatus(result.fieldErrors ? "idle" : "error");
        });
      }}
    >
      <Field label={t("company.legalName")} error={errorFor("legalName")}>
        <Input name="legalName" required maxLength={200} autoComplete="organization" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("company.siren")} hint={t("company.sirenHint")} error={errorFor("siren")}>
          <Input name="siren" required inputMode="numeric" maxLength={11} />
        </Field>
        <Field
          label={t("company.siret")}
          hint={t("company.siretHint")}
          error={errorFor("siret")}
          optionalLabel={t("common.optional")}
        >
          <Input name="siret" inputMode="numeric" maxLength={17} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("company.industry")} error={errorFor("industry")}>
          <Input name="industry" required maxLength={80} />
        </Field>
        <Field label={t("company.size")} error={errorFor("size")}>
          <NativeSelect name="size" required defaultValue="">
            <option value="" disabled>
              —
            </option>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {t(`company.sizes.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field
        label={t("company.website")}
        error={errorFor("website")}
        optionalLabel={t("common.optional")}
      >
        <Input
          name="website"
          type="url"
          placeholder="https://"
          maxLength={300}
          autoComplete="url"
        />
      </Field>
      {status === "error" ? <Alert tone="error" live title={t("common.unexpected")} /> : null}
      <div>
        <Button type="submit" loading={pending}>
          {pending ? t("company.submitting") : t("company.submitVerification")}
        </Button>
      </div>
    </form>
  );
}
