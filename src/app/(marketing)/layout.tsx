import { getTranslations } from "next-intl/server";
import { MarketingHeader } from "@/components/layouts/marketing-header";

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  const t = await getTranslations("common");
  return (
    <div className="bg-background-marketing flex min-h-full flex-1 flex-col">
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("skipToContent")}
      </a>
      <MarketingHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
