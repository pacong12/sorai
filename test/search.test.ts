import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { LOCALE_CODES } from "../src/i18n/locales";
import { occasionGuide } from "../src/i18n/occasion-guides";
import { searchTexts } from "../src/i18n/search-texts";
import { siteMessages } from "../src/i18n/site-messages";
import { BASE_URL, createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const text = async (path: string) => (await h.request(path)).text();
const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
type Item = Record<string, unknown> & { "@type": string };
const factsOf = (html: string) => (JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? '{"@graph":[]}') as { "@graph": Item[] })["@graph"];

describe("T-058 search engines and AI assistants", () => {
  test("a page has one address per language and points at all the others", async () => {
    expect(canonicalOf(await text("/pricing?lang=en"))).toBe(`${BASE_URL}/pricing`);
    const html = await text("/pricing?lang=fr");
    expect(canonicalOf(html)).toBe(`${BASE_URL}/pricing?lang=fr`);
    for (const code of [...LOCALE_CODES, "x-default"]) expect(html).toContain(`hreflang="${code}" href="${BASE_URL}/pricing${code === "en" || code === "x-default" ? "" : `?lang=${code}`}"`);
  });

  test("a visitor whose language is unknown reads English, also at the plain address search engines keep", async () => {
    for (const language of ["", "sv-SE,sv;q=0.9"]) expect(await (await h.request("/pricing", { headers: { "accept-language": language } })).text()).toContain('<html lang="en"');
  });

  test("copies of a page name the original", async () => {
    expect(canonicalOf(await text("/catalog?lang=en"))).toBe(`${BASE_URL}/catalog/wedding`);
    expect(canonicalOf(await text("/catalog/wedding/invitation-wayang?format=book&view=phone&lang=en"))).toBe(`${BASE_URL}/catalog/wedding/invitation-wayang`);
    const terms = await text("/terms?lang=ja");
    expect(canonicalOf(terms)).toBe(`${BASE_URL}/terms`);
    expect(terms).not.toContain('rel="alternate" hreflang="ja"');
  });

  test("every occasion has its own title in every language", async () => {
    for (const locale of LOCALE_CODES) {
      const { catalog } = searchTexts(locale);
      const m = siteMessages(locale);
      const titles = Object.entries(m.occasions).map(([, name]) => catalog.invitation(name));
      expect(new Set(titles).size).toBe(titles.length);
    }
    expect(await text("/catalog/wedding?lang=id")).toContain("<title>Template undangan digital pernikahan · Wrenletters</title>");
    expect(await text("/catalog/eid_fitr?lang=en")).toContain("<title>Digital greeting cards: Eid al-Fitr · Wrenletters</title>");
  });

  test("T-068 every occasion page has words of its own in English and Indonesian, and none in a language they are not written in", async () => {
    const occasions = Object.keys(OCCASIONS).filter(isOccasion);
    const all: string[] = [];
    for (const locale of ["en", "id"] as const) {
      for (const occasion of occasions) {
        const guide = occasionGuide(locale, occasion);
        if (!guide) throw new Error(`No guide for ${locale} ${occasion}`);
        expect(guide.intro.length).toBeLessThanOrEqual(160);
        all.push(guide.intro, guide.wordingTitle, ...guide.tips, ...guide.wordings.map(([, words]) => words), ...guide.faq.flat());
        const html = await text(`/catalog/${occasion}?lang=${locale}`);
        expect(html).toContain(`<h2 class="font-display text-4xl font-bold tracking-tight text-balance">${guide.wordingTitle}</h2>`);
        expect(JSON.stringify(factsOf(html).find((item) => item["@type"] === "FAQPage"))).toContain(JSON.stringify(guide.faq[0]?.[0]));
      }
    }
    expect(all.filter((words, index) => all.indexOf(words) !== index)).toEqual([]);
    const german = await text("/catalog/wedding?lang=de");
    expect(german).not.toContain(occasionGuide("en", "wedding")?.wordingTitle ?? "");
    expect(german).not.toContain("FAQPage");
  });

  test("T-068 the homepage stays light, and template names are not Indonesian", async () => {
    const html = await text("/?lang=en");
    expect(html.length).toBeLessThan(250_000);
    expect(html).toContain("/assets/scenes/japan.svg");
    const { results } = await h.env.DB.prepare("SELECT name FROM templates WHERE is_active = 1").all<{ name: string }>();
    for (const { name } of results) expect(name).not.toMatch(/Gerbang|Pesta|Kembang|Gapura|Bulan|Toga|^Mawar/);
  });

  test("structured data repeats the page's own prices and questions, and claims no ratings", async () => {
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 41000 WHERE code = 'invitation'").run();
    const html = await text("/pricing?lang=en");
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 35000 WHERE code = 'invitation'").run();
    const facts = factsOf(html);
    expect(JSON.stringify(facts.find((item) => item["@type"] === "WebApplication"))).toContain('"price":41000,"priceCurrency":"IDR"');
    expect((facts.find((item) => item["@type"] === "FAQPage")?.mainEntity as unknown[]).length).toBe(siteMessages("en").faq.length);
    h.env.SAMPLE_TESTIMONIALS = "on";
    const landing = JSON.stringify(factsOf(await text("/?lang=en")));
    delete h.env.SAMPLE_TESTIMONIALS;
    expect(landing).toContain('"Organization"');
    expect(landing).not.toMatch(/aggregateRating|reviewRating|"review"/);
  });

  test("a template name cannot end the structured data element", async () => {
    const { name } = (await h.env.DB.prepare("SELECT name FROM templates WHERE code = 'invitation-wayang'").first<{ name: string }>()) ?? { name: "" };
    await h.env.DB.prepare("UPDATE templates SET name = '</script><b>x' WHERE code = 'invitation-wayang'").run();
    const html = await text("/catalog/wedding/invitation-wayang?lang=id");
    await h.env.DB.prepare("UPDATE templates SET name = ? WHERE code = 'invitation-wayang'").bind(name).run();
    expect(html).not.toContain("</script><b>x");
    expect(JSON.stringify(factsOf(html))).toContain("</script><b>x");
  });

  test("the sitemap lists pages that exist and are their own original, and nothing private", async () => {
    const res = await h.request("/sitemap.xml");
    expect(res.headers.get("content-type")).toContain("application/xml");
    const urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1] ?? "");
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.join("\n")).not.toMatch(/\/(u|c|app|api|dashboard|demo)\//);
    const plain = urls.filter((url) => !url.includes("?"));
    expect(plain.length).toBeGreaterThan(20);
    for (const url of [...plain, ...urls.filter((each) => each.endsWith("lang=id"))]) {
      const page = await h.request(url.slice(BASE_URL.length), { headers: { "accept-language": "" } });
      expect(page.status).toBe(200);
      expect(canonicalOf(await page.text())).toBe(url);
    }
  });

  test("template addresses are English", async () => {
    const { results } = await h.env.DB.prepare("SELECT code, kind FROM templates").all<{ code: string; kind: string }>();
    for (const { code, kind } of results) expect(code).toStartWith(`${kind}-`);
    expect(results.map(({ code }) => code).join(" ")).not.toMatch(/undangan|kartu|mawar|pesta|balon\b|kembang|toga/);
  });

  test("robots.txt lets every bot in, AI ones too, and guests' pages stay readable so their noindex works", async () => {
    const robots = await text("/robots.txt");
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain(`Sitemap: ${BASE_URL}/sitemap.xml`);
    expect(robots).not.toMatch(/Disallow: \/(u\/)?$/m);
    expect(await text("/demo/wedding/jawa/scroll")).toContain('content="noindex, nofollow"');
  });

  test("the summary for AI assistants follows the price list", async () => {
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 0 WHERE code = 'card'").run();
    const summary = await text("/llms.txt");
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 15000 WHERE code = 'card'").run();
    expect(summary).toContain("- Greeting card page: free");
    expect(summary).toContain("What is Wrenletters?");
  });

  test("only production may be listed", async () => {
    expect((await h.request("/")).headers.get("x-robots-tag")).toBe("noindex");
    h.env.SEARCH_INDEXING = "on";
    const headers = (await h.request("/")).headers;
    delete h.env.SEARCH_INDEXING;
    expect(headers.get("x-robots-tag")).toBeNull();
    const config = await Bun.file(new URL("../wrangler.jsonc", import.meta.url)).text();
    expect(config.match(/SEARCH_INDEXING/g)?.length).toBe(1);
    expect(config.indexOf("SEARCH_INDEXING")).toBeGreaterThan(config.indexOf('"production"'));
  });
});
