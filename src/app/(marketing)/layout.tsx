import { getTranslations } from "next-intl/server";
import { MarketingHeader } from "@/components/layouts/marketing-header";

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  const t = await getTranslations("common");
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background-marketing">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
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
