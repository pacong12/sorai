import { brand } from "../../config/brand";
import type { Prices } from "../../domain/billing";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { Faq } from "./faq";
import { PricingTable } from "./pricing-table";
import { BAND, ClosingBand, SiteShell } from "./site-shell";
import { breadcrumbs, faqPage, organization, service } from "./structured-data";

export function PricingPage({ prices, locale, m }: { prices: Prices; locale: Locale; m: SiteMessages }) {
  return (
    <SiteShell title={`${m.pricingTitle} · ${brand.name}`} description={m.pricingDescription} locale={locale} m={m} path="/pricing" structuredData={[organization(), service(prices, locale, m), faqPage(m), breadcrumbs([{ name: m.pricingTitle, path: "/pricing" }], locale)]}>
      <section class={BAND}>
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-12 pb-40">
          <h1 class="font-display text-5xl font-extrabold tracking-tight sm:text-7xl dark:text-secondary">{m.pricingTitle}</h1>
          <p class="max-w-2xl text-lg leading-relaxed">{m.pricingIntro}</p>
        </div>
      </section>
      <div class="mx-auto -mt-28 w-full max-w-6xl px-5">
        <PricingTable prices={prices} m={m} locale={locale} />
      </div>
      <Faq m={m} />
      <ClosingBand m={m} />
    </SiteShell>
  );
}
