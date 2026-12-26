import { brand } from "../../config/brand";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { SaleNote } from "./sale";
import { CURRENCIES, type Currency } from "../../domain/regions";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { Faq } from "./faq";
import { PricingTable } from "./pricing-table";
import { BAND, ClosingBand, LegalLinks, SiteShell } from "./site-shell";
import { breadcrumbs, faqPage, organization, service } from "./structured-data";

/** The country is a guess, so the visitor can correct it. The choice is remembered (visitor-region.ts). */
function CurrencySwitch({ current, m }: { current: Currency; m: SiteMessages }) {
  return (
    <nav aria-label={m.currency} class="flex items-center gap-2">
      <span>{m.currency}</span>
      {CURRENCIES.map((currency) => (
        <a href={`/pricing?currency=${currency}`} rel="nofollow" aria-current={currency === current ? "true" : undefined} class={`btn min-h-11 px-4 ${currency === current ? "btn-primary" : "btn-ghost"}`}>
          {currency}
        </a>
      ))}
    </nav>
  );
}

export function PricingPage({ prices, sale, canPayDollars, locale, m }: Offer & { canPayDollars: boolean; locale: Locale; m: SiteMessages }) {
  return (
    <SiteShell title={`${m.pricingTitle} · ${brand.name}`} description={m.pricingDescription} locale={locale} m={m} path="/pricing" structuredData={[organization(), service(prices, locale, m), faqPage(m.faq), breadcrumbs([{ name: m.pricingTitle, path: "/pricing" }], locale)]}>
      <section class={BAND}>
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-12 pb-40">
          <h1 class="font-display text-5xl font-extrabold tracking-tight sm:text-7xl dark:text-secondary">{m.pricingTitle}</h1>
          <p class="max-w-2xl text-lg leading-relaxed">{m.pricingIntro}</p>
          <SaleNote sale={sale} locale={locale} m={m} />
          <CurrencySwitch current={prices.currency} m={m} />
          {prices.currency === "USD" && !canPayDollars && <p>{m.dollarsSoon}</p>}
        </div>
      </section>
      <div class="mx-auto -mt-28 w-full max-w-6xl px-5">
        <PricingTable prices={prices} sale={sale} m={m} locale={locale} />
        <LegalLinks m={m} />
      </div>
      <Faq title={m.faqTitle} questions={m.faq} />
      <ClosingBand m={m} />
    </SiteShell>
  );
}
