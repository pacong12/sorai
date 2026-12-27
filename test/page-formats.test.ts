import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { asksGifts, OCCASION_CONTENT } from "../src/domain/occasion-content";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { guestPath } from "../src/domain/guest-link";
import { formatChoices, OCCASION_FORMATS, PAGE_FORMATS } from "../src/domain/page-formats";
import { PAGE_THEME_NAMES } from "../src/domain/themes";
import { cakeOf } from "../src/views/public/formats/cake";
import { LOCALE_CODES } from "../src/i18n/locales";
import { publicMessages } from "../src/i18n/public-messages";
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

async function publishedGathering(slug: string, format: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "gathering", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "host", fullName: "Panitia" } });
  await h.request(`${editor}/events`, { cookie, json: { title: "Acara utama", startsAt: "2027-02-13T09:00", timezone: "Asia/Jakarta", venueName: "Aula <Besar>", address: "Jl. Mawar 1" } });
  expect(await outcome(h.request(`${editor}/format`, { method: "PUT", cookie, json: { format } }))).toBe("ok");
  await h.request(`${editor}/parts`, { method: "PUT", cookie, json: { hidden: [], allowWishes: true } });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  await h.request(`${editor}/recipients`, { cookie, json: { name: "Rina", phone: "" } });
  const row = await h.db.prepare("SELECT r.code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ?").bind(slug).first<{ code: string }>();
  return { cookie, editor, code: row?.code ?? "" };
}

