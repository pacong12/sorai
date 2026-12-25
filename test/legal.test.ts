import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { brand } from "../src/config/brand";
import { LEGAL_PAGES, legalTexts } from "../src/i18n/legal-texts";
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

const PATHS = ["/terms", "/privacy", "/refund"];
const details = { brand: "Wrenletters", company: "PT Uji", address: "Jl. Uji 1", email: "halo@example.com" };

describe("T-057 legal pages", () => {
  test("each page opens without an account and every marketing page links to all three", async () => {
    for (const path of PATHS) {
      const res = await h.request(path);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain(brand.supportEmail);
    }
    for (const path of ["/", "/pricing", "/catalog"]) {
      const html = await (await h.request(path)).text();
      for (const target of PATHS) expect(html).toContain(`href="${target}"`);
    }
  });

  test("Indonesian readers get the binding text; everyone else the English one, marked as English", async () => {
    expect(await (await h.request("/terms?lang=id")).text()).toContain('<article lang="id"');
    for (const lang of ["en", "ar", "ja"]) {
      const html = await (await h.request(`/terms?lang=${lang}`)).text();
      expect(html).toContain('<article lang="en"');
      expect(html).toContain("the Indonesian version applies");
    }
  });

  test("both languages cover the same points", () => {
    const shape = (locale: "id" | "en") => LEGAL_PAGES.map((page) => legalTexts(locale).texts[page](details).sections.map(([, blocks]) => blocks.map((block) => (typeof block === "string" ? 1 : block.length))));
    expect(shape("en")).toEqual(shape("id"));
  });

  test("terms and privacy name the business, and say so plainly while it is not filled in", async () => {
    for (const page of ["terms", "privacy"] as const) expect(JSON.stringify(legalTexts("id").texts[page](details))).toContain("PT Uji");
    const html = await (await h.request("/terms")).text();
    expect(html).toContain(brand.company.name || "[nama usaha belum diisi]");
    // The site and this repository are public: only the district, never a street, number or postcode.
    expect(brand.company.address).not.toMatch(/\d/);
  });
});
