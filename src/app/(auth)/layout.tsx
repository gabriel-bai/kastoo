import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/shared/wordmark";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const t = await getTranslations("common");
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background-marketing">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t("skipToContent")}
      </a>
      <header className="mx-auto w-full max-w-6xl px-5 py-5">
        <Link href="/" className="text-xl">
          <Wordmark />
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-5 pt-8 pb-20 md:pt-16">
        <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
