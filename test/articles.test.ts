import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { brand } from "../src/config/brand";
import { type Article, type ArticleLanguage, articleLanguages, articleTexts, POSTS, publishedPosts } from "../src/i18n/articles";
import { NO_PICTURES, type Post } from "../src/i18n/articles/post";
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

const NOW = "2027-01-10T03:00:00.000Z";
const FIRST = "when-to-send-invitations";
/** One that is out on NOW and has pictures, and one that comes out months later. */
const OUT = "how-to-ask-for-rsvp";
const LATER = "halloween-party-invitation";
const find = (slug: string): Post => {
  const post = POSTS.find((each) => each.slug === slug);
  if (!post) throw new Error(`No article ${slug}`);
  return post;
};
const text = async (path: string) => (await h.visit(path)).text();
const linksOf = ({ sections }: Article) => sections.flatMap(([, , blocks]) => blocks).flatMap((block) => (typeof block === "object" && "link" in block ? [block.link[0]] : []));
const both = <T>(list: readonly Post[], read: (article: Article, post: Post, language: ArticleLanguage) => T): T[] => list.flatMap((post) => articleLanguages.map((language) => read(post[language], post, language)));

describe("T-137 the articles themselves", () => {
  test("each has its own address, title and description, in both languages, that fit a search result", () => {
    expect(POSTS.length).toBeGreaterThanOrEqual(160);
    expect(new Set(POSTS.map(({ slug }) => slug)).size).toBe(POSTS.length);
    for (const { slug } of POSTS) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const read of [({ title }: Article) => title, ({ intro }: Article) => intro]) {
      const found = both(POSTS, read);
      expect(new Set(found).size).toBe(found.length);
    }
    both(POSTS, ({ title, intro }, { slug }) => {
      expect(title.length, slug).toBeLessThanOrEqual(60);
      expect(intro.length, slug).toBeLessThanOrEqual(160);
      expect(intro.length, slug).toBeGreaterThanOrEqual(70);
    });
  });

  test("no day has two of them, and the dates run to the end of 2027", () => {
    const later = POSTS.filter(({ date }) => date > "2026-12-31").map(({ date }) => date);
    expect(new Set(later).size).toBe(later.length);
    for (const date of later) expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
    expect(later.toSorted().at(-1)).toBe("2027-12-31");
  });

  test("sections have their own addresses, nothing is left empty, and the text has no leftover marks", () => {
    both(POSTS, ({ sections }, { slug }, language) => {
      const name = `${slug} ${language}`;
      const anchors = sections.map(([anchor]) => anchor);
      expect(new Set(anchors).size, name).toBe(anchors.length);
      expect(sections.length, name).toBeGreaterThanOrEqual(3);
      for (const [anchor, heading, blocks] of sections) {
        expect(anchor && heading, name).toBeTruthy();
        expect(blocks.length, `${name} ${anchor}`).toBeGreaterThan(0);
      }
      expect(JSON.stringify(sections), name).not.toMatch(/undefined|placeholder|\bTODO\b|"[#>=@] /);
    });
  });

  test("a named template exists and was drawn for the occasion, and an article only leads to articles that are out by then", async () => {
    const { results } = await h.db.prepare("SELECT o.occasion || '/' || t.code AS look FROM templates t JOIN template_occasions o ON o.template_id = t.id WHERE t.is_active = 1").all<{ look: string }>();
    const looks = results.map((each) => each.look);
    for (const { slug, look } of POSTS) {
      if (look.includes("/") && !look.endsWith(`/${NO_PICTURES}`)) expect(looks, slug).toContain(look);
    }
    both(POSTS, (article, { slug, date }) => {
      for (const path of linksOf(article).filter((each) => each.startsWith("/blog/"))) expect(find(path.slice("/blog/".length)).date <= date, `${slug} to ${path}`).toBe(true);
    });
  });
});

