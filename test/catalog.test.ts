import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { planProblem, uncoveredOccasions } from "../src/domain/catalog-rules";
import { OCCASIONS } from "../src/domain/occasions";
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

const BOUNDS = { min: 1_000, max: 99_999_000 };

async function account(email: string, role: "customer" | "support_admin" | "super_admin") {
  const cookie = await h.signUp(email);
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
  return cookie;
}

const planBody = (overrides: Record<string, unknown> = {}) => ({
  name: "Undangan Basic",
  priceIdr: 59_000,
  maxRecipients: 300,
  maxPhotos: 10,
  hasWatermark: false,
  hasMusic: true,
  hasCheckin: false,
  isActive: true,
  ...overrides,
});

const planId = async (code: string) => (await h.db.prepare("SELECT id FROM plans WHERE code = ?").bind(code).first<{ id: number }>())?.id ?? 0;

const templateBody = (overrides: Record<string, unknown> = {}) => ({ name: "Klasik", tier: "free", theme: "wedding", isActive: true, sortOrder: 1, occasions: ["wedding"], ...overrides });

describe("T-017 catalog rules", () => {
  test.each([
    [true, 0, true, null],
    [true, 5_000, true, "free_plan_locked"],
    [true, 0, false, "free_plan_locked"],
    [false, 999, true, "price_out_of_range"],
    [false, 1_000, true, null],
    [false, 99_999_000, false, null],
    [false, 100_000_000, true, "price_out_of_range"],
  ] as const)("free=%p price=%p active=%p gives %p", (isFree, priceIdr, isActive, expected) => {
    expect(planProblem({ isFree, priceIdr, isActive }, BOUNDS)).toBe(expected);
  });

  test("an occasion with no active free template is reported", () => {
    const all = Object.keys(OCCASIONS);
    expect(uncoveredOccasions([{ id: 1, kind: "invitation", tier: "free", isActive: true, occasions: all }])).toEqual([]);
    expect(uncoveredOccasions([{ id: 1, kind: "invitation", tier: "premium", isActive: true, occasions: all }])).toHaveLength(all.length);
    expect(uncoveredOccasions([{ id: 1, kind: "invitation", tier: "free", isActive: false, occasions: all }])).toEqual(expect.arrayContaining(["wedding", "eid_fitr"]));
  });
});

describe("T-017 plan and template admin", () => {
  test("support admins read the catalog but only a super admin changes it", async () => {
    const support = await account("katalog-support@example.com", "support_admin");
    expect((await h.request("/api/v1/admin/plans", { cookie: support })).status).toBe(200);
    expect((await h.request("/api/v1/admin/templates", { cookie: support })).status).toBe(200);
    const basic = await planId("invitation_basic");
    expect((await h.request(`/api/v1/admin/plans/${basic}`, { method: "PUT", cookie: support, json: planBody() })).status).toBe(403);
    expect((await h.request("/api/v1/admin/templates/1", { method: "PUT", cookie: support, json: templateBody() })).status).toBe(403);
    const customer = await account("katalog-pelanggan@example.com", "customer");
    expect((await h.request("/api/v1/admin/plans", { cookie: customer })).status).toBe(404);
  });

  test("a super admin changes a price, the pricing page shows it, and the change is audited", async () => {
    const cookie = await account("katalog-super@example.com", "super_admin");
    const basic = await planId("invitation_basic");
    const res = await h.request(`/api/v1/admin/plans/${basic}`, { method: "PUT", cookie, json: planBody({ priceIdr: 59_000 }) });
    expect(res.status).toBe(200);
    expect((await (await h.request("/harga")).text()).replace(/\s/g, "")).toContain("Rp59.000");
    const audit = await h.db.prepare("SELECT entity_id, meta_json FROM audit_logs WHERE action = 'plan.update'").first<{ entity_id: string; meta_json: string }>();
    expect(audit?.entity_id).toBe(String(basic));
    expect(JSON.parse(audit?.meta_json ?? "{}").before.priceIdr).toBe(49_000);
  });

  test("the free plan cannot be priced or switched off, and a paid price must be payable", async () => {
    const cookie = await account("katalog-super2@example.com", "super_admin");
    const free = await planId("free");
    const freeBody = planBody({ name: "Gratis", priceIdr: 0, maxRecipients: 30, maxPhotos: 0, hasWatermark: true, hasMusic: false });
    expect((await h.request(`/api/v1/admin/plans/${free}`, { method: "PUT", cookie, json: { ...freeBody, priceIdr: 5_000 } })).status).toBe(422);
    expect((await h.request(`/api/v1/admin/plans/${free}`, { method: "PUT", cookie, json: { ...freeBody, isActive: false } })).status).toBe(422);
    expect((await h.request(`/api/v1/admin/plans/${free}`, { method: "PUT", cookie, json: freeBody })).status).toBe(200);
    const basic = await planId("invitation_basic");
    const cheap = await h.request(`/api/v1/admin/plans/${basic}`, { method: "PUT", cookie, json: planBody({ priceIdr: 500 }) });
    expect(cheap.status).toBe(422);
    expect(await cheap.json()).toEqual({ error: "price_out_of_range" });
    expect((await h.request(`/api/v1/admin/plans/${basic}`, { method: "PUT", cookie, json: { ...planBody(), code: "x" } })).status).toBe(400);
  });

  test("template edits keep every occasion covered and occasions matching the template kind", async () => {
    const cookie = await account("katalog-super3@example.com", "super_admin");
    // Leaves Klasik as the only free wedding template.
    await h.db.prepare("UPDATE templates SET is_active = 0 WHERE code IN ('undangan-wayang', 'undangan-wau')").run();
    const off = await h.request("/api/v1/admin/templates/1", { method: "PUT", cookie, json: templateBody({ isActive: false }) });
    expect(off.status).toBe(422);
    expect(await off.json()).toEqual({ error: "occasion_uncovered", occasions: ["wedding"] });
    const card = await h.request("/api/v1/admin/templates/1", { method: "PUT", cookie, json: templateBody({ occasions: ["wedding", "eid_fitr"] }) });
    expect(await card.json()).toEqual({ error: "occasion_kind" });

    const widen = await h.request("/api/v1/admin/templates/5", {
      method: "PUT",
      cookie,
      json: templateBody({ name: "Sederhana", theme: "brand", sortOrder: 5, occasions: ["gathering", "anniversary", "wedding"] }),
    });
    expect(widen.status).toBe(200);
    expect((await h.request("/api/v1/admin/templates/1", { method: "PUT", cookie, json: templateBody({ isActive: false }) })).status).toBe(200);
    const created = await h.createPage(await h.signUp("katalog-pemilik@example.com"), "wedding", "katalog-nikah");
    expect(created).toContain("/api/v1/pages/");
    const row = await h.db.prepare("SELECT template_id FROM pages WHERE slug = 'katalog-nikah'").first<{ template_id: number }>();
    expect(row?.template_id).toBe(5);
    const list = (await (await h.request("/api/v1/admin/templates", { cookie })).json()) as { templates: { id: number; isActive: boolean; occasions: string[] }[] };
    expect(list.templates.find((template) => template.id === 1)?.isActive).toBe(false);
    expect(list.templates.find((template) => template.id === 5)?.occasions).toContain("wedding");
  });
});
