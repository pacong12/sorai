import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { formatEventTime } from "../src/domain/datetime";
import { LOCALE_CODES, matchLocale, textDirection } from "../src/i18n/locales";
import { publicMessages } from "../src/i18n/public-messages";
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

async function publishedWedding(slug: string, locale: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, form: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    form: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/details`, {
    cookie,
    form: { lockVersion: "0", title: "Budi & Ani", senderName: "Keluarga Santoso", openingText: "", closingText: "", allowWishes: "on", locale },
  });
  await h.request(`${editor}/publish`, { cookie, form: {} });
  await h.request(`${editor}/recipients`, { cookie, form: { name: "Rina", phone: "" } });
  const row = await h.db.prepare("SELECT r.code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ?").bind(slug).first<{ code: string }>();
  return { cookie, editor, code: row?.code ?? "" };
}

describe("T-022 multilingual invitation pages", () => {
  test.each([
    [undefined, "id"],
    ["en-US,en;q=0.9", "en"],
    ["fr-CA, en;q=0.5", "fr"],
    ["xx, de;q=0.3, ja;q=0.8", "ja"],
    ["zh-TW", "zh"],
    ["sv, nl;q=0.4", "id"],
    ["en;q=0, ko", "ko"],
  ] as const)("Accept-Language %p picks %p", (header, expected) => {
    expect(matchLocale(header)).toBe(expected);
  });

  test("every language has a complete catalogue and only Arabic is right-to-left", () => {
    const keys = Object.keys(publicMessages("id")).sort();
    for (const locale of LOCALE_CODES) {
      expect(Object.keys(publicMessages(locale)).sort()).toEqual(keys);
      expect(textDirection(locale)).toBe(locale === "ar" ? "rtl" : "ltr");
    }
  });

  test("event times follow the page language; Indonesian keeps WIB", () => {
    expect(formatEventTime("2027-02-13T19:00", "Asia/Jakarta", null)).toBe("Sabtu, 13 Februari 2027 · 19.00 – selesai WIB");
    const english = formatEventTime("2027-02-13T19:00", "Asia/Jakarta", "2027-02-13T21:00", { locale: "en" });
    expect(english).toContain("Saturday, February 13, 2027");
    expect(english).toContain("GMT+7");
  });

  test("an English page greets the guest, labels its blocks and answers in English", async () => {
    const { code } = await publishedWedding("bahasa-en", "en");
    const page = await (await h.request(`/u/bahasa-en/rina-${code.toLowerCase()}`)).text();
    expect(page).toContain('<html lang="en" dir="ltr"');
    for (const text of ["Dear", "Events", "RSVP", "Wishes", "Yes, I&#39;ll be there"]) expect(page).toContain(text);
    expect(page).not.toContain("Konfirmasi kehadiran");
    const res = await h.request("/u/bahasa-en/rsvp", { form: { to: code, attendance: "yes", pax: "1" } });
    const back = await (await h.request(res.headers.get("Location") ?? "")).text();
    expect(back).toContain("Thank you, your RSVP has been saved.");
  });

  test("an Arabic page is right-to-left and a Japanese page puts the honorific after the name", async () => {
    await publishedWedding("bahasa-ar", "ar");
    expect(await (await h.request("/u/bahasa-ar")).text()).toContain('<html lang="ar" dir="rtl"');
    const { code } = await publishedWedding("bahasa-ja", "ja");
    const ja = await (await h.request(`/u/bahasa-ja/rina-${code.toLowerCase()}`)).text();
    expect(ja).toContain("Rina");
    expect(ja).toContain("様");
    expect(ja).toContain("出欠のご返信");
  });

  test("pages default to Indonesian and an unknown language is refused", async () => {
    const { cookie, editor } = await publishedWedding("bahasa-id", "id");
    expect(await (await h.request("/u/bahasa-id")).text()).toContain('<html lang="id" dir="ltr"');
    const bad = await h.request(`${editor}/details`, {
      cookie,
      form: { lockVersion: "1", title: "x", senderName: "y", openingText: "", closingText: "", allowWishes: "on", locale: "xx" },
    });
    expect(new URL(bad.headers.get("Location") ?? "", "http://x").searchParams.get("msg")).toBe("invalid_input");
  });
});
