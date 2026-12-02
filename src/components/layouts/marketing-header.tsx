import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Wordmark } from "@/components/shared/wordmark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { Locale } from "@/i18n/config";

export async function MarketingHeader() {
  const [t, tTheme, tLocale, locale] = await Promise.all([
    getTranslations("nav"),
    getTranslations("theme"),
    getTranslations("locale"),
    getLocale(),
  ]);
  // Section anchors only: dedicated marketing pages and auth routes are linked once they exist
  // (no dead links — CLAUDE.md).
  const links = [
    { href: "#brands", label: t("brands") },
    { href: "#talents", label: t("talents") },
    { href: "#how-it-works", label: t("howItWorks") },
    { href: "#pricing", label: t("pricing") },
  ];
  return (
    <header className="border-border/70 bg-background-marketing/90 sticky top-0 z-40 border-b backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="text-xl" aria-label="kastoo.">
          <Wordmark />
        </Link>
        <nav aria-label={t("primary")} className="hidden md:block">
          <ul className="text-muted-foreground flex items-center gap-6 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-foreground transition-colors">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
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
        </div>
      </div>
    </header>
  );
}
