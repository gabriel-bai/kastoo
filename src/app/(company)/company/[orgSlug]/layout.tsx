import { notFound } from "next/navigation";
import { AppHeader, AppMain } from "@/components/layouts/app-header";
import { isAppError } from "@/lib/errors";
import { requireServiceContext } from "@/modules/auth/session";
import { getWorkspaceBySlug } from "@/modules/organizations/service";

export default async function CompanyLayout({
  children,
  params,
}: LayoutProps<"/company/[orgSlug]">) {
  const { orgSlug } = await params;
  const ctx = await requireServiceContext(`/company/${orgSlug}`);
  const workspace = await getWorkspaceBySlug(ctx, orgSlug).catch((error: unknown) => {
    if (isAppError(error) && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader homeHref={`/company/${workspace.slug}`} context={workspace.name} />
      <AppMain>{children}</AppMain>
    </div>
  );
}