describe("T-136 and T-137 the pages", () => {
  test("every page opens in both languages, with its own title, description and address", async () => {
    for (const language of articleLanguages) {
      const { texts } = articleTexts(language);
      const prefix = language === "en" ? "" : `/${language}`;
      const pages = [["/about", texts.about.intro], ["/blog", texts.blog.intro], ...[FIRST, OUT].map((slug) => [`/blog/${slug}`, find(slug)[language].intro] as const)] as const;
      for (const [path, intro] of pages) {
        const html = await text(`${path}?lang=${language}`);
        expect(html).toContain(`<link rel="canonical" href="${BASE_URL}${prefix}${path}"`);
        expect(html.replaceAll("&#39;", "'")).toContain(`<meta name="description" content="${intro}"`);
        expect(html).toContain(`lang="${language}" dir="ltr"`);
        expect(html).not.toContain("noindex");
        expect(html.match(/<h1/g)).toHaveLength(1);
      }
    }
    expect((await h.request("/blog/nothing-here")).status).toBe(404);
  });

  test("other languages read the English words, with one original address", async () => {
    const html = await text(`/ja/blog/${FIRST}`);
    expect(html).toContain('<html lang="ja"');
    expect(html).toContain('<article lang="en"');
    expect(html).toContain(`<link rel="canonical" href="${BASE_URL}/blog/${FIRST}"`);
  });

  test("an article cannot be opened or found before its day, and is there from then on", async () => {
    const { date } = find(LATER);
    const places = ["/blog", "/sitemap.xml", "/llms.txt"];
    expect((await h.request(`/blog/${LATER}`)).status).toBe(404);
    for (const place of places) expect(await text(place), place).not.toContain(LATER);
    h.setNow(`${date}T03:00:00.000Z`);
    try {
      expect((await h.visit(`/id/blog/${LATER}`)).status).toBe(200);
      for (const place of places) expect(await text(place), place).toContain(LATER);
    } finally {
      h.setNow(NOW);
    }
  });

  test("an article shows three designs that lead to a working example, and a picture for sharing", async () => {
    const html = await text(`/id/blog/${OUT}`);
    const demos = [...new Set([...html.matchAll(/href="([^"]*\/demo[^"]*)"/g)].map(([, path]) => path as string))];
    expect(demos).toHaveLength(3);
    for (const path of demos) expect((await h.visit(path.replaceAll("&amp;", "&"))).status, path).toBe(200);
    const picture = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? "";
    expect(picture).toStartWith(BASE_URL);
  });

  test("every link in the articles opens", async () => {
    h.setNow("2027-12-31T12:00:00.000Z");
    try {
      const links = new Set(both(POSTS, linksOf).flat());
      expect(links.size).toBeGreaterThan(20);
      for (const path of links) expect((await h.visit(path)).status, path).toBe(200);
    } finally {
      h.setNow(NOW);
    }
  });

  test("the about page names the company of the legal pages, and an article says when and by whom it was written", async () => {
    for (const language of articleLanguages) expect(JSON.stringify(articleTexts(language).texts.about)).toContain(brand.company.name);
    const html = await text(`/id/blog/${FIRST}`);
    const facts = (JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? "{}") as { "@graph": Record<string, unknown>[] })["@graph"];
    const { date } = find(FIRST);
    expect(facts.find((item) => item["@type"] === "BlogPosting")).toMatchObject({ datePublished: date, inLanguage: "id", url: `${BASE_URL}/id/blog/${FIRST}`, author: { "@id": `${BASE_URL}/#organization` } });
    expect(facts.some((item) => item["@id"] === `${BASE_URL}/#organization`)).toBe(true);
    expect(html).toContain(`<time datetime="${date}"`);
  });

  test("the footer, the sitemap and the summary for AI assistants lead to them", async () => {
    const [home, sitemap, summary] = await Promise.all([text("/id"), text("/sitemap.xml"), text("/llms.txt")]);
    for (const path of ["/about", "/blog"]) expect(home).toContain(`href="/id${path}"`);
    for (const path of ["/about", "/blog", ...publishedPosts(NOW).map(({ slug }) => `/blog/${slug}`)]) {
      for (const prefix of ["", "/id"]) expect(sitemap).toContain(`<loc>${BASE_URL}${prefix}${path}</loc>`);
      expect(sitemap).not.toContain(`<loc>${BASE_URL}/fr${path}</loc>`);
      if (path !== "/blog") expect(summary).toContain(`(${BASE_URL}${path})`);
    }
  });
});
