import { brand } from "../../config/brand";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { PlanRow } from "../../modules/payments/payments.repository";
import { PricingTable, StartButtons } from "./pricing-table";
import { SiteShell } from "./site-shell";

export function PricingPage({ plans, locale, m }: { plans: PlanRow[]; locale: Locale; m: SiteMessages }) {
  return (
    <SiteShell title={`${m.pricingTitle} · ${brand.name}`} description={m.pricingDescription} locale={locale} m={m} path="/harga">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-16">
        <section class="flex flex-col gap-3">
          <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">{m.pricingTitle}</h1>
          <p class="max-w-2xl text-lg opacity-70">{m.pricingIntro}</p>
        </section>
        <PricingTable plans={plans} m={m} locale={locale} />
        <section class="flex max-w-3xl flex-col gap-6">
          <h2 class="font-display text-3xl font-bold tracking-tight">{m.faqTitle}</h2>
          <dl class="flex flex-col gap-6">
            {m.faq.map(([question, answer]) => (
              <div class="flex flex-col gap-1">
                <dt class="font-semibold">{question}</dt>
                <dd class="leading-relaxed opacity-70">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        <StartButtons m={m} />
      </div>
    </SiteShell>
  );
}
