import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { PAGE_THEME_NAMES } from "../src/domain/themes";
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

const templateId = async (code: string) => (await h.db.prepare("SELECT id FROM templates WHERE code = ?").bind(code).first<{ id: number }>())?.id ?? 0;

async function publishedWedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  return { cookie, editor };
}

describe("T-018 templates and themes", () => {
  test("a new wedding page gets the free rose template and its theme", async () => {
    await publishedWedding("tema-klasik");
    const row = await h.db.prepare("SELECT template_id FROM pages WHERE slug = 'tema-klasik'").first<{ template_id: number }>();
    expect(row?.template_id).toBe(await templateId("invitation-rose-gate"));
    expect(await (await h.request("/u/tema-klasik")).text()).toContain('data-theme="roses"');
  });

  test("the editor lists every active template of the occasion with its tier", async () => {
    const { cookie, editor } = await publishedWedding("tema-pilih");
    const { templates } = await (await h.request(editor, { cookie })).json<{ templates: { name: string; tier: string }[] }>();
    expect(templates.map((template) => template.name)).toEqual(expect.arrayContaining(["Where Roses Open", "Night in Full Bloom", "Wayang by Firefly Light", "Sakura Whispers", "Snowfall over Winterdorf"]));
    expect(new Set(templates.map(({ tier }) => tier))).toEqual(new Set(["free", "premium"]));
  });

  test("a premium template is free to pick on a draft, but a published page has to pay for it first", async () => {
    const { cookie, editor } = await publishedWedding("tema-premium");
    await h.db.prepare("UPDATE pages SET granted_items = json_remove(granted_items, '$.theme') WHERE slug = 'tema-premium'").run();
    const pick = async () => outcome(h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: await templateId("invitation-sakura") } }));
    expect(await pick()).toBe("template_unpaid");
    await h.request(`${editor}/unpublish`, { cookie, json: {} });
    expect(await pick()).toBe("ok");
    expect(await (await h.request(previewOf(editor), { cookie })).text()).toContain('data-theme="japan"');
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("needs_payment");
    await h.db.prepare("UPDATE pages SET granted_items = json_set(granted_items, '$.theme', 1) WHERE slug = 'tema-premium'").run();
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    expect(await (await h.request("/u/tema-premium")).text()).toContain('data-theme="japan"');
  });

  test("a template of the other kind is a 404, and other people's pages stay hidden", async () => {
    const { cookie, editor } = await publishedWedding("tema-salah");
    const card = await templateId("card-roses");
    expect((await h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: card } })).status).toBe(404);
    const stranger = await h.signUp("tema-orang-lain@example.com");
    expect((await h.request(`${editor}/template`, { method: "PUT", cookie: stranger, json: { templateId: await templateId("invitation-wayang") } })).status).toBe(404);
  });
});

describe("T-028 country templates", () => {
  test("T-030 every theme can be chosen for every occasion, the suited ones first", async () => {
    const cookie = await h.signUp("semua-tema@example.com");
    for (const occasion of Object.keys(OCCASIONS).filter(isOccasion)) {
      const editor = await h.createPage(cookie, occasion, `semua-${occasion.replaceAll("_", "-")}`);
      const { templates } = await (await h.request(editor, { cookie })).json<{ templates: { theme: string; suits: boolean }[] }>();
      expect({ occasion, themes: [...new Set(templates.map((template) => template.theme))].sort() }).toEqual({ occasion, themes: [...PAGE_THEME_NAMES].sort() });
      const suits = templates.map((template) => template.suits);
      expect(suits).toEqual([...suits].sort((a, b) => Number(b) - Number(a)));
      expect(suits[0]).toBe(true);
    }
  });

  test("signs that fit one occasion stay off the others", async () => {
    const cookie = await h.signUp("tanda-tema@example.com");
    const cover = async (occasion: string, code: string) => {
      const editor = await h.createPage(cookie, occasion, `tanda-${occasion.replaceAll("_", "-")}`);
      // The same format for all, so only the sign can differ.
      await h.db.prepare("UPDATE pages SET format = 'scroll'").run();
      const html = await (await h.request(`${previewOf(editor)}?template=${await templateId(code)}`, { cookie })).text();
      return html.match(/<header.*?<\/header>/s)?.[0] ?? "";
    };
    for (const [code, own, other] of [["invitation-shuangxi", "wedding", "khitanan"], ["invitation-graduation-cap", "graduation", "aqiqah"], ["card-winterdorf", "christmas", "eid_fitr"]] as const) {
      expect((await cover(own, code)).length).not.toBe((await cover(other, code)).length);
    }
  });

  test("templates that were only colors are gone, and every occasion still has a free one that suits it", async () => {
    const colors = await h.db.prepare("SELECT count(*) AS n FROM templates WHERE theme IN ('brand', 'wedding', 'warm', 'midnight', 'sogan')").first<{ n: number }>();
    expect(colors?.n).toBe(0);
    const { results } = await h.db
      .prepare("SELECT DISTINCT o.occasion FROM templates t JOIN template_occasions o ON o.template_id = t.id WHERE t.is_active = 1 AND t.tier = 'free'")
      .all<{ occasion: string }>();
    expect(results.map((row) => row.occasion).sort()).toEqual(Object.keys(OCCASIONS).sort());
  });

  test("every theme moves in its own way, without inline styles, and only staff see the preview", async () => {
    const cookie = await h.signUp("tema-staf@example.com");
    expect((await h.request("/dashboard/themes/roses", { cookie })).status).toBe(404);
    await h.db.prepare("UPDATE user SET platform_role = 'support_admin' WHERE email = 'tema-staf@example.com'").run();
    const motions = new Set<string>();
    for (const theme of PAGE_THEME_NAMES) {
      const html = await (await h.request(`/dashboard/themes/${theme}`, { cookie })).text();
      expect(html).toContain(`data-theme="${theme}"`);
      expect(html).not.toContain("style=");
      motions.add(html.match(/data-motion="[a-z]+" class="motion">(.*?)<\/div>/s)?.[1] ?? "");
    }
    expect(motions.size).toBe(PAGE_THEME_NAMES.length);
    expect((await h.request("/dashboard/themes/midnight", { cookie })).status).toBe(404);
  });

  test("the preview tries a template without saving it, even a premium one", async () => {
    const { cookie, editor } = await publishedWedding("coba-template");
    const tried = await (await h.request(`${previewOf(editor)}?template=${await templateId("invitation-sakura")}`, { cookie })).text();
    expect(tried).toContain('data-theme="japan"');
    expect(tried).toContain('data-scene="3d"');
    expect(await (await h.request("/u/coba-template")).text()).toContain('data-theme="roses"');
  });

  test("the preview ignores templates of the other kind and nonsense ids", async () => {
    const { cookie, editor } = await publishedWedding("coba-salah");
    for (const id of [await templateId("card-winterdorf"), "abc", "999"]) {
      const html = await (await h.request(`${previewOf(editor)}?template=${id}`, { cookie })).text();
      expect(html).toContain('data-theme="roses"');
    }
  });

  test("a free country template styles the public page, and its text stays readable without the drawing", async () => {
    const { cookie, editor } = await publishedWedding("wayang-gratis");
    expect(await outcome(await h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: await templateId("invitation-wayang") } }))).toBe("ok");
    const html = await (await h.request("/u/wayang-gratis")).text();
    expect(html).toContain('data-scene="2d"');
    expect(html).toMatch(/aria-hidden="true" data-scene/);
    expect(html).not.toContain("style=");
  });
});
