import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { listVerificationQueue } from "@/modules/administration/service";
import { requireServiceContext } from "@/modules/auth/session";

export default async function AdminHomePage({ searchParams }: PageProps<"/admin">) {
  const ctx = await requireServiceContext("/admin");
  const [t, format] = await Promise.all([getTranslations("admin"), getFormatter()]);
  const { queue } = await searchParams;
  const subject = queue === "companies" ? "organization" : "talent_profile";
  const items = await listVerificationQueue(ctx, subject);
  const tabs = [
    { key: "talents", label: t("talentQueue"), active: subject === "talent_profile" },
    { key: "companies", label: t("companyQueue"), active: subject === "organization" },
  ];

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("queues")}</h1>
      <nav aria-label={t("queues")} className="flex gap-2 border-b border-border">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin?queue=${tab.key}`}
            aria-current={tab.active ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground"
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b border-border">
              <th scope="col" className="py-2 font-medium">
                {t("subject")}
              </th>
              <th scope="col" className="py-2 font-medium">
                {t("submittedAt")}
              </th>
              <th scope="col" className="py-2 font-medium">
                {t("checks")}
              </th>
              <th scope="col" className="py-2 font-medium">
                {t("assigned")}
              </th>
              <th scope="col" className="py-2">
                <span className="sr-only">{t("open")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const checks = Object.values(item.checks ?? {});
              const failed = checks.filter((c) => !c.passed).length;
              return (
                <tr key={item.id} className="border-b border-border">
                  <td className="py-3 font-medium">{item.subjectLabel ?? "—"}</td>
                  <td className="py-3">
                    {format.dateTime(item.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td className="py-3">
                    <Badge tone={failed ? "warning" : "success"}>
                      {failed ? `${failed} ${t("failed")}` : t("passed")}
                    </Badge>
                  </td>
                  <td className="py-3 text-muted-foreground">
                    {item.assignedTo ? t("assigned") : t("unassigned")}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/verifications/${item.id}`}
                      aria-label={`${t("open")} — ${item.subjectLabel ?? ""}`}
                      className="font-medium underline underline-offset-4"
                    >
                      {t("open")}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
