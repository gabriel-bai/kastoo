"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import {
  saveTalentDraftAction,
  submitTalentProfileAction,
  type DraftInput,
} from "@/app/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import type { FieldErrors } from "@/lib/errors";

const FIELDS = ["displayName", "headline", "bio", "dateOfBirth", "city", "countryCode"] as const;

export function TalentProfileForm({
  initial,
  countries,
}: {
  initial: DraftInput;
  countries: Array<{ code: string; name: string }>;
}) {
  const t = useTranslations();
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, startSaving] = useTransition();
  const [submitting, startSubmitting] = useTransition();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const lastSaved = useRef(JSON.stringify(initial));

  const read = (): DraftInput => {
    const data = new FormData(formRef.current ?? undefined);
    return Object.fromEntries(FIELDS.map((f) => [f, String(data.get(f) ?? "")])) as DraftInput;
  };

  const messageFor = (field: string): string | null => {
    const codes = errors[field];
    if (!codes?.length) return null;
    if (codes.includes("minimum_age")) return t("onboarding.minimumAge");
    if (codes.includes("Required")) return t("common.required");
    return codes[0] ?? null;
  };

  const save = () =>
    startSaving(async () => {
      const result = await saveTalentDraftAction(read());
      if (result.ok) {
        setSavedAt(result.data.savedAt);
        setErrors({});
        setFormError(null);
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.code === "INTERNAL" ? t("common.unexpected") : null);
      }
    });

  return (
    <form
      ref={formRef}
      className="grid gap-5"
      onBlur={() => {
        // Autosave when leaving a field if anything changed since the last save.
        const snapshot = JSON.stringify(read());
        if (snapshot !== lastSaved.current) {
          lastSaved.current = snapshot;
          save();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        startSubmitting(async () => {
          const result = await submitTalentProfileAction(read());
          if (result && !result.ok) {
            setErrors(result.fieldErrors ?? {});
            setFormError(
              result.fieldErrors?.dateOfBirth?.includes("minimum_age")
                ? t("onboarding.minimumAge")
                : result.code === "INTERNAL"
                  ? t("common.unexpected")
                  : t("onboarding.missingFields"),
            );
          }
        });
      }}
    >
      <Field label={t("onboarding.displayName")} error={messageFor("displayName")}>
        <Input
          name="displayName"
          defaultValue={initial.displayName}
          maxLength={80}
          autoComplete="name"
        />
      </Field>
      <Field
        label={t("onboarding.headline")}
        hint={t("onboarding.headlineHint")}
        error={messageFor("headline")}
      >
        <Input name="headline" defaultValue={initial.headline} maxLength={120} />
      </Field>
      <Field label={t("onboarding.bio")} hint={t("onboarding.bioHint")} error={messageFor("bio")}>
        <Textarea name="bio" defaultValue={initial.bio} maxLength={4000} rows={6} />
      </Field>
      <Field
        label={t("onboarding.dateOfBirth")}
        hint={t("onboarding.dateOfBirthHint")}
        error={messageFor("dateOfBirth")}
      >
        <Input
          name="dateOfBirth"
          type="date"
          defaultValue={initial.dateOfBirth}
          autoComplete="bday"
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("onboarding.city")} error={messageFor("city")}>
          <Input
            name="city"
            defaultValue={initial.city}
            maxLength={120}
            autoComplete="address-level2"
          />
        </Field>
        <Field label={t("onboarding.country")} error={messageFor("countryCode")}>
          <NativeSelect
            name="countryCode"
            defaultValue={initial.countryCode ?? ""}
            autoComplete="country"
          >
            <option value="">—</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      {formError ? <Alert tone="error" live title={formError} /> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={submitting}>
          {submitting ? t("onboarding.submitting") : t("onboarding.submitForReview")}
        </Button>
        <Button type="button" variant="outline" loading={saving} onClick={save}>
          {saving ? t("common.saving") : t("onboarding.saveDraft")}
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {savedAt && !saving ? t("onboarding.autosaved") : ""}
        </span>
      </div>
    </form>
  );
}
