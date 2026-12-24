import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { templateAllowed } from "../src/domain/themes";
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

const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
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
  test.each([
    ["free", "free", true],
    ["basic", "free", false],
    ["basic", "card", true],
    ["basic", "invitation_basic", true],
    ["premium", "invitation_basic", false],
    ["premium", "invitation_premium", true],
  ] as const)("a %s template on the %s plan is allowed: %p", (tier, planCode, allowed) => {
    expect(templateAllowed(tier, planCode)).toBe(allowed);
  });

  test("a new wedding page gets the free Klasik template and its theme", async () => {
    await publishedWedding("tema-klasik");
    const row = await h.db.prepare("SELECT template_id FROM pages WHERE slug = 'tema-klasik'").first<{ template_id: number }>();
    expect(row?.template_id).toBe(await templateId("wedding-klasik"));
    expect(await (await h.request("/u/tema-klasik")).text()).toContain('data-theme="wedding"');
  });

  test("the editor lists every active template of the occasion and locks the ones above the plan", async () => {
    const { cookie, editor } = await publishedWedding("tema-pilih");
    const { templates } = await (await h.request(editor, { cookie })).json<{ templates: { name: string; tier: string; allowed: boolean }[] }>();
    expect(templates.map((template) => template.name)).toEqual(expect.arrayContaining(["Klasik", "Taman", "Malam", "Sogan"]));
    for (const template of templates) expect(template.allowed).toBe(template.tier === "free");
  });

  test("a free page cannot take a paid template; a premium page can, and the public page follows it", async () => {
    const { cookie, editor } = await publishedWedding("tema-premium");
    const malam = await templateId("undangan-malam");
    const denied = await h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: malam } });
    expect(await outcome(denied)).toBe("template_not_in_plan");
    await h.db.prepare("UPDATE pages SET plan_id = (SELECT id FROM plans WHERE code = 'invitation_premium') WHERE slug = 'tema-premium'").run();
    const saved = await h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: malam } });
    expect(await outcome(saved)).toBe("ok");
    expect(await (await h.request("/u/tema-premium")).text()).toContain('data-theme="midnight"');
    expect(await (await h.request(previewOf(editor), { cookie })).text()).toContain('data-theme="midnight"');
  });

  test("a template of another occasion or an inactive one is a 404, and other people's pages stay hidden", async () => {
    const { cookie, editor } = await publishedWedding("tema-salah");
    const card = await templateId("kartu-pastel");
    expect((await h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: card } })).status).toBe(404);
    const stranger = await h.signUp("tema-orang-lain@example.com");
    expect((await h.request(`${editor}/template`, { method: "PUT", cookie: stranger, json: { templateId: await templateId("undangan-pastel") } })).status).toBe(404);
  });
});
