import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { validateSlug } from "../src/domain/slug";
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
  test("the landing page is indexable, lists every active plan from the database and loads the hero script", async () => {
    const res = await h.request("/");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<meta name="description"');
    expect(html).not.toContain("noindex");
    for (const name of ["Gratis", "Kartu", "Undangan Basic", "Undangan Premium"]) expect(html).toContain(name);
    // ICU puts a no-break space after "Rp" on Linux but not on macOS.
    expect(html.replace(/\s/g, "")).toContain("Rp49.000");
    expect(html).toContain('src="/assets/landing.js"');
    expect(html).toContain("data-phone");
  });

  test("a deactivated plan disappears from the pricing page", async () => {
    await h.env.DB.prepare("UPDATE plans SET is_active = 0 WHERE code = 'card'").run();
    const html = await (await h.request("/harga")).text();
    await h.env.DB.prepare("UPDATE plans SET is_active = 1 WHERE code = 'card'").run();
    expect(html).toContain("Pertanyaan umum");
    expect(html).toContain("Undangan Premium");
    expect(html).not.toMatch(/>Kartu</);
    expect(html).not.toContain("/assets/landing.js");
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

describe("T-023 landing and pricing in the visitor's language", () => {
  test("?lang= switches the language and remembers it in a cookie", async () => {
    const res = await h.request("/?lang=en");
    const html = await res.text();
    expect(html).toContain('<html lang="en" dir="ltr"');
    expect(html).toContain("Start free");
    expect(res.headers.get("set-cookie") ?? "").toContain("sorai_lang=en");
    expect(res.headers.get("vary") ?? "").toContain("Accept-Language");
  });

  test("the cookie wins over Accept-Language and an unknown ?lang= is ignored", async () => {
    const html = await (await h.request("/harga?lang=xx", { headers: { cookie: "sorai_lang=fr", "accept-language": "de" } })).text();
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
    const html = await (await h.request("/?lang=ja")).text();
    expect(html).toContain("data-guest-name");
    expect(html).toContain("様");
  });
});
