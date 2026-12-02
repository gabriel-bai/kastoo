import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/actions/auth";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Wordmark } from "@/components/shared/wordmark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";

/**
 * Minimal authenticated shell (Slice 1). The full collapsible sidebar, command palette and global
 * search arrive with the first multi-page areas (UX-05).
 */
export async function AppHeader({ context, homeHref }: { context?: ReactNode; homeHref: string }) {
  const [t, tTheme, tLocale, locale] = await Promise.all([
    getTranslations("nav"),
    getTranslations("theme"),
    getTranslations("locale"),
    getLocale(),
  ]);
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={homeHref as never} className="text-lg">
            <Wordmark />
          </Link>
          {context ? (
            <span className="truncate text-sm text-muted-foreground">/ {context}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <LocaleSwitcher
            current={locale as Locale}
            labels={{ label: tLocale("label"), fr: tLocale("fr"), en: tLocale("en") }}
          />
          <ThemeToggle
            labels={{
              label: tTheme("label"),
              light: tTheme("light"),
              dark: tTheme("dark"),
              system: tTheme("system"),
            }}
          />
          <form action={signOutAction}>
            <Button type="submit" variant="ghost" size="sm">
              {t("signOut")}
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}

export async function AppMain({ children }: { children: ReactNode }) {
  const t = await getTranslations("common");
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t("skipToContent")}
      </a>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:py-12">
        {children}
      </main>
    </>
  );
}
