import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { LOCALE_CODES } from "../src/i18n/locales";
import { occasionGuide } from "../src/i18n/occasion-guides";
import { templateTexts } from "../src/i18n/template-texts";
import { brand } from "../src/config/brand";
import type { ShareCard } from "../src/domain/share-card";
import { searchTexts } from "../src/i18n/search-texts";
import { siteMessages } from "../src/i18n/site-messages";
import { BASE_URL, createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
/** Letters of a description; the design and moment come first, so a cut loses only the price. */
const MOST_SHOWN = 190;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const text = async (path: string) => (await h.visit(path)).text();
const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
type Item = Record<string, unknown> & { "@type": string };
const factsOf = (html: string) => (JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? '{"@graph":[]}') as { "@graph": Item[] })["@graph"];

describe("T-058 search engines and AI assistants", () => {
  test("a page has one address per language and points at all the others", async () => {
    expect(canonicalOf(await text("/pricing?lang=en"))).toBe(`${BASE_URL}/pricing`);
    const html = await text("/pricing?lang=fr");
    expect(canonicalOf(html)).toBe(`${BASE_URL}/fr/pricing`);
    for (const code of [...LOCALE_CODES, "x-default"]) expect(html).toContain(`hreflang="${code}" href="${BASE_URL}${code === "en" || code === "x-default" ? "" : `/${code}`}/pricing"`);
  });

  test("a visitor whose language is unknown reads English, also at the plain address search engines keep", async () => {
    for (const language of ["", "sv-SE,sv;q=0.9"]) expect(await (await h.visit("/pricing", { headers: { "accept-language": language } })).text()).toContain('<html lang="en"');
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

  test("T-068 every occasion page has words of its own in every language, with tips and questions in English and Indonesian", async () => {
    const occasions = Object.keys(OCCASIONS).filter(isOccasion);
    const all: string[] = [];
    for (const locale of ["en", "id"] as const) {
      for (const occasion of occasions) {
        const guide = occasionGuide(locale, occasion);
        expect(guide.intro.length).toBeLessThanOrEqual(160);
        all.push(guide.intro, guide.wordingTitle, ...guide.tips, ...guide.wordings.map(([, words]) => words), ...guide.faq.flat());
        const html = await text(`/catalog/${occasion}?lang=${locale}`);
        expect(html).toContain(`<h2 class="font-display text-4xl font-bold tracking-tight text-balance">${guide.wordingTitle}</h2>`);
        expect(JSON.stringify(factsOf(html).find((item) => item["@type"] === "FAQPage"))).toContain(JSON.stringify(guide.faq[0]?.[0]));
      }
    }
    expect(all.filter((words, index) => all.indexOf(words) !== index)).toEqual([]);
    for (const locale of LOCALE_CODES) {
      const guides = occasions.map((occasion) => occasionGuide(locale, occasion));
      for (const { intro, wordings } of guides) {
        expect(intro.length).toBeLessThanOrEqual(160);
        expect(wordings.length).toBe(3);
      }
      const words = guides.flatMap(({ intro, wordings }) => [intro, ...wordings.map(([, text]) => text)]);
      expect(words.filter((each, index) => words.indexOf(each) !== index)).toEqual([]);
    }
    const german = await text("/de/catalog/wedding");
    const { intro, wordings } = occasionGuide("de", "wedding");
    expect(german).toContain(`<meta name="description" content="${intro}"`);
    expect(german).toContain(wordings[0]?.[1] ?? "missing");
    expect(german).not.toContain("FAQPage");
  });

  test("T-101 a template page is listed where it has a text of its own, and only for the occasions it was drawn for", async () => {
    const { results } = await h.env.DB.prepare("SELECT t.code FROM templates t WHERE t.kind = 'invitation' AND t.is_active = 1 AND t.id NOT IN (SELECT template_id FROM template_occasions WHERE occasion = 'wedding')").all<{ code: string }>();
    const unsuited = results[0]?.code ?? "missing";
    const sitemap = await text("/sitemap.xml");
    const robots = (html: string) => html.match(/<meta name="robots" content="([^"]+)"/)?.[1];
    for (const [path, listed] of [["/id/catalog/wedding/invitation-wayang", true], ["/fr/catalog/wedding/invitation-wayang", false], [`/id/catalog/wedding/${unsuited}`, false]] as const) {
      const html = await text(path);
      expect(robots(html)).toBe(listed ? undefined : "noindex, follow");
      expect(canonicalOf(html)).toBe(listed ? `${BASE_URL}${path}` : undefined);
      expect(sitemap.includes(`<loc>${BASE_URL}${path}</loc>`)).toBe(listed);
    }
    const html = await text("/id/catalog/wedding/invitation-wayang");
    expect(html).toContain(templateTexts("id")?.themes.jawa ?? "missing");
    expect(html).toContain('property="og:image" content="' + BASE_URL + '/catalog/wedding/invitation-wayang/card.png"');
    expect(html.match(/hreflang="[^"]+" href="http/g)).toHaveLength(3);
  });

  test("T-101 a shared template shows its own picture, or ours where none can be drawn", async () => {
    const path = "/catalog/wedding/invitation-wayang/card.png";
    expect((await h.request(path)).headers.get("location")).toBe("/brand/share.png");
    const cards: ShareCard[] = [];
    h.env.SHARE_PICTURE = async (card) => (cards.push(card), new Uint8Array([1]));
    const res = await h.request(path);
    delete h.env.SHARE_PICTURE;
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(cards[0]).toMatchObject({ theme: "jawa", title: "Wayang by Firefly Light", line: "Wrenletters" });
    expect((await h.request("/catalog/wedding/nope/card.png")).status).toBe(404);
  });

  test("T-101 a template and a guide show where they are, in the language of the page", async () => {
    const trail = (html: string) => [...(html.match(/<nav aria-label="Breadcrumb">.*?<\/nav>/s)?.[0] ?? "").matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    const french = await text("/fr/catalog/wedding/invitation-bali");
    expect(trail(french)).toEqual(["/fr", "/fr/catalog/wedding"]);
    expect(french).toMatch(/<li aria-current="page"[^>]*>Bali at First Light<\/li>/);
    expect(trail(await text("/id/docs/guests"))).toEqual(["/id", "/id/docs"]);
    expect(trail(await text("/fr/pricing"))).toEqual([]);
  });

  test("T-101 titles fit a search result, or leave the name of the site out", async () => {
    for (const locale of LOCALE_CODES) {
      const title = (await text(`/${locale}`)).match(/<title>([^<]+)</)?.[1] ?? "";
      if (title.endsWith("Wrenletters")) expect(title.replaceAll("&amp;", "&").length).toBeLessThanOrEqual(60);
    }
  });

  test("T-135 every listed design has a description of its own that fits a search result", async () => {
    const listed = [...(await text("/sitemap.xml")).matchAll(/<loc>([^<]+\/design-[^<]+)<\/loc>/g)].map((match) => (match[1] ?? "").slice(BASE_URL.length));
    expect(listed.length).toBeGreaterThan(400);
    // The Christmas cards in English, and one invitation in the other languages: a page takes a while to draw.
    const paths = listed.filter((path) => path.startsWith("/catalog/christmas/") || /^\/[a-z]{2}\/catalog\/baby_shower\/design-cradle$/.test(path));
    expect(paths.length).toBeGreaterThan(15);
    const descriptions: string[] = [];
    for (const path of paths) {
      const html = await (await h.request(path, { headers: { "accept-language": "" } })).text();
      const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
      expect(description.replaceAll("&amp;", "&").replaceAll("&#39;", "'").length, path).toBeWithin(30, MOST_SHOWN + 1);
      descriptions.push(description);
    }
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  test("T-101 IndexNow finds its key, and the script that uses it reads the same one", async () => {
    expect(await text(`/${brand.indexNowKey}.txt`)).toBe(brand.indexNowKey);
    expect(await Bun.file(new URL("../src/config/brand.ts", import.meta.url)).text()).toMatch(/indexNowKey: "[0-9a-f]{32}"/);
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
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 25000 WHERE code = 'invitation'").run();
    const facts = factsOf(html);
    expect(JSON.stringify(facts.find((item) => item["@type"] === "WebApplication"))).toContain('"price":41000,"priceCurrency":"IDR"');
    expect((facts.find((item) => item["@type"] === "FAQPage")?.mainEntity as unknown[]).length).toBe(siteMessages("en").faq.length);
    const landing = JSON.stringify(factsOf(await text("/?lang=en")));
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
    expect(urls.filter((url) => url.includes("?"))).toEqual([]);
    const checked = urls.filter((url) => !/^\/(ms|es|pt|fr|de|ar|hi|zh|ja|ko)(\/|$)/.test(url.slice(BASE_URL.length)) || url.endsWith("/catalog/wedding"));
    expect(checked.length).toBeGreaterThan(300);
    for (const url of checked) {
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
    // The dashboard is closed, except where an account starts (T-104).
    for (const line of ["Disallow: /app/", "Allow: /app/login", "Allow: /app/register"]) expect(robots.split("\n")).toContain(line);
    expect(await text("/demo/wedding/jawa/scroll")).toContain('content="noindex, nofollow"');
  });

  test("the summary for AI assistants follows the price list", async () => {
    const summary = await text("/llms.txt");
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
