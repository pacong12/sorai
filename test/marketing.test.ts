import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { brand } from "../src/config/brand";
import { validateSlug } from "../src/domain/slug";
import { siteMessages } from "../src/i18n/site-messages";
import { createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

describe("T-016 landing and pricing pages", () => {
  test("the landing page is indexable, lists the prices from the database and loads the hero script", async () => {
    const res = await h.request("/");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<meta name="description"');
    expect(html).not.toContain("noindex");
    for (const name of Object.values(siteMessages("id").billItems).slice(2)) expect(html).toContain(name);
    // ICU puts a no-break space after "Rp" on Linux but not on macOS.
    expect(html.replace(/\s/g, "")).toMatch(/Rp35\.000.*Rp87\.000/s);
    expect(html).toContain('src="/assets/landing.js"');
    expect(html).toContain("data-phone");
  });

  test("the landing page shows every occasion and answers the FAQ", async () => {
    const html = await (await h.visit("/?lang=id")).text();
    const m = siteMessages("id");
    for (const name of Object.values(m.occasions)) expect(html).toContain(`<span class="font-medium">${name}</span>`);
    for (const [question] of m.faq) expect(html).toContain(question ?? "missing question");
  });

  test("both marketing pages pick the theme before painting and offer a dark mode button", async () => {
    for (const path of ["/?lang=en", "/pricing?lang=en"]) {
      const html = await (await h.visit(path)).text();
      expect(html).toContain('<script src="/assets/site-theme.js"></script>');
      expect(html).toMatch(/<button[^>]*data-theme-toggle[^>]*aria-label="Dark mode"/);
    }
  });

  test("navigation anchors point at sections that exist", async () => {
    const html = await (await h.request("/")).text();
    const anchors = [...html.matchAll(/href="\/id#([a-z-]+)"/g)].map((match) => match[1]);
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) expect(html).toContain(`id="${anchor}"`);
  });

  test("an item that costs nothing is called free on the pricing page", async () => {
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 0 WHERE code = 'card'").run();
    const html = await (await h.request("/pricing")).text();
    await h.env.DB.prepare("UPDATE prices SET amount_idr = 15000 WHERE code = 'card'").run();
    expect(html).toContain("Pertanyaan umum");
    expect(html).toMatch(/>Gratis</);
  });

  test("only pages with something that moves load the script for it", async () => {
    for (const [path, moves] of [["/", true], ["/pricing", true], ["/catalog/wedding", true], ["/terms", false], ["/privacy", false]] as const) {
      expect([path, (await (await h.visit(path)).text()).includes("/assets/landing.js")]).toEqual([path, moves]);
    }
  });

  test("signed-out visitors are sent to the SPA to register or log in", async () => {
    const html = await (await h.request("/")).text();
    expect(html).toContain('href="/app/register"');
    expect(html).toContain('href="/app/login"');
  });

  test("harga cannot be taken as a page slug", () => {
    expect(validateSlug("harga").ok).toBe(false);
  });
});

describe("T-065 what a buyer and a payment reviewer look for", () => {
  test("terms, privacy and refunds are linked from the menu, next to the prices and in the footer", async () => {
    for (const path of ["/?lang=en", "/pricing?lang=en"]) {
      const html = await (await h.visit(path)).text();
      for (const legal of ["/terms", "/privacy", "/refund"]) expect(html.split(`href="${legal}"`).length - 1).toBe(3);
    }
  });

  test("the company is named and Cloudflare is told to leave the contact address readable", async () => {
    for (const path of ["/?lang=en", "/terms?lang=en"]) {
      const html = await (await h.visit(path)).text();
      expect(html).toContain(brand.company.name);
      const [start, end] = [html.indexOf("<!--email_off-->"), html.indexOf("<!--/email_off-->")];
      expect(start).toBeGreaterThan(0);
      expect(html.indexOf("mailto:")).toBeGreaterThan(start);
      expect(html.lastIndexOf("mailto:")).toBeLessThan(end);
    }
  });
});

