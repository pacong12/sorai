import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { DETAIL_SPECS, type DetailKey, isRequiredPart, OCCASION_CONTENT, parseHiddenParts, partOfDetail, partsOf, wishesByDefault } from "../src/domain/occasion-content";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const occasions = Object.keys(OCCASIONS).filter(isOccasion);

const setParts = (editor: string, cookie: string, hidden: string[], allowWishes = false) => outcome(h.request(`${editor}/parts`, { method: "PUT", cookie, json: { hidden, allowWishes } }));
const wishesOf = (slug: string) => h.db.prepare("SELECT allow_wishes AS on_, hidden_parts AS hidden FROM pages WHERE slug = ?").bind(slug).first<{ on_: number; hidden: string }>();

async function publishedCard(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "christmas", slug);
  await h.request(`${editor}/details`, { method: "PUT", cookie, json: { lockVersion: 0, title: "Natal", senderName: "Budi", message: "Selamat Natal", openingText: "", closingText: "" } });
  expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
  return { cookie, editor };
}

const sendWish = (slug: string) => h.request(`/u/${slug}/wishes`, { form: { name: "Rina", message: "Balasan rahasia" } });

describe("T-032 parts an owner can switch off", () => {
  test("each occasion lists only its own parts, and the needed ones cannot be hidden", () => {
    for (const occasion of occasions) {
      const parts = partsOf(occasion);
      expect(new Set(parts).size).toBe(parts.length);
      expect(parts.includes("rsvp")).toBe(OCCASIONS[occasion].kind === "invitation");
      // Every fact the editor asks for belongs to a part that can be switched.
      for (const detail of OCCASION_CONTENT[occasion].details) expect(parts).toContain(partOfDetail(detail));
      const required = parts.filter(isRequiredPart);
      expect(required.length).toBeGreaterThan(0);
      for (const part of required) expect(parseHiddenParts(occasion, [part])).toBeNull();
    }
    expect((Object.keys(DETAIL_SPECS) as DetailKey[]).filter((key) => !occasions.some((occasion) => OCCASION_CONTENT[occasion].details.includes(key)))).toEqual([]);
    expect(parseHiddenParts("wedding", ["bring"])).toBeNull();
    expect(parseHiddenParts("wedding", ["closing", "quote"])).toEqual(["quote", "closing"]);
    expect(occasions.filter((occasion) => OCCASIONS[occasion].kind === "invitation" && !wishesByDefault(occasion))).toEqual(["gathering"]);
  });

  test("a hidden part leaves the page, keeps its content, and is copied with the page", async () => {
    const cookie = await h.signUp("bagian@example.com");
    const editor = await h.createPage(cookie, "wedding", "bagian-nikah");
    await h.request(`${editor}/occasion-details`, { method: "PUT", cookie, json: { quote: "Kutipan khas", quoteSource: "Kitab" } });
    const preview = async () => (await h.request(previewOf(editor), { cookie })).text();
    expect(await preview()).toContain("Kutipan khas");

    expect(await setParts(editor, cookie, ["people"])).toBe("invalid_input");
    expect(await setParts(editor, cookie, ["agenda"])).toBe("invalid_input");
    expect(await setParts(editor, cookie, ["quote"], true)).toBe("ok");
    expect(await preview()).not.toContain("Kutipan khas");
    await h.request(`${editor}/duplicate`, { cookie, json: { slug: "bagian-nikah-2" } });
    expect((await wishesOf("bagian-nikah-2"))?.hidden).toBe((await wishesOf("bagian-nikah"))?.hidden ?? "");

    expect(await setParts(editor, cookie, [], true)).toBe("ok");
    expect(await preview()).toContain("Kutipan khas");
    const stranger = await h.signUp("bagian-lain@example.com");
    expect((await h.request(`${editor}/parts`, { method: "PUT", cookie: stranger, json: { hidden: [], allowWishes: false } })).status).toBe(404);
  });

  test("a hidden RSVP takes no answers", async () => {
    const cookie = await h.signUp("tanpa-rsvp@example.com");
    const editor = await h.createPage(cookie, "gathering", "tanpa-rsvp");
    await h.request(`${editor}/people`, { cookie, json: { role: "host", fullName: "Panitia" } });
    await h.request(`${editor}/events`, { cookie, json: { title: "Acara", startsAt: "2027-02-13T09:00", timezone: "Asia/Jakarta", venueName: "Aula", address: "Jl. Mawar 1" } });
    await h.request(`${editor}/publish`, { cookie, json: {} });
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Rina", phone: "" } });
    const guest = await h.db.prepare("SELECT r.code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'tanpa-rsvp'").first<{ code: string }>();
    const answer = () => h.request("/u/tanpa-rsvp/rsvp", { form: { code: guest?.code ?? "", status: "attending", partySize: "1", note: "" } });
    expect((await answer()).status).toBe(303);
    expect(await setParts(editor, cookie, ["rsvp"])).toBe("ok");
    expect((await answer()).status).toBe(404);
  });

  test("wishes start off for cards and gatherings, and replies to a card stay private", async () => {
    const { cookie, editor } = await publishedCard("balas-natal");
    expect((await wishesOf("balas-natal"))?.on_).toBe(0);
    const page = async () => (await h.request("/u/balas-natal")).text();
    expect(await page()).not.toContain("/wishes");
    expect((await sendWish("balas-natal")).status).not.toBe(303);

    expect(await setParts(editor, cookie, [], true)).toBe("ok");
    expect(await page()).toContain("/wishes");
    expect((await sendWish("balas-natal")).status).toBe(303);
    expect(await page()).not.toContain("Balasan rahasia");
    const stored = await h.db.prepare("SELECT COUNT(*) AS n FROM wishes w JOIN pages p ON p.id = w.page_id WHERE p.slug = 'balas-natal'").first<{ n: number }>();
    expect(stored?.n).toBe(1);
  });

  test("only the owner's preview may be framed, and only by this site", async () => {
    const { cookie, editor } = await publishedCard("bingkai-natal");
    const policy = async (path: string) => (await h.request(path, { cookie })).headers.get("content-security-policy") ?? "";
    expect(await policy(previewOf(editor))).toContain("frame-ancestors 'self'");
    expect(await policy("/u/bingkai-natal")).toContain("frame-ancestors 'none'");
  });
});
