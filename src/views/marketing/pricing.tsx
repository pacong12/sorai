import type { Offer } from "../../modules/discounts/discounts.repository";
import { SaleNote } from "./sale";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { Faq } from "./faq";
import { PricingTable } from "./pricing-table";
import { BAND, ClosingBand, LANDING_SCRIPT, LegalLinks, pageTitle, SiteShell } from "./site-shell";
import { breadcrumbs, faqPage, organization, service } from "./structured-data";

/** Prices follow the country of the visitor (visitor-region.ts). Who really pays another way can say so at checkout. */
export function PricingPage({ hasDomains, prices, sale, canPayDollars, locale, m }: Offer & { hasDomains: boolean; canPayDollars: boolean; locale: Locale; m: SiteMessages }) {
  return (
    <SiteShell title={pageTitle(m.pricingTitle)} description={m.pricingDescription} locale={locale} m={m} path="/pricing" scripts={[LANDING_SCRIPT]} structuredData={[organization(), service(prices, locale, m), faqPage(m.faq), breadcrumbs([{ name: m.pricingTitle, path: "/pricing" }], locale)]}>
      <section class={BAND}>
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-12 pb-40">
          <h1 class="font-display text-5xl font-extrabold tracking-tight sm:text-7xl dark:text-secondary">{m.pricingTitle}</h1>
          <p class="max-w-2xl text-lg leading-relaxed">{m.pricingIntro}</p>
          <SaleNote sale={sale} locale={locale} m={m} />
          {prices.currency === "USD" && !canPayDollars && <p>{m.dollarsSoon}</p>}
        </div>
      </section>
      <div class="mx-auto -mt-28 w-full max-w-6xl px-5">
        <PricingTable hasDomains={hasDomains} prices={prices} sale={sale} m={m} locale={locale} />
        <LegalLinks m={m} locale={locale} />
      </div>
      <Faq title={m.faqTitle} questions={m.faq} />
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}
