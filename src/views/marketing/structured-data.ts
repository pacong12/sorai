import { brand } from "../../config/brand";
import type { Prices } from "../../domain/billing";
import { moneyValue } from "../../domain/money";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { absoluteUrl } from "../../lib/assets";
import { pageUrl } from "../../lib/languages";

/** schema.org facts for search engines and AI assistants. Only what the page itself says: no ratings, no sample reviews. */
export type StructuredData = Record<string, unknown>;

const organizationId = () => absoluteUrl("/#organization");

export const organization = (): StructuredData => ({
  "@type": "Organization",
  "@id": organizationId(),
  name: brand.name,
  legalName: brand.company.name,
  url: absoluteUrl("/"),
  logo: absoluteUrl("/brand/icon-512.png"),
  email: brand.supportEmail,
});

export const website = (locale: Locale): StructuredData => ({ "@type": "WebSite", name: brand.name, url: absoluteUrl("/"), inLanguage: locale, publisher: { "@id": organizationId() } });

/** The service with what one page of each kind costs. */
export const service = (prices: Prices, locale: Locale, m: SiteMessages): StructuredData => ({
  "@type": "WebApplication",
  name: brand.name,
  description: m.description,
  url: pageUrl("/", locale),
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web",
  inLanguage: locale,
  provider: { "@id": organizationId() },
  offers: (["invitation", "card"] as const).map((kind) => ({ "@type": "Offer", name: m.billItems[kind], price: moneyValue(prices[kind], prices.currency), priceCurrency: prices.currency, url: pageUrl("/pricing", locale) })),
});

export const faqPage = (questions: readonly (readonly string[])[]): StructuredData => ({
  "@type": "FAQPage",
  mainEntity: questions.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
});

type Place = { name: string; path: string };
const listItems = (places: readonly Place[], locale: Locale) => places.map(({ name, path }, index) => ({ "@type": "ListItem", position: index + 1, name, item: pageUrl(path, locale) }));

export const breadcrumbs = (places: readonly Place[], locale: Locale): StructuredData => ({ "@type": "BreadcrumbList", itemListElement: listItems([{ name: brand.name, path: "/" }, ...places], locale) });

export const templateList = (name: string, places: readonly Place[], locale: Locale): StructuredData => ({
  "@type": "ItemList",
  name,
  numberOfItems: places.length,
  itemListElement: places.map((place, index) => ({ "@type": "ListItem", position: index + 1, name: place.name, url: pageUrl(place.path, locale) })),
});
