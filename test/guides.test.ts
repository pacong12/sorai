import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { en as enDashboard } from "../src/i18n/dashboard/en";
import { id as idDashboard } from "../src/i18n/dashboard/id";
import { ms as msDashboard } from "../src/i18n/dashboard/ms";
import { HELP_TOPICS, helpLanguages, helpTexts, type HelpBlock, type HelpLanguage } from "../src/i18n/help-guides";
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

const text = async (path: string) => (await h.visit(path)).text();
const facts = { howToPay: "Pay here." };
const linesOf = (block: HelpBlock): readonly string[] => (typeof block === "string" ? [block] : "steps" in block ? block.steps : block.points);

describe("T-069 public guides", () => {
  test("every guide opens without an account, in every language it is written in", async () => {
    for (const language of helpLanguages) {
      const { title, guides } = helpTexts(language, facts);
      const index = await text(`/docs?lang=${language}`);
      expect(index).toContain(`<title>${title} · Wrenletters</title>`);
      for (const topic of HELP_TOPICS) {
        expect(index).toContain(`href="${language === "en" ? "" : `/${language}`}/docs/${topic}"`);
        const res = await h.visit(`/docs/${topic}?lang=${language}`);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain(`<article lang="${language}"`);
        expect(html).not.toContain("noindex");
        for (const [anchor] of guides[topic].sections) {
          expect(html).toContain(`href="#${anchor}"`);
          expect(html).toContain(`id="${anchor}"`);
        }
      }
    }
    expect((await h.request("/docs/nothing-here")).status).toBe(404);
  });

  test("other languages read the English guides, marked as English, with one original address", async () => {
    const html = await text("/docs/guests?lang=ja");
    expect(html).toContain('<html lang="ja"');
    expect(html).toContain('<article lang="en"');
    expect(html).toContain(`<link rel="canonical" href="${BASE_URL}/docs/guests"`);
    expect(html).not.toContain('rel="alternate" hreflang="ja"');
  });

  test("all languages cover the same points", () => {
    const shape = (language: HelpLanguage) => HELP_TOPICS.map((topic) => helpTexts(language, facts).guides[topic].sections.map(([anchor, , blocks]) => [anchor, blocks.map((block) => [typeof block === "string" ? "text" : Object.keys(block)[0], linesOf(block).length])]));
    for (const language of helpLanguages) expect(shape(language)).toEqual(shape("en"));
  });

  test("names on the screen are those of the dashboard and stand out", async () => {
    for (const [language, dashboard] of [["en", enDashboard], ["id", idDashboard], ["ms", msDashboard]] as const) {
      const { guides } = helpTexts(language, facts);
      // An odd number of asterisks would print one and mark the wrong words.
      for (const { sections } of Object.values(guides)) for (const [, , blocks] of sections) for (const line of blocks.flatMap(linesOf)) expect(line.split("*").length % 2).toBe(1);
      const html = await text(`/docs/guests?lang=${language}`);
      for (const name of [dashboard.addRecipient, dashboard.pasteTitle, dashboard.sendWhatsapp]) expect(html).toContain(`<strong class="font-semibold">${name}</strong>`);
      expect(html.match(/<article.*<\/article>/s)?.[0]).not.toContain("*");
    }
  });

  test("the payment guide gives the same answer as the pricing page", async () => {
    const answer = siteMessages("en").faq[1]?.[1] ?? "missing answer";
    expect(await text("/docs/payments?lang=en")).toContain(answer);
    expect(await text("/pricing?lang=en")).toContain(answer);
  });

  test("the site, the sitemap and the summary for AI assistants lead to the guides", async () => {
    for (const path of ["/", "/pricing", "/catalog"]) expect(await text(`${path}?lang=en`)).toContain('href="/docs"');
    const [sitemap, summary] = await Promise.all([text("/sitemap.xml"), text("/llms.txt")]);
    for (const path of ["/docs", ...HELP_TOPICS.map((topic) => `/docs/${topic}`)]) {
      expect(sitemap).toContain(`<loc>${BASE_URL}${path}</loc>`);
      for (const language of ["id", "ms"]) expect(sitemap).toContain(`<loc>${BASE_URL}/${language}${path}</loc>`);
      expect(sitemap).not.toContain(`<loc>${BASE_URL}/fr${path}</loc>`);
      if (path !== "/docs") expect(summary).toContain(`(${BASE_URL}${path})`);
    }
  });
});
