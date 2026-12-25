import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { isMp3 } from "../src/domain/audio-sniff";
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

const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0]);

async function account(email: string, role: "customer" | "support_admin" | "super_admin" = "customer") {
  const cookie = await h.signUp(email);
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
  const row = await h.db.prepare("SELECT id FROM user WHERE email = ?").bind(email).first<{ id: string }>();
  return { cookie, id: row?.id ?? "" };
}

async function publishedPage(cookie: string, slug: string) {
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  const row = await h.db.prepare("SELECT id FROM pages WHERE slug = ?").bind(slug).first<{ id: number }>();
  return { editor, id: row?.id ?? 0 };
}

const auditCount = async (action: string) =>
  (await h.db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = ?").bind(action).first<{ n: number }>())?.n ?? 0;

describe("F-30 admin access", () => {
  test("customers get 404 on every admin endpoint", async () => {
    const { cookie } = await account("admin-pelanggan@example.com");
    for (const path of ["/overview", "/pages", "/users", "/orders", "/audit", "/music"]) {
      expect((await h.request(`/api/v1/admin${path}`, { cookie })).status).toBe(404);
    }
    expect((await h.request("/api/v1/admin/pages/1/suspend", { cookie, json: { reason: "Melanggar ketentuan" } })).status).toBe(404);
  });

  test("only a super admin changes roles, and never their own", async () => {
    const support = await account("admin-support@example.com", "support_admin");
    const boss = await account("admin-super@example.com", "super_admin");
    const target = await account("admin-target@example.com");
    expect((await h.request(`/api/v1/admin/users/${target.id}/role`, { cookie: support.cookie, json: { role: "support_admin" } })).status).toBe(403);
    expect((await h.request(`/api/v1/admin/users/${boss.id}/role`, { cookie: boss.cookie, json: { role: "customer" } })).status).toBe(422);
    expect((await h.request(`/api/v1/admin/users/${target.id}/role`, { cookie: boss.cookie, json: { role: "root" } })).status).toBe(400);
    const res = await h.request(`/api/v1/admin/users/${target.id}/role`, { cookie: boss.cookie, json: { role: "support_admin" } });
    expect(await res.json()).toEqual({ platformRole: "support_admin" });
    const session = await (await h.request("/api/v1/session", { cookie: target.cookie })).json<{ user: { platformRole: string } }>();
    expect(session.user.platformRole).toBe("support_admin");
    expect(await auditCount("user.role")).toBe(1);
  });

  test("staff search users and pages", async () => {
    const support = await account("admin-cari@example.com", "support_admin");
    const owner = await account("pemilik-dicari@example.com");
    await publishedPage(owner.cookie, "halaman-dicari");
    const users = await (await h.request("/api/v1/admin/users?q=pemilik-dicari", { cookie: support.cookie })).json<{ users: { email: string; pages: number }[] }>();
    expect(users.users).toEqual([expect.objectContaining({ email: "pemilik-dicari@example.com", pages: 1 })]);
    const pages = await (await h.request("/api/v1/admin/pages?q=halaman-dicari", { cookie: support.cookie })).json<{ pages: { slug: string; ownerEmail: string }[] }>();
    expect(pages.pages).toEqual([expect.objectContaining({ slug: "halaman-dicari", ownerEmail: "pemilik-dicari@example.com" })]);
    const wildcard = await (await h.request("/api/v1/admin/users?q=%25", { cookie: support.cookie })).json<{ users: unknown[] }>();
    expect(wildcard.users).toEqual([]);
  });
});

describe("BR-06 suspend and restore", () => {
  test("a suspended page disappears publicly and the owner sees the reason", async () => {
    const support = await account("admin-tangguh@example.com", "support_admin");
    const owner = await account("pemilik-tangguh@example.com");
    const { editor, id } = await publishedPage(owner.cookie, "halaman-tangguh");
    expect((await h.request(`/api/v1/admin/pages/${id}/suspend`, { cookie: support.cookie, json: { reason: "x" } })).status).toBe(400);
    const res = await h.request(`/api/v1/admin/pages/${id}/suspend`, { cookie: support.cookie, json: { reason: "Foto melanggar ketentuan" } });
    expect(await res.json()).toEqual({ status: "suspended" });
    expect((await h.request("/u/halaman-tangguh")).status).toBe(404);
    expect(await (await h.request(editor, { cookie: owner.cookie })).text()).toContain("Foto melanggar ketentuan");
    expect((await h.request(`${editor}/publish`, { cookie: owner.cookie, json: {} })).status).not.toBe(200);
    expect((await h.request("/u/halaman-tangguh")).status).toBe(404);
    expect((await h.request(`/api/v1/admin/pages/${id}/suspend`, { cookie: support.cookie, json: { reason: "Foto melanggar ketentuan" } })).status).toBe(422);

    expect(await (await h.request(`/api/v1/admin/pages/${id}/restore`, { cookie: support.cookie, json: {} })).json()).toEqual({ status: "draft" });
    expect((await h.request(`/api/v1/admin/pages/${id}/restore`, { cookie: support.cookie, json: {} })).status).toBe(422);
    const audit = await (await h.request("/api/v1/admin/audit", { cookie: support.cookie })).json<{ entries: { action: string; actorEmail: string }[] }>();
    expect(audit.entries.slice(0, 2).map((entry) => entry.action)).toEqual(["page.restore", "page.suspend"]);
    expect(audit.entries[0]?.actorEmail).toBe("admin-tangguh@example.com");
  });

  test("the audit log cannot be edited or deleted", async () => {
    await expect(h.db.prepare("UPDATE audit_logs SET action = 'page.restore'").run()).rejects.toThrow(/append-only/);
    await expect(h.db.prepare("DELETE FROM audit_logs").run()).rejects.toThrow(/append-only/);
  });
});

describe("F-23 music library", () => {
  test("MP3 is recognised by its bytes", () => {
    expect(isMp3(MP3)).toBe(true);
    expect(isMp3(new Uint8Array([0xff, 0xfb, 0x90]))).toBe(true);
    expect(isMp3(new TextEncoder().encode("<html>"))).toBe(false);
  });

  test("an admin uploads a licensed track; owners can pick it once active", async () => {
    const support = await account("admin-musik@example.com", "support_admin");
    const form = new FormData();
    form.set("title", "Lagu Uji");
    form.set("artist", "Penyanyi Uji");
    form.set("license", "CC BY 4.0, sumber contoh");
    form.set("file", new File([MP3], "lagu.mp3", { type: "audio/mpeg" }));
    const res = await h.request("/api/v1/admin/music", { cookie: support.cookie, multipart: form });
    expect(res.status).toBe(201);
    const { storageKey } = await res.json<{ storageKey: string }>();
    expect(await h.media.get(`music/${storageKey}`)).not.toBeNull();
    expect((await h.request(`/music/${storageKey}`)).status).toBe(200);

    const tracks = await (await h.request("/api/v1/admin/music", { cookie: support.cookie })).json<{ tracks: { id: number }[] }>();
    const trackId = tracks.tracks[0]?.id ?? 0;
    await h.request(`/api/v1/admin/music/${trackId}/active`, { cookie: support.cookie, json: { isActive: false } });
    expect((await h.request(`/music/${storageKey}`)).status).toBe(404);
    expect(await auditCount("music.add")).toBe(1);
    expect(await auditCount("music.toggle")).toBe(1);
  });

  test("a non-MP3 upload is refused", async () => {
    const support = await account("admin-musik-salah@example.com", "support_admin");
    const form = new FormData();
    form.set("title", "Bukan lagu");
    form.set("artist", "-");
    form.set("license", "tidak ada");
    form.set("file", new File([new TextEncoder().encode("<html>")], "lagu.mp3", { type: "audio/mpeg" }));
    expect((await h.request("/api/v1/admin/music", { cookie: support.cookie, multipart: form })).status).toBe(415);
  });
});

describe("F-20 reconcile", () => {
  test("an admin asks Nyecan for a missed payment and the order is fulfilled with the webhook checks", async () => {
    const support = await account("admin-rekon@example.com", "super_admin");
    const owner = await account("pemilik-rekon@example.com");
    const { editor } = await publishedPage(owner.cookie, "halaman-rekon");
    await h.request(`${editor}/extras`, { method: "PUT", cookie: owner.cookie, json: { extras: ["checkin"] } });
    await h.db.prepare("UPDATE pages SET granted_items = json_remove(granted_items, '$.checkin') WHERE slug = 'halaman-rekon'").run();
    h.respondToPayments(({ url, init }) => {
      if (init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { external_id: string };
        return Response.json({ id: "inv_rekon", external_id: body.external_id, status: "PENDING", total_amount: 30_321, checkout_url: "https://pay.example.test/c/rekon", expires_at: "2027-01-10T04:00:00.000Z" });
      }
      expect(url).toEndWith("/api/v1/invoices/inv_rekon");
      return Response.json({ id: "inv_rekon", external_id: "SRI-REKON", status: "PAID", total_amount: 30_321, checkout_url: "https://pay.example.test/c/rekon", expires_at: "2027-01-10T04:00:00.000Z" });
    });
    await h.request(`${editor}/checkout`, { cookie: owner.cookie, json: { totalAmount: 30_000, currency: "IDR" } });
    const order = await h.db.prepare("SELECT public_id AS publicId FROM orders WHERE provider_ref = 'inv_rekon'").first<{ publicId: string }>();
    const res = await h.request(`/api/v1/admin/orders/${order?.publicId}/reconcile`, { cookie: support.cookie, json: {} });
    expect(await res.json()).toEqual({ providerStatus: "PAID", outcome: "fulfilled" });
    expect(await (await h.request(`${editor}/checkin`, { cookie: owner.cookie })).json()).toMatchObject({ isPaid: true });
    const orders = await (await h.request("/api/v1/admin/orders", { cookie: support.cookie })).json<{ orders: { publicId: string; status: string }[] }>();
    expect(orders.orders.find((row) => row.publicId === order?.publicId)?.status).toBe("paid");
    expect(await auditCount("order.reconcile")).toBe(1);
  });
});
