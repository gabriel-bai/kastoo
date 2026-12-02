import { ArrowRight, BadgeCheck, LockKeyhole, ReceiptText } from "lucide-react";
import Link from "next/link";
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
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
          <span aria-hidden className="size-1.5 rounded-full bg-accent ring-1 ring-foreground" />
          {tCommon("betaBadge")}
        </p>
        <p className="mb-4 text-sm font-medium text-muted-foreground">{t("heroEyebrow")}</p>
        <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance md:text-7xl">
          {t("heroTitle")}
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground md:text-xl">
          {t("heroLead")}
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/sign-up?as=company"
            className={buttonVariants({ variant: "primary", size: "lg" })}
          >
            {t("ctaBrand")}
            <ArrowRight aria-hidden />
          </Link>
          <Link
            href="/sign-up?as=talent"
            className={buttonVariants({ variant: "accent", size: "lg" })}
          >
            {t("ctaTalent")}
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>

      {/* Core loop */}
      <section
        id="how-it-works"
        aria-labelledby="how-title"
        className="scroll-mt-20 border-y border-border bg-background"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="how-title" className="text-3xl font-semibold tracking-tight md:text-4xl">
            {t("loopTitle")}
          </h2>
          <p className="mt-3 max-w-xl text-muted-foreground">{t("loopLead")}</p>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-5">
            {LOOP_STEPS.map((step, index) => (
              <li key={step} className="bg-background p-6">
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-semibold">{t(`loop.${step}.title`)}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t(`loop.${step}.body`)}</p>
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
          className="scroll-mt-20 rounded-lg border border-border bg-background p-8"
        >
          <h2 id="brands-title" className="text-2xl font-semibold tracking-tight">
            {t("brandsTitle")}
          </h2>
          <p className="mt-4 text-muted-foreground">{t("brandsBody")}</p>
        </article>
        <article
          id="talents"
          aria-labelledby="talents-title"
          className="scroll-mt-20 rounded-lg bg-accent p-8 text-accent-foreground"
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
          <p className="mt-4 text-muted-foreground">{t("platformsBody")}</p>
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
        className="scroll-mt-20 border-t border-border bg-background"
      >
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="pricing-title" className="text-3xl font-semibold tracking-tight">
            {t("pricingTitle")}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{t("pricingBody")}</p>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 py-20">
        <h2 id="faq-title" className="text-3xl font-semibold tracking-tight">
          {t("faqTitle")}
        </h2>
        <div className="mt-8 divide-y divide-border border-y border-border">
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
                  className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-muted-foreground">{t(`faq.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Wordmark className="text-base text-foreground" />
          <p>{t("footerNote")}</p>
        </div>
      </footer>
    </>
  );
}