describe("T-023 landing and pricing in the visitor's language", () => {
  test("?lang= switches the language and remembers it in a cookie", async () => {
    const old = await h.request("/pricing?lang=fr&from=ad");
    expect([old.status, old.headers.get("location"), old.headers.get("cache-control")]).toEqual([301, "/fr/pricing?from=ad", "private, no-cache"]);
    expect(old.headers.get("set-cookie") ?? "").toContain("site_lang=fr");
    // The plain address follows the browser, which asks for Indonesian here, so English has to be remembered.
    const html = await (await h.visit("/?lang=en")).text();
    expect(html).toContain('<html lang="en" dir="ltr"');
    expect(html).toContain("Start free");
    const res = await h.request("/fr", { headers: { cookie: "site_lang=de" } });
    expect(await res.text()).toContain('<html lang="fr"');
    expect(res.headers.get("set-cookie") ?? "").toContain("site_lang=fr");
    expect(res.headers.get("vary") ?? "").toContain("Accept-Language");
  });

  test("an address with a language keeps the visitor in it, and none of them leads off the site", async () => {
    const html = await (await h.request("/fr/catalog/wedding")).text();
    const own = [...html.matchAll(/href="(\/[^"]*)"/g)].map((match) => match[1] ?? "").filter((href) => !/^\/(app\/|app$|assets|brand|favicon|site\.webmanifest)/.test(href));
    const others = own.filter((href) => !/^\/fr([/#]|$)/.test(href));
    expect(others.filter((href) => !/^\/(id|ms|es|pt|de|ar|hi|zh|ja|ko)\/catalog\/wedding$|^\/catalog\/wedding\?lang=en$/.test(href))).toEqual([]);
    for (const [path, to] of [["/en", "/"], ["/en/pricing", "/pricing"], ["/fr/pricing?lang=de", "/de/pricing"], ["/fr/pricing?lang=en", "/pricing"]] as const) expect((await h.request(path)).headers.get("location")).toBe(to);
    for (const path of ["/en//evil.example", "/fr//evil.example?lang=en", "/xx/pricing"]) {
      const res = await h.request(path);
      expect([res.status, res.headers.get("location")]).toEqual([404, null]);
    }
    const slash = await h.request("/fr/pricing/");
    expect([slash.status, new URL(slash.headers.get("location") ?? "").pathname]).toEqual([301, "/fr/pricing"]);
  });

  test("the cookie wins over Accept-Language and an unknown ?lang= is ignored", async () => {
    const html = await (await h.visit("/pricing?lang=xx", { headers: { cookie: "site_lang=fr", "accept-language": "de" } })).text();
    expect(html).toContain('lang="fr"');
  });

  test("without a choice the browser language is used, and Arabic renders right to left", async () => {
    const html = await (await h.request("/", { headers: { "accept-language": "ar-SA,ar;q=0.9" } })).text();
    expect(html).toContain('<html lang="ar" dir="rtl"');
  });

  test("every language is offered as a crawlable link", async () => {
    const html = await (await h.request("/")).text();
    for (const code of ["id", "en", "ms", "es", "pt", "fr", "de", "ar", "hi", "zh", "ja", "ko"]) expect(html).toContain(`hreflang="${code}"`);
  });

  test("the hero shows a sample invitation whose guest name rotates through the locale's sample names", async () => {
    const html = await (await h.visit("/?lang=ja")).text();
    expect(html).toContain("data-guest-name");
    expect(html).toContain("様");
  });
});

describe("caching", () => {
  test("an unchanged page answers 304 and still remembers the chosen language", async () => {
    const first = await h.request("/fr");
    expect(first.headers.get("cache-control")).toBe("private, no-cache");
    const tag = first.headers.get("etag") ?? "";
    expect(tag).not.toBe("");
    const again = await h.request("/fr", { headers: { "if-none-match": tag } });
    expect(again.status).toBe(304);
    expect(again.headers.get("set-cookie") ?? "").toContain("site_lang=fr");
    // Another language is another page, so the French tag must not match it.
    expect((await h.request("/de", { headers: { "if-none-match": tag } })).status).toBe(200);
  });

  test("pages with personal data are never stored by shared caches", async () => {
    const cookie = await h.signUp("cache@example.com");
    const editor = await h.createPage(cookie, "wedding", "cache-pribadi");
    expect((await h.request(editor, { cookie })).headers.get("cache-control")).toBe("private, no-cache");
  });
});

describe("brand assets and reviews", () => {
  test("without real reviews there is no review section, and no sample quotes anywhere", async () => {
    expect(await (await h.visit("/?lang=id")).text()).not.toContain("Kata mereka");
    expect(await Bun.file(new URL("../wrangler.jsonc", import.meta.url)).text()).not.toContain("TESTIMONIALS");
  });

  test("every icon and share image a page points at exists", async () => {
    const html = await (await h.request("/")).text();
    expect(html).toContain('property="og:image" content="http://localhost:8787/brand/share.png"');
    const paths = [...html.matchAll(/(?:href|content)="(?:http:\/\/localhost:8787)?(\/(?:brand\/|favicon|site\.)[^"]+)"/g)].map((match) => match[1]);
    expect(paths.length).toBe(5);
    for (const path of paths) expect(await Bun.file(new URL(`../public${path}`, import.meta.url)).exists()).toBe(true);
  });
});
