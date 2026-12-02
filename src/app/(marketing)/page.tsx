import { ArrowDown, BadgeCheck, LockKeyhole, ReceiptText } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/shared/wordmark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const LOOP_STEPS = ["discover", "recruit", "contract", "deliver", "pay"] as const;
const FAQ_KEYS = ["agency", "followers", "platforms", "where"] as const;

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const tCommon = await getTranslations("common");

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-28 md:pb-28">
        <p className="border-border bg-background text-muted-foreground mb-6 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs">
          <span aria-hidden className="bg-accent ring-foreground size-1.5 rounded-full ring-1" />
          {tCommon("betaBadge")}
        </p>
        <p className="text-muted-foreground mb-4 text-sm font-medium">{t("heroEyebrow")}</p>
        <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance md:text-7xl">
          {t("heroTitle")}
        </h1>
        <p className="text-muted-foreground mt-6 max-w-2xl text-lg text-pretty md:text-xl">
          {t("heroLead")}
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <a href="#brands" className={buttonVariants({ variant: "primary", size: "lg" })}>
            {t("ctaBrand")}
            <ArrowDown aria-hidden />
          </a>
          <a href="#talents" className={buttonVariants({ variant: "accent", size: "lg" })}>
            {t("ctaTalent")}
            <ArrowDown aria-hidden />
          </a>
        </div>
      </section>

      {/* Core loop */}
      <section
        id="how-it-works"
        aria-labelledby="how-title"
        className="border-border bg-background scroll-mt-20 border-y"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="how-title" className="text-3xl font-semibold tracking-tight md:text-4xl">
            {t("loopTitle")}
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl">{t("loopLead")}</p>
          <ol className="border-border bg-border mt-12 grid gap-px overflow-hidden rounded-lg border md:grid-cols-5">
            {LOOP_STEPS.map((step, index) => (
              <li key={step} className="bg-background p-6">
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-semibold">{t(`loop.${step}.title`)}</h3>
                <p className="text-muted-foreground mt-2 text-sm">{t(`loop.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Audiences */}
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-2">
        <article
          id="brands"
          aria-labelledby="brands-title"
          className="border-border bg-background scroll-mt-20 rounded-lg border p-8"
        >
          <h2 id="brands-title" className="text-2xl font-semibold tracking-tight">
            {t("brandsTitle")}
          </h2>
          <p className="text-muted-foreground mt-4">{t("brandsBody")}</p>
        </article>
        <article
          id="talents"
          aria-labelledby="talents-title"
          className="bg-accent text-accent-foreground scroll-mt-20 rounded-lg p-8"
        >
          <h2 id="talents-title" className="text-2xl font-semibold tracking-tight">
            {t("talentsTitle")}
          </h2>
          <p className="mt-4">{t("talentsBody")}</p>
        </article>
      </section>

      {/* Platforms + trust */}
      <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{t("platformsTitle")}</h2>
          <p className="text-muted-foreground mt-4">{t("platformsBody")}</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{t("trustTitle")}</h2>
          <ul className="mt-4 space-y-4">
            {(
              [
                ["verified", BadgeCheck],
                ["private", LockKeyhole],
                ["transparent", ReceiptText],
              ] as const
            ).map(([key, Icon]) => (
              <li key={key} className="flex gap-3">
                <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
                <span className="text-muted-foreground">{t(`trust.${key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Pricing (no invented numbers — OD-02) */}
      <section
        id="pricing"
        aria-labelledby="pricing-title"
        className="border-border bg-background scroll-mt-20 border-t"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="pricing-title" className="text-3xl font-semibold tracking-tight">
            {t("pricingTitle")}
          </h2>
          <p className="text-muted-foreground mt-4 max-w-2xl">{t("pricingBody")}</p>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 py-20">
        <h2 id="faq-title" className="text-3xl font-semibold tracking-tight">
          {t("faqTitle")}
        </h2>
        <div className="divide-border border-border mt-8 divide-y border-y">
          {FAQ_KEYS.map((key) => (
            <details key={key} className="group py-5">
              <summary
                className={cn(
                  "flex cursor-pointer list-none items-center justify-between gap-4 font-medium",
                  "[&::-webkit-details-marker]:hidden",
                )}
              >
                {t(`faq.${key}.q`)}
                <span
                  aria-hidden
                  className="text-muted-foreground text-xl leading-none transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="text-muted-foreground mt-3">{t(`faq.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-border border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-2 px-5 py-10 text-sm sm:flex-row sm:items-center sm:justify-between">
          <Wordmark className="text-foreground text-base" />
          <p>{t("footerNote")}</p>
        </div>
      </footer>
    </>
  );
}
