import { Hono } from "hono";
import { brand } from "../../config/brand";
import { BILL_ITEMS, INCLUDED_RECIPIENTS, pricesIn } from "../../domain/billing";
import { OCCASIONS, isOccasion } from "../../domain/occasions";
import { OF_ONE_MOMENT, ownSamples } from "../../domain/design/samples";
import type { AppEnv } from "../../env";
import { articleLanguages, articleTexts, publishedPosts } from "../../i18n/articles";
import { HELP_TOPICS, helpLanguages, helpTexts } from "../../i18n/help-guides";
import { plannerTexts } from "../../i18n/planner-texts";
import { LEGAL_PAGES, legalLanguages } from "../../i18n/legal-texts";
import { templateLanguages } from "../../i18n/template-texts";
import { LOCALES, LOCALE_CODES, type Locale } from "../../i18n/locales";
import { howToPay, siteMessages } from "../../i18n/site-messages";
import { absoluteUrl } from "../../lib/assets";
import { pageUrl } from "../../lib/languages";
import { ABOUT_PATH, articlePath, BLOG_PATH, GUIDES_PATH, LEGAL_PATHS, PLANNER_PATH } from "../../views/marketing/site-shell";
import { listSuitedTemplates } from "../pages/template.repository";
import { REGIONS, type Region } from "../../domain/regions";
import { formatMoney } from "../../domain/money";
import { loadPriceTable } from "../payments/billing.repository";

/** What search engines and AI assistants read about the site as a whole. */
export const searchRoutes = new Hono<AppEnv>();

const ONE_HOUR = "public, max-age=3600";
const guidePaths = [GUIDES_PATH, ...HELP_TOPICS.map((topic) => `${GUIDES_PATH}/${topic}`)];
/** Those that belong to one moment; the others say much the same on every occasion. */
const designPaths = Object.keys(OCCASIONS).flatMap((occasion) => ownSamples(occasion).filter((sample) => OF_ONE_MOMENT.includes(sample)).map((sample) => `/catalog/${occasion}/design-${sample}`));
const catalogPaths = Object.keys(OCCASIONS).map((occasion) => `/catalog/${occasion}`);

// Guests' pages stay crawlable on purpose: their "noindex" only works when it can be read.
searchRoutes.get("/robots.txt", (c) => {
  c.header("Cache-Control", ONE_HOUR);
  // Behind the login there is nothing to read, but the catalog links there with every template (T-104).
  return c.text(["User-agent: *", "Disallow: /api/", "Disallow: /dashboard/", "Disallow: /app/", "Allow: /app/login", "Allow: /app/register", "", `Sitemap: ${absoluteUrl("/sitemap.xml")}`, ""].join("\n"));
});

/** Proves to IndexNow (Bing, Yandex, Naver and others) that the list deploy/indexnow.sh sends is ours. Public by design. */
searchRoutes.get(`/${brand.indexNowKey}.txt`, (c) => c.text(brand.indexNowKey));

