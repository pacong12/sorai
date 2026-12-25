import { Hono } from "hono";
import { brand } from "../../config/brand";
import { BILL_ITEMS, INCLUDED_RECIPIENTS, pricesIn } from "../../domain/billing";
import { OCCASIONS, isOccasion } from "../../domain/occasions";
import type { AppEnv } from "../../env";
import { HELP_TOPICS, helpLanguages, helpTexts } from "../../i18n/help-guides";
import { LEGAL_PAGES, legalLanguages } from "../../i18n/legal-texts";
import { LOCALES, LOCALE_CODES, type Locale } from "../../i18n/locales";
import { howToPay, siteMessages } from "../../i18n/site-messages";
import { absoluteUrl } from "../../lib/assets";
import { pageUrl } from "../../lib/languages";
import { GUIDES_PATH, LEGAL_PATHS } from "../../views/marketing/site-shell";
import { listSuitedTemplates } from "../pages/template.repository";
import { REGIONS, type Region } from "../../domain/regions";
import { formatMoney } from "../../domain/money";
import { loadPriceTable } from "../payments/billing.repository";

/** What search engines and AI assistants read about the site as a whole. */
export const searchRoutes = new Hono<AppEnv>();

const ONE_HOUR = "public, max-age=3600";
const guidePaths = [GUIDES_PATH, ...HELP_TOPICS.map((topic) => `${GUIDES_PATH}/${topic}`)];
const catalogPaths = Object.keys(OCCASIONS).map((occasion) => `/catalog/${occasion}`);

// Guests' pages stay crawlable on purpose: their "noindex" only works when it can be read.
searchRoutes.get("/robots.txt", (c) => {
  c.header("Cache-Control", ONE_HOUR);
  return c.text(["User-agent: *", "Disallow: /api/", "Disallow: /dashboard/", "", `Sitemap: ${absoluteUrl("/sitemap.xml")}`, ""].join("\n"));
});

/** Every page in every language it is written in. A template is listed under the occasions it was drawn for, not under all of them. */
searchRoutes.get("/sitemap.xml", async (c) => {
  const templates = (await listSuitedTemplates(c.get("db"))).filter(({ occasion }) => isOccasion(occasion));
  const paths = ["/", "/pricing", ...catalogPaths, ...templates.map(({ occasion, code }) => `/catalog/${occasion}/${code}`)];
  const inLanguages = (path: string, languages: readonly Locale[]) => languages.map((locale) => pageUrl(path, locale));
  const urls = [...paths.flatMap((path) => inLanguages(path, LOCALE_CODES)), ...guidePaths.flatMap((path) => inLanguages(path, helpLanguages)), ...LEGAL_PAGES.flatMap((page) => inLanguages(LEGAL_PATHS[page], legalLanguages))];
  c.header("Cache-Control", ONE_HOUR);
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `<url><loc>${url.replaceAll("&", "&amp;")}</loc></url>`).join("\n")}\n</urlset>\n`, 200, { "Content-Type": "application/xml; charset=utf-8" });
});

const PRICED_IN: Record<Region, string> = { id: "in Indonesia (rupiah)", mid: "in low and middle income countries (US dollars)", high: "in all other countries (US dollars)" };

/** A plain summary for AI assistants (llmstxt.org), written from the same texts and prices as the site. */
searchRoutes.get("/llms.txt", async (c) => {
  const canPayDollars = c.get("polar") !== null;
  const m = siteMessages("en", canPayDollars);
  const { guides } = helpTexts("en", { howToPay: howToPay("en", canPayDollars) });
  const table = await loadPriceTable(c.get("db"));
  const priceList = (region: Region) => {
    const prices = pricesIn(region, table);
    const lines = BILL_ITEMS.map((item) => `- ${m.billItems[item]}: ${prices[item] === 0 ? "free" : formatMoney(prices[item], prices.currency, "en")}${item === "photo" ? " each" : ""}`);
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
      `## Questions\n${m.faq.map(([question, answer]) => `- ${question} ${answer}`).join("\n")}`,
      `## More\n${[link(m.navPricing, "/pricing", "prices, an example bill and questions"), ...LEGAL_PAGES.map((page) => link(m.legal[page], LEGAL_PATHS[page], "legal text"))].join("\n")}\n- Languages: ${Object.values(LOCALES).join(", ")}. Add ?lang= and the language code to any address.\n- Contact: ${brand.supportEmail}`,
      "",
    ].join("\n\n"),
  );
});