describe("T-031 formats and the two products", () => {
  test("cards and invitations keep to their own formats and content", () => {
    for (const occasion of occasions) {
      const formats: readonly string[] = OCCASION_FORMATS[occasion];
      const parts: readonly string[] = OCCASION_CONTENT[occasion].parts;
      expect(new Set(formats).size).toBe(formats.length);
      if (OCCASIONS[occasion].kind === "card") {
        for (const format of ["scroll", "poster", "ticket"]) expect(formats).not.toContain(format);
        for (const part of ["people", "events", "countdown", "stories"]) expect(parts).not.toContain(part);
        expect(OCCASION_CONTENT[occasion].details.length).toBeGreaterThan(0);
      } else {
        expect(formats).not.toContain("fold");
        expect(asksGifts(occasion)).toBe(true);
      }
    }
    expect(new Set(Object.values(OCCASION_FORMATS).flat())).toEqual(new Set(PAGE_FORMATS.filter((format) => format !== "canvas")));
    expect(occasions.filter((occasion) => OCCASIONS[occasion].kind === "card" && asksGifts(occasion))).toEqual(["eid_fitr", "lunar_new_year", "birthday_card"]);
    // A page from before formats existed can stay as it is.
    expect(formatChoices("christmas", "scroll")).toEqual([...OCCASION_FORMATS.christmas, "scroll"]);
    for (const locale of LOCALE_CODES) expect(publicMessages(locale).admits(4)).toContain("4");
  });

  test("T-110 the birthday cake carries the age, and is another cake in every neighbouring theme", async () => {
    const cookie = await h.signUp("kue@example.com");
    const editor = await h.createPage(cookie, "birthday_card", "kue-ultah");
    expect(await outcome(h.request(`${editor}/format`, { method: "PUT", cookie, json: { format: "cake" } }))).toBe("ok");
    const preview = async () => (await h.request(previewOf(editor), { cookie })).text();
    expect((await preview()).match(/class="cake-flame/g)?.length).toBe(5);
    expect(await outcome(h.request(`${editor}/occasion-details`, { method: "PUT", cookie, json: { turning: "27" } }))).toBe("ok");
    const html = await preview();
    expect(html).toContain('data-cake="lit"');
    expect(html.match(/class="cake-flame/g)?.length).toBe(2);
    // The words are on the page for readers without scripts.
    expect(html).toContain('id="inside"');
    const wedding = await h.createPage(cookie, "wedding", "kue-nikah");
    expect(await outcome(h.request(`${wedding}/format`, { method: "PUT", cookie, json: { format: "cake" } }))).toBe("invalid_input");
    const looks = PAGE_THEME_NAMES.map((theme) => JSON.stringify(cakeOf(theme)));
    looks.slice(1).forEach((look, index) => expect(look).not.toBe(looks[index]));
  });

  test("a card has no people, events or stories, and gifts only where they belong", async () => {
    const cookie = await h.signUp("produk@example.com");
    const thanks = await h.createPage(cookie, "thank_you", "produk-terima-kasih");
    const eid = await h.createPage(cookie, "eid_fitr", "produk-lebaran");
    const gift = { kind: "bank", provider: "BCA", accountNumber: "123", holderName: "Budi" };
    expect((await h.request(`${thanks}/people`, { cookie, json: { role: "sender", fullName: "Budi" } })).status).toBe(404);
    expect((await h.request(`${thanks}/stories`, { cookie, json: { title: "x", body: "x" } })).status).toBe(404);
    expect((await h.request(`${thanks}/gifts`, { cookie, json: gift })).status).toBe(404);
    expect(await outcome(h.request(`${eid}/gifts`, { cookie, json: gift }))).toBe("ok");
    expect(await outcome(h.request(`${eid}/occasion-details`, { method: "PUT", cookie, json: { apology: "Mohon <maaf>" } }))).toBe("ok");
    const html = await (await h.request(previewOf(eid), { cookie })).text();
    expect(html).toContain('data-format="fold"');
    expect(html).toContain("Mohon &lt;maaf&gt;");
    expect(html).not.toContain('id="rsvp"');
  });

  test("the look is chosen when a page is made, and wrong choices are refused", async () => {
    const cookie = await h.signUp("pilih-format@example.com");
    const make = (json: Record<string, unknown>) => h.request("/api/v1/pages", { cookie, json });
    const { templates } = await (await h.request("/api/v1/templates/anniversary", { cookie })).json<{ templates: { id: number; tier: string }[] }>();
    const free = templates.filter(({ tier }) => tier === "free").at(-1);
    const paid = templates.find(({ tier }) => tier === "premium");
    const card = await h.db.prepare("SELECT id FROM templates WHERE kind = 'card'").first<{ id: number }>();
    expect((await make({ occasion: "anniversary", slug: "pilih-tiket", format: "ticket" })).status).toBe(422);
    expect((await make({ occasion: "anniversary", slug: "pilih-kartu", templateId: card?.id })).status).toBe(422);
    // A premium look is billed before the page goes out, not refused.
    expect((await make({ occasion: "anniversary", slug: "pilih-premium", templateId: paid?.id })).status).toBe(201);
    const { id } = await (await make({ occasion: "anniversary", slug: "pilih-story", format: "story", templateId: free?.id })).json<{ id: number }>();
    const read = async (page: number) => (await (await h.request(`/api/v1/pages/${page}`, { cookie })).json<{ page: { format: string; templateId: number } }>()).page;
    expect(await read(id)).toMatchObject({ format: "story", templateId: free?.id });

    const put = (json: unknown, as = cookie) => h.request(`/api/v1/pages/${id}/format`, { method: "PUT", cookie: as, json });
    expect(await outcome(put({ format: "fold" }))).toBe("invalid_input");
    expect((await put({ format: "book" }, await h.signUp("orang-lain-format@example.com"))).status).toBe(404);
    const tried = await (await h.request(`/dashboard/p/${id}/preview?format=envelope`, { cookie })).text();
    expect(tried).toContain('data-format="envelope"');
    expect((await read(id)).format).toBe("story");
    const copy = await (await h.request(`/api/v1/pages/${id}/duplicate`, { cookie, json: { slug: "pilih-story-2" } })).json<{ id: number }>();
    expect((await read(copy.id)).format).toBe("story");
  });

  test.each(["ticket", "poster", "sheet"])("a guest reads and answers a %s", async (format) => {
    const { code } = await publishedGathering(`tamu-${format}`, format);
    const html = await (await h.request(guestPath(`tamu-${format}`, "Rina", code))).text();
    for (const text of ["Rina", "Acara utama", "Aula &lt;Besar&gt;", 'id="rsvp"', 'id="wishes"', `data-format="${format}"`]) expect(html).toContain(text);
    expect(html).not.toContain("style=");
    expect((await h.request(`/u/tamu-${format}/rsvp`, { form: { to: code, attendance: "yes", pax: "2" } })).headers.get("location")).toContain("msg=ok_rsvp");
  });

  test("formats that open start open after a guest answered", async () => {
    const cookie = await h.signUp("amplop@example.com");
    const editor = await h.createPage(cookie, "lunar_new_year", "amplop-imlek");
    await h.request(`${editor}/details`, { method: "PUT", cookie, json: { lockVersion: 0, title: "Imlek", senderName: "Budi", message: "Selamat", openingText: "", closingText: "", allowWishes: true } });
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const page = async (query: string) => (await h.request(`/u/amplop-imlek${query}`)).text();
    expect(await page("")).toContain('data-opens="closed"');
    expect(await page("?msg=ok_wish")).toContain('data-opens="open"');
  });
});
