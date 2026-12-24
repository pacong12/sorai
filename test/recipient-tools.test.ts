import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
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

const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
const T0 = "2027-01-10T03:00:00.000Z";

async function publishedWedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, form: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    form: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung Serbaguna", address: "Jl. Mawar 1" },
  });
  expect(msg(await h.request(`${editor}/publish`, { cookie, form: {} }))).toBe("ok_published");
  return { cookie, editor };
}

async function onlyRecipient(slug: string): Promise<{ id: number; code: string; sent_at: string | null; opened_at: string | null }> {
  const row = await h.db
    .prepare("SELECT r.id, r.code, r.sent_at, r.opened_at FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ?")
    .bind(slug)
    .first<{ id: number; code: string; sent_at: string | null; opened_at: string | null }>();
  if (!row) throw new Error("no recipient");
  return row;
}

describe("F-27 send and open status", () => {
  test("Kirim WA records the send and hands over to WhatsApp", async () => {
    const { cookie, editor } = await publishedWedding("kirim-wa");
    await h.request(`${editor}/recipients`, { cookie, form: { name: "Pak Joko", phone: "081234567890" } });
    const { id } = await onlyRecipient("kirim-wa");
    const res = await h.request(`${editor}/recipients/${id}/whatsapp`, { cookie, form: {} });
    expect(res.status).toBe(303);
    expect(res.headers.get("Location")).toStartWith("https://wa.me/6281234567890?text=");
    expect((await onlyRecipient("kirim-wa")).sent_at).toBe(T0);
    expect(await (await h.request(`${editor}/recipients`, { cookie })).text()).toContain("Terkirim");
  });

  test("the first open of a personal link is kept", async () => {
    const { cookie, editor } = await publishedWedding("buka-link");
    await h.request(`${editor}/recipients`, { cookie, form: { name: "Bu Sari" } });
    const { code } = await onlyRecipient("buka-link");
    expect((await h.request(`/u/buka-link?to=${code}`)).status).toBe(200);
    h.setNow("2027-01-11T03:00:00.000Z");
    try {
      await h.request(`/u/buka-link?to=${code}`);
    } finally {
      h.setNow(T0);
    }
    expect((await onlyRecipient("buka-link")).opened_at).toBe(T0);
    expect(await (await h.request(`${editor}/recipients`, { cookie })).text()).toContain("Dibuka");
  });

  test("another page's recipient cannot be marked sent", async () => {
    const owner = await publishedWedding("wa-pemilik");
    await h.request(`${owner.editor}/recipients`, { cookie: owner.cookie, form: { name: "Tamu" } });
    const { id } = await onlyRecipient("wa-pemilik");
    const other = await publishedWedding("wa-lain");
    expect((await h.request(`${other.editor}/recipients/${id}/whatsapp`, { cookie: other.cookie, form: {} })).status).toBe(404);
    expect((await onlyRecipient("wa-pemilik")).sent_at).toBeNull();
  });
});

describe("F-28 CSV export", () => {
  test("members download recipients with links and neutralised formulas", async () => {
    const { cookie, editor } = await publishedWedding("ekspor-csv");
    await h.request(`${editor}/recipients/import`, { cookie, form: { lines: "=HYPERLINK(1), 081200000001\nAni" } });
    const res = await h.request(`${editor}/recipients.csv`, { cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="ekspor-csv-penerima.csv"');
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const body = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await res.arrayBuffer());
    expect(body.startsWith("﻿Nama,Nomor WhatsApp,Link personal")).toBe(true);
    expect(body).toContain("'=HYPERLINK(1),6281200000001,http://localhost:8787/u/ekspor-csv?to=");
  });

  test("non-members get 404", async () => {
    const { editor } = await publishedWedding("csv-rahasia");
    const stranger = await h.signUp("bukan-anggota@example.com");
    expect((await h.request(`${editor}/recipients.csv`, { cookie: stranger })).status).toBe(404);
  });
});
