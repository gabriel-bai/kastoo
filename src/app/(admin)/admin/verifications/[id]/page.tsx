import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ClaimButton, DecisionForm } from "@/components/admin/decision-form";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { isAppError } from "@/lib/errors";
import { getVerificationDetail } from "@/modules/administration/service";
import { COMPANY_REASON_CODES, TALENT_REASON_CODES } from "@/modules/administration/validators";
import { requireServiceContext } from "@/modules/auth/session";
import { todayUtc } from "@/modules/talents/service";
import { ageOn } from "@/modules/talents/validators";

export default async function VerificationDetailPage({
  params,
}: PageProps<"/admin/verifications/[id]">) {
  const { id } = await params;
  const ctx = await requireServiceContext(`/admin/verifications/${id}`);
  const [t, tTalent, tCompany, format] = await Promise.all([
    getTranslations("admin"),
    getTranslations("talentApp"),
    getTranslations("company"),
    getFormatter(),
  ]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const detail = await getVerificationDetail(ctx, id).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const { record, talent, company } = detail;
  const isTalent = record.subjectType === "talent_profile";

  const rows: Array<[string, string]> = talent
    ? [
        [tTalent("verificationTitle"), talent.profile.displayName ?? "—"],
        [t("fields.email"), talent.email],
        [t("fields.emailVerified"), talent.emailVerified ? t("yes") : t("no")],
        [
          t("fields.age"),
          talent.profile.dateOfBirth ? String(ageOn(talent.profile.dateOfBirth, todayUtc())) : "—",
        ],
        [
          "",
          [talent.profile.headline, talent.profile.city, talent.profile.countryCode]
            .filter(Boolean)
            .join(" · "),
        ],
      ]
    : company
      ? [
          [t("fields.legalName"), company.profile.legalName ?? "—"],
          [t("fields.siren"), company.profile.siren ?? "—"],
          [t("fields.siret"), company.profile.siret ?? "—"],
          [t("fields.industry"), company.profile.industry ?? "—"],
          [t("fields.website"), company.profile.website ?? "—"],
        ]
      : [];

  return (
    <div className="grid max-w-3xl gap-8">
      <Link
        href={`/admin?queue=${isTalent ? "talents" : "companies"}`}
        className="text-sm underline underline-offset-4"
      >
        ← {t("back")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isTalent ? (talent?.profile.displayName ?? "—") : (company?.name ?? "—")}
        </h1>
        {talent ? (
          <StatusBadge
            status={talent.profile.status}
            label={tTalent(`status.${talent.profile.status}`)}
          />
        ) : null}
        {company ? (
          <StatusBadge
            status={company.profile.verificationStatus}
            label={tCompany(`status.${company.profile.verificationStatus}`)}
          />
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {t("submittedAt")}{" "}
        {format.dateTime(record.createdAt, { dateStyle: "medium", timeStyle: "short" })}
      </p>

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[12rem_1fr]">
        {rows.map(([k, v], i) => (
          <div key={i} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {talent?.profile.bio ? (
        <p className="text-sm whitespace-pre-line">{talent.profile.bio}</p>
      ) : null}

      <section aria-labelledby="checks-title">
        <h2 id="checks-title" className="mb-3 font-semibold">
          {t("checks")}
        </h2>
        <ul className="grid gap-2 text-sm">
          {Object.entries(record.checks ?? {}).map(([name, check]) => (
            <li key={name} className="flex flex-wrap items-center gap-2">
              <Badge tone={check.passed ? "success" : "warning"}>
                {check.passed ? t("passed") : t("failed")}
              </Badge>
              <span className="font-mono text-xs">{name}</span>
              {check.detail ? (
                <span className="text-muted-foreground">— {check.detail}</span>
              ) : null}
            </li>
          ))}
        </ul>
        {!isTalent ? <Alert tone="info" className="mt-4" title={t("registryNote")} /> : null}
      </section>

      {record.status === "pending" ? (
        <section
          aria-labelledby="decision-title"
          className="grid gap-4 rounded-lg border border-border p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="decision-title" className="font-semibold">
              {t("decision")}
            </h2>
            {record.assignedTo === ctx.actor.userId ? (
              <Badge>{t("claimed")}</Badge>
            ) : (
              <ClaimButton id={record.id} />
            )}
          </div>
          <DecisionForm
            id={record.id}
            subject={record.subjectType === "talent_profile" ? "talent_profile" : "organization"}
            decisions={
              isTalent
                ? ["approve", "request_changes", "reject"]
                : ["verify", "request_changes", "restrict"]
            }
            reasons={isTalent ? TALENT_REASON_CODES : COMPANY_REASON_CODES}
          />
        </section>
      ) : (
        <Alert
          tone={record.status === "approved" ? "success" : "warning"}
          title={`${t("decided")} ${t(`verificationStatus.${record.status}`)} · ${
            record.reasonCode ? t(`reasons.${record.reasonCode}` as "reasons.other") : ""
          }`}
        >
          {record.notes}
        </Alert>
      )}
    </div>
  );
}
