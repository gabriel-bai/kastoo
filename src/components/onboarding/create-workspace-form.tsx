"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { createWorkspaceAction } from "@/app/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/lib/errors";
import { slugify } from "@/modules/organizations/validators";

export function CreateWorkspaceForm() {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const slugError = errors.slug?.length
    ? errors.slug.includes("slug_taken")
      ? t("onboarding.slugTaken")
      : t("onboarding.slugInvalid")
    : null;

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await createWorkspaceAction({ name, slug });
          if (result && !result.ok) {
            setErrors(result.fieldErrors ?? {});
            setFormError(result.fieldErrors ? null : t("common.unexpected"));
          }
        });
      }}
    >
      <Field
        label={t("onboarding.workspaceName")}
        error={errors.name?.length ? t("common.required") : null}
      >
        <Input
          name="name"
          value={name}
          required
          minLength={2}
          maxLength={100}
          autoComplete="organization"
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
      </Field>
      <Field
        label={t("onboarding.workspaceSlug")}
        hint={t("onboarding.workspaceSlugHint")}
        error={slugError}
      >
        <Input
          name="slug"
          value={slug}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          minLength={3}
          maxLength={48}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase());
          }}
        />
      </Field>
      {formError ? <Alert tone="error" live title={formError} /> : null}
      <div>
        <Button type="submit" loading={pending}>
          {t("onboarding.createWorkspace")}
        </Button>
      </div>
    </form>
  );
}