/** Every page in every language it has a text of its own in. A template is listed under the occasions it was drawn for, not under all of them. */
searchRoutes.get("/sitemap.xml", async (c) => {
  const templates = (await listSuitedTemplates(c.get("db"))).filter(({ occasion }) => isOccasion(occasion));
  const posts = publishedPosts(c.get("now")());
  const groups: [paths: string[], languages: readonly Locale[], changed: string][] = [
    [["/", "/pricing", PLANNER_PATH, ...catalogPaths, ...designPaths], LOCALE_CODES, brand.siteDate],
    [templates.map(({ occasion, code }) => `/catalog/${occasion}/${code}`), templateLanguages, brand.siteDate],
    [guidePaths, helpLanguages, brand.siteDate],
    [[ABOUT_PATH], articleLanguages, brand.aboutDate],
    [[BLOG_PATH], articleLanguages, posts[0]?.date ?? brand.siteDate],
    ...posts.map(({ slug, date }): [string[], readonly Locale[], string] => [[articlePath(slug)], articleLanguages, date]),
    [LEGAL_PAGES.map((page) => LEGAL_PATHS[page]), legalLanguages, brand.legalDate],
  ];
  const entries = groups.flatMap(([paths, languages, changed]) => paths.flatMap((path) => languages.map((locale) => `<url><loc>${pageUrl(path, locale)}</loc><lastmod>${changed}</lastmod></url>`)));
  c.header("Cache-Control", ONE_HOUR);
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`, 200, { "Content-Type": "application/xml; charset=utf-8" });
});

const PRICED_IN: Record<Region, string> = { id: "in Indonesia (rupiah)", my: "in Malaysia (ringgit)", in: "in India (rupees)", kr: "in South Korea (won)", eu: "in euro countries (euros)", mid: "in low and middle income countries (US dollars)", high: "in all other countries (US dollars)" };

/** A plain summary for AI assistants (llmstxt.org), written from the same texts and prices as the site. */
searchRoutes.get("/llms.txt", async (c) => {
  const hasPolar = c.get("polar") !== null;
  const m = siteMessages("en", hasPolar);
  const { guides } = helpTexts("en", { howToPay: howToPay("en", hasPolar) });
  const planner = plannerTexts("en");
  const { about } = articleTexts("en").texts;
  const table = await loadPriceTable(c.get("db"));
  const priceList = (region: Region) => {
    const prices = pricesIn(region, table);
    const lines = BILL_ITEMS.filter((item) => (item !== "domain" || c.get("domains") !== null) && ((item !== "bundle" && item !== "unbranded") || prices[item] > 0)).map((item) => `- ${m.billItems[item]}: ${prices[item] === 0 ? "free" : formatMoney(prices[item], prices.currency, "en")}${item === "photo" ? " each" : ""}`);
    return `## Prices ${PRICED_IN[region]}\n${lines.join("\n")}\n- Up to ${INCLUDED_RECIPIENTS} recipients are included.`;
  };
  const link = (name: string, path: string, note: string) => `- [${name}](${pageUrl(path, "en")}): ${note}`;
  const occasions = Object.entries(OCCASIONS).map(([occasion, { kind }]) => link(isOccasion(occasion) ? m.occasions[occasion] : occasion, `/catalog/${occasion}`, kind === "invitation" ? "digital invitation templates" : "digital greeting cards"));
  c.header("Cache-Control", ONE_HOUR);
  return c.text(
    [
      `# ${brand.name}`,
      `> ${m.description}`,
      `${brand.name} is a web service run by ${brand.company.name}, Indonesia. Nothing needs to be installed. Creating and previewing a page is free; publishing is paid once per page, with no subscription.`,
      `## Features\n${m.features.map(([name, text]) => `- ${name}: ${text}`).join("\n")}`,
      ...REGIONS.map(priceList),
      `## Occasions\n${occasions.join("\n")}`,
      `## Guides\n${HELP_TOPICS.map((topic) => link(guides[topic].title, `${GUIDES_PATH}/${topic}`, guides[topic].intro)).join("\n")}`,
      `## Articles\n${publishedPosts(c.get("now")()).map(({ slug, en }) => link(en.title, articlePath(slug), en.intro)).join("\n")}`,
      `## Questions\n${m.faq.map(([question, answer]) => `- ${question} ${answer}`).join("\n")}`,
      `## More\n${[link(about.title, ABOUT_PATH, about.intro), link(m.navPricing, "/pricing", "prices, an example bill and questions"), link(planner.planner, PLANNER_PATH, planner.pageIntro), ...LEGAL_PAGES.map((page) => link(m.legal[page], LEGAL_PATHS[page], "legal text"))].join("\n")}\n- Languages: ${Object.values(LOCALES).join(", ")}. Put the language code first in the path for another language, for example ${pageUrl("/pricing", "fr")}.\n- Contact: ${brand.supportEmail}`,
      "",
    ].join("\n\n"),
  );
});
