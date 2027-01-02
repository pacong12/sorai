import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { kindsWithoutFreeTemplate, newTemplateKeys } from "../src/domain/catalog-rules";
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

async function account(email: string, role: "customer" | "support_admin" | "super_admin") {
  const cookie = await h.signUp(email);
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
  return cookie;
}

const templateBody = (overrides: Record<string, unknown> = {}) => ({ name: "Gerbang Mawar", tier: "free", theme: "roses", isActive: true, sortOrder: 1, occasions: ["wedding"], ...overrides });

describe("T-017 catalog rules", () => {
  test("a kind with no active free template is reported", () => {
    const free = { id: 1, tier: "free", isActive: true, occasions: [] } as const;
    const both = [{ ...free, kind: "invitation" }, { ...free, id: 2, kind: "card" }] as const;
    expect(kindsWithoutFreeTemplate(both)).toEqual([]);
    expect(kindsWithoutFreeTemplate([both[0], { ...both[1], tier: "premium" }])).toEqual(["card"]);
    expect(kindsWithoutFreeTemplate([{ ...both[0], isActive: false }, both[1]])).toEqual(["invitation"]);
  });
});

/** The prices in the four other currencies (T-144). */
const OWN = { myr: 100, inr: 2_000, krw: 700, eur: 60 };
const FREE = { myr: 0, inr: 0, krw: 0, eur: 0 };
const INVITATION = { myr: 1_900, inr: 44_900, krw: 19_900, eur: 1_400 };

