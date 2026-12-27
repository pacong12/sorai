import type { Locale } from "../../i18n/locales";
import { searchTexts } from "../../i18n/search-texts";
import { sitePath } from "../../lib/languages";
import type { SiteMessages } from "../../i18n/site-messages";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import { Faq } from "./faq";
import { CardFan, OccasionGallery, SceneGallery, Steps } from "./landing-showcase";
import type { Offer } from "../../modules/discounts/discounts.repository";
import type { SiteReview } from "../../modules/reviews/reviews.repository";
import { Reviews } from "./reviews";
import { OwnDesign } from "./own-design";
import { SaleNote } from "./sale";
import { PricingTable, StartButtons } from "./pricing-table";
import { FeatureScene } from "./feature-scenes";
import { BAND, ClosingBand, LANDING_SCRIPT, LegalLinks, SECTIONS, pageTitle, SiteShell } from "./site-shell";
import { organization, service, website } from "./structured-data";

type LandingProps = Offer & { hasDomains: boolean; /** Wedding templates, for the gallery of countries. */ templates: readonly TemplateChoice[]; locale: Locale; m: SiteMessages; reviews: readonly SiteReview[] };

const container = "mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-20";
const heading = "font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl";

function Hero({ locale, m }: { locale: Locale; m: SiteMessages }) {
  return (
    <section class={`overflow-hidden ${BAND}`}>
      <div data-hero-copy class="mx-auto flex max-w-4xl flex-col items-center gap-6 px-5 pt-12 pb-14 text-center sm:pt-16">
        <h1 class="font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-7xl dark:text-secondary">{m.tagline}</h1>
        <p class="max-w-xl text-lg leading-relaxed text-pretty">{m.description}</p>
        <StartButtons m={m} locale={locale} />
      </div>
      {/* The side cards run past the bottom edge on purpose; the front card stays whole. */}
      <div class="pb-10">
        <CardFan locale={locale} m={m} />
      </div>
    </section>
  );
}

export function LandingPage({ hasDomains, templates, prices, sale, locale, m, reviews }: LandingProps) {
  return (
    <SiteShell title={pageTitle(searchTexts(locale).home)} description={m.description} locale={locale} m={m} path="/" scripts={[LANDING_SCRIPT]} structuredData={[organization(), website(locale), service(prices, locale, m)]}>
      <Hero locale={locale} m={m} />

      <section id={SECTIONS.occasions} class={container}>
        <h2 class={heading}>{m.occasionsTitle}</h2>
        <OccasionGallery m={m} locale={locale} />
      </section>

      <section class={container}>
        <h2 class={heading}>{m.scenesTitle}</h2>
        <SceneGallery templates={templates} locale={locale} />
        <a href={sitePath("/catalog", locale)} class="btn btn-primary min-h-13 self-center px-8 text-lg">
          {m.seeAll}
        </a>
      </section>

      <OwnDesign locale={locale} m={m} />

      <section id={SECTIONS.how} class={container}>
        <h2 class={heading}>{m.howTitle}</h2>
        <Steps locale={locale} m={m} />
      </section>

      <section class="bg-neutral text-neutral-content">
        <div class={container}>
          <h2 class={heading}>{m.featuresTitle}</h2>
          <dl class="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {m.features.map(([title, text], index) => (
              <div class="flex min-w-0 flex-col gap-2">
                <FeatureScene index={index} locale={locale} m={m} />
                <dt class="font-display text-2xl font-bold text-secondary">{title}</dt>
                <dd class="leading-relaxed opacity-90">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Reviews reviews={reviews} locale={locale} m={m} />

      <section class="bg-base-200">
        <div class={container}>
          <div class="flex flex-col gap-3">
            <h2 class={heading}>{m.pricingTitle}</h2>
            <p class="max-w-2xl text-lg">{m.pricingSubtitle}</p>
            <SaleNote sale={sale} locale={locale} m={m} />
          </div>
          <PricingTable hasDomains={hasDomains} prices={prices} sale={sale} m={m} locale={locale} />
          <a href={sitePath("/pricing", locale)} class="link link-primary self-start font-medium">
            {m.pricingLink}
          </a>
          <LegalLinks m={m} locale={locale} />
        </div>
      </section>

      <Faq title={m.faqTitle} questions={m.faq} />
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}