describe("T-017 price and template admin", () => {
  test("support admins read the catalog but only a super admin changes it", async () => {
    const support = await account("katalog-support@example.com", "support_admin");
    expect((await h.request("/api/v1/admin/prices", { cookie: support })).status).toBe(200);
    expect((await h.request("/api/v1/admin/templates", { cookie: support })).status).toBe(200);
    expect((await h.request("/api/v1/admin/prices/photo", { method: "PUT", cookie: support, json: { amountIdr: 2_000, usdMid: 20, usdHigh: 50, ...OWN } })).status).toBe(403);
    expect((await h.request("/api/v1/admin/templates/33", { method: "PUT", cookie: support, json: templateBody() })).status).toBe(403);
    const customer = await account("katalog-pelanggan@example.com", "customer");
    expect((await h.request("/api/v1/admin/prices", { cookie: customer })).status).toBe(404);
  });

  test("a super admin changes a price, the pricing page shows it, and the change is audited", async () => {
    const cookie = await account("katalog-super@example.com", "super_admin");
    const put = (code: string, body: Record<string, unknown>) => h.request(`/api/v1/admin/prices/${code}`, { method: "PUT", cookie, json: body });
    expect((await put("invitation", { amountIdr: 59_000, usdMid: 500, usdHigh: 1_200, ...INVITATION })).status).toBe(200);
    expect((await (await h.request("/pricing")).text()).replace(/\s/g, "")).toContain("Rp59.000");
    const audit = await h.db.prepare("SELECT entity_id, meta_json FROM audit_logs WHERE action = 'price.update'").first<{ entity_id: string; meta_json: string }>();
    expect(audit?.entity_id).toBe("invitation");
    expect(JSON.parse(audit?.meta_json ?? "{}")).toEqual({ before: { amountIdr: 25_000, usdMid: 500, usdHigh: 1_200, ...INVITATION }, after: { amountIdr: 59_000, usdMid: 500, usdHigh: 1_200, ...INVITATION } });

    // Below the gateway's minimum a bill could not be paid at all.
    for (const amountIdr of [500, 400_001]) expect(await (await put("photo", { amountIdr, usdMid: 20, usdHigh: 50, ...OWN })).json()).toEqual({ error: "price_out_of_range" });
    // Free for some and paid for others would let the country a page is read from decide what guests see.
    for (const amounts of [{ amountIdr: 0, usdMid: 20, usdHigh: 50, ...OWN }, { amountIdr: 1_000, usdMid: 0, usdHigh: 50, ...OWN }, { amountIdr: 1_000, usdMid: 20, usdHigh: 10_001, ...OWN }, { amountIdr: 1_000, usdMid: 20, usdHigh: 50, ...OWN, krw: 0 }, { amountIdr: 1_000, usdMid: 20, usdHigh: 50, ...OWN, inr: 1_000_001 }]) expect(await (await put("photo", amounts)).json()).toEqual({ error: "price_out_of_range" });
    expect((await put("photo", { amountIdr: 0, usdMid: 0, usdHigh: 0, ...FREE })).status).toBe(200);
    expect((await put("photo", { amountIdr: -1, usdMid: 20, usdHigh: 50, ...OWN })).status).toBe(400);
    expect((await put("photo", { amountIdr: 1_000, usdMid: 20, usdHigh: 50, ...OWN, code: "x" })).status).toBe(400);
    expect((await put("watermark", { amountIdr: 1_000, usdMid: 20, usdHigh: 50, ...OWN })).status).toBe(404);
  });

  test("template edits keep a free template per kind and occasions matching the template kind", async () => {
    const cookie = await account("katalog-super3@example.com", "super_admin");
    const card = await h.request("/api/v1/admin/templates/33", { method: "PUT", cookie, json: templateBody({ occasions: ["wedding", "eid_fitr"] }) });
    expect(await card.json()).toEqual({ error: "occasion_kind" });
    const { results: others } = await h.db.prepare("SELECT id FROM templates WHERE kind = 'invitation' AND tier = 'free' AND is_active = 1 AND id <> 33").all<{ id: number }>();
    const switchOthers = (isActive: 0 | 1) => h.db.batch(others.map(({ id }) => h.db.prepare("UPDATE templates SET is_active = ? WHERE id = ?").bind(isActive, id)));
    await switchOthers(0);
    const off = await h.request("/api/v1/admin/templates/33", { method: "PUT", cookie, json: templateBody({ isActive: false }) });
    expect([off.status, await off.json()]).toEqual([422, { error: "free_template_needed", kinds: ["invitation"] }]);
    expect(await (await h.request("/api/v1/admin/templates/33", { method: "DELETE", cookie })).json()).toEqual({ error: "free_template_needed", kinds: ["invitation"] });
    await switchOthers(1);

    // The one suited to weddings is off, so a new wedding starts on another that suits it.
    expect((await h.request("/api/v1/admin/templates/33", { method: "PUT", cookie, json: templateBody({ isActive: false }) })).status).toBe(200);
    await h.createPage(await h.signUp("katalog-pemilik@example.com"), "wedding", "katalog-nikah");
    const row = await h.db.prepare("SELECT t.code, t.tier FROM pages p JOIN templates t ON t.id = p.template_id WHERE p.slug = 'katalog-nikah'").first();
    expect(row).toEqual({ code: "invitation-sealed-letter", tier: "free" });
    const list = await (await h.request("/api/v1/admin/templates", { cookie })).json<{ templates: { id: number; isActive: boolean }[] }>();
    expect(list.templates.find((template) => template.id === 33)?.isActive).toBe(false);
    const counts = await (await h.request("/api/v1/admin/occasions", { cookie })).json<{ occasions: { occasion: string; pages: number }[] }>();
    expect(counts.occasions).toContainEqual({ occasion: "wedding", pages: 1 });
  });

  test("a super admin adds a template from a theme, customers can pick it, and it can go again while unused", async () => {
    const cookie = await account("katalog-super4@example.com", "super_admin");
    const body = { ...templateBody({ name: "Wisuda Sakura!", theme: "japan", sortOrder: 50, occasions: ["graduation"] }), kind: "invitation" };
    const support = await account("katalog-support2@example.com", "support_admin");
    expect((await h.request("/api/v1/admin/templates", { cookie: support, json: body })).status).toBe(403);
    const add = (changes: Record<string, unknown>) => h.request("/api/v1/admin/templates", { cookie, json: { ...body, ...changes } });
    expect((await add({ theme: "midnight" })).status).toBe(400);
    expect(await (await add({ occasions: ["christmas"] })).json()).toEqual({ error: "occasion_kind" });
    const { id } = await (await add({})).json<{ id: number }>();
    expect(id).toBeGreaterThanOrEqual(1000);

    const owner = await h.signUp("katalog-wisuda@example.com");
    const editor = await h.createPage(owner, "graduation", "katalog-wisuda");
    const { templates } = await (await h.request(editor, { cookie: owner })).json<{ templates: { id: number; name: string }[] }>();
    expect(templates).toContainEqual(expect.objectContaining({ id, name: "Wisuda Sakura!" }));
    expect((await h.request(`${editor}/template`, { method: "PUT", cookie: owner, json: { templateId: id } })).status).toBe(200);

    const remove = (who: string) => h.request(`/api/v1/admin/templates/${id}`, { method: "DELETE", cookie: who });
    const inUse = await remove(cookie);
    expect([inUse.status, await inUse.json()]).toEqual([409, { error: "template_in_use" }]);
    await h.db.prepare("UPDATE pages SET template_id = 35 WHERE slug = 'katalog-wisuda'").run();
    expect((await remove(support)).status).toBe(403);
    expect((await remove(cookie)).status).toBe(200);
    expect((await remove(cookie)).status).toBe(404);
    const { results } = await h.db.prepare("SELECT action FROM audit_logs WHERE entity_id = ? AND entity_type = 'template' ORDER BY id").bind(String(id)).all<{ action: string }>();
    expect(results.map((row) => row.action)).toEqual(["template.create", "template.delete"]);
  });

  test("admin-made templates are numbered apart from the ones in migrations", () => {
    expect(newTemplateKeys("invitation", "Élégant  Rosé", [1, 40])).toEqual({ id: 1000, code: "invitation-elegant-rose-1000" });
    expect(newTemplateKeys("card", "春", [40, 1004])).toEqual({ id: 1005, code: "card-1005" });
  });
});
