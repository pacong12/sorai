import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createHarness, outcome, type Harness } from "./harness";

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
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung Serbaguna", address: "Jl. Mawar 1" },
  });
  expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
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
  test("Kirim WA records the send; the link opens WhatsApp for that guest", async () => {
    const { cookie, editor } = await publishedWedding("kirim-wa");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Pak Joko", phone: "081234567890" } });
    const { id } = await onlyRecipient("kirim-wa");
    const listed = async () => (await (await h.request(`${editor}/recipients`, { cookie })).json<{ recipients: Record<string, unknown>[] }>()).recipients[0];
    expect((await listed())?.whatsappUrl).toStartWith("https://wa.me/6281234567890?text=");
    expect(await outcome(h.request(`${editor}/recipients/${id}/sent`, { cookie, json: {} }))).toBe("ok");
    expect((await onlyRecipient("kirim-wa")).sent_at).toBe(T0);
    expect((await listed())?.sentAt).toBe(T0);
  });

  test("T-070: the message follows the language of the page, not of the dashboard", async () => {
    const { cookie, editor } = await publishedWedding("wa-language");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Emma", phone: "+447911123456" } });
    await h.db.prepare("UPDATE pages SET locale = 'en' WHERE slug = ?").bind("wa-language").run();
    const { recipients } = await (await h.request(`${editor}/recipients?lang=id`, { cookie })).json<{ recipients: { whatsappUrl: string }[] }>();
    const text = new URL(recipients[0]?.whatsappUrl ?? "").searchParams.get("text");
    expect(text).toStartWith("Dear Emma,");
    expect(text).toEndWith("Budi Santoso");
    expect(text).toContain("let us know if you can come");
    await h.db.prepare("UPDATE pages SET hidden_parts = '[\"rsvp\"]' WHERE slug = ?").bind("wa-language").run();
    const hidden = await (await h.request(`${editor}/recipients`, { cookie })).json<{ recipients: { whatsappUrl: string }[] }>();
    expect(new URL(hidden.recipients[0]?.whatsappUrl ?? "").searchParams.get("text")).not.toContain("let us know");
  });

  test("T-071: a name with a comma keeps it, and a list over the limit says so", async () => {
    const { cookie, editor } = await publishedWedding("guest-file");
    const add = (lines: string) => h.request(`${editor}/recipients/import`, { cookie, json: { lines } });
    expect(await (await add("Ahmad, S.Kom\t0812-3456-7890\nTom, Jane\t")).json()).toEqual({ added: 2, completed: 0, skipped: 0, rejected: [] });
    expect(await outcome(add(Array.from({ length: 501 }, (_, i) => `Guest ${i}`).join("\n")))).toBe("import_too_many");
  });

  test("T-072: uploading the list again adds only the new guests", async () => {
    const { cookie, editor } = await publishedWedding("same-list");
    const add = async (lines: string) => (await h.request(`${editor}/recipients/import`, { cookie, json: { lines } })).json();
    const list = "Pak Joko, 0812-3456-7890\nBu Siti";
    expect(await add(list)).toEqual({ added: 2, completed: 0, skipped: 0, rejected: [] });
    const before = (await h.db.prepare("SELECT code FROM recipients ORDER BY id").all()).results;
    expect(await add(`${list}\nThe Wilsons, +44 7911 123456`)).toEqual({ added: 1, completed: 0, skipped: 2, rejected: [] });
    expect(await add(list)).toEqual({ added: 0, completed: 0, skipped: 2, rejected: [] });
    expect(await add("Pak Joko, 081234567890\nBu Siti, +62 813 0000 1111")).toEqual({ added: 0, completed: 1, skipped: 1, rejected: [] });
    expect((await h.db.prepare("SELECT phone FROM recipients WHERE name = 'Bu Siti' AND phone IS NOT NULL").all()).results).toEqual([{ phone: "6281300001111" }]);
    // The links already sent keep working.
    expect((await h.db.prepare("SELECT code FROM recipients ORDER BY id").all()).results.slice(0, before.length)).toEqual(before);
  });

  test("the first open of a personal link is kept", async () => {
    const { cookie, editor } = await publishedWedding("buka-link");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Bu Sari" } });
    const { code } = await onlyRecipient("buka-link");
    const link = `/u/buka-link/bu-sari-${code.toLowerCase()}`;
    expect((await h.request(link)).status).toBe(200);
    h.setNow("2027-01-11T03:00:00.000Z");
    try {
      await h.request(link);
    } finally {
      h.setNow(T0);
    }
    expect((await onlyRecipient("buka-link")).opened_at).toBe(T0);
    expect(await (await h.request(`${editor}/recipients`, { cookie })).json()).toMatchObject({ recipients: [{ openedAt: T0 }] });
  });

  test("another page's recipient cannot be marked sent", async () => {
    const owner = await publishedWedding("wa-pemilik");
    await h.request(`${owner.editor}/recipients`, { cookie: owner.cookie, json: { name: "Tamu" } });
    const { id } = await onlyRecipient("wa-pemilik");
    const other = await publishedWedding("wa-lain");
    expect((await h.request(`${other.editor}/recipients/${id}/sent`, { cookie: other.cookie, json: {} })).status).toBe(404);
    expect((await onlyRecipient("wa-pemilik")).sent_at).toBeNull();
  });
});

describe("editing a recipient", () => {
  test("the name and number change, and a link that was already sent still opens", async () => {
    const { cookie, editor } = await publishedWedding("ubah-tamu");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Pak Jko", phone: "081234567890" } });
    const { id, code } = await onlyRecipient("ubah-tamu");
    const change = (json: unknown) => outcome(h.request(`${editor}/recipients/${id}`, { method: "PUT", cookie, json }));
    expect(await change({ name: "Pak Joko", phone: "9123 4567", country: "SG", eventIds: [] })).toBe("ok");
    expect(await (await h.request(`${editor}/recipients`, { cookie })).json()).toMatchObject({ recipients: [{ name: "Pak Joko", phone: "6591234567" }] });
    const old = await h.request(`/u/ubah-tamu/pak-jko-${code.toLowerCase()}`);
    expect([old.status, old.headers.get("Location")]).toEqual([301, `/u/ubah-tamu/pak-joko-${code.toLowerCase()}`]);

    expect(await change({ name: "Pak Joko", phone: "12" })).toBe("phone_invalid");
    expect(await change({ name: "", phone: "" })).toBe("invalid_input");
    expect(await change({ name: "Pak Joko", phone: "" })).toBe("ok");
    expect(await (await h.request(`${editor}/recipients`, { cookie })).json()).toMatchObject({ recipients: [{ name: "Pak Joko", phone: null }] });
  });
});

describe("F-28 CSV export", () => {
  test("members download recipients with links and neutralised formulas", async () => {
    const { cookie, editor } = await publishedWedding("ekspor-csv");
    await h.request(`${editor}/recipients/import`, { cookie, json: { lines: "=HYPERLINK(1), 081200000001\nAni" } });
    const res = await h.request(`${editor}/recipients.csv?lang=id`, { cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="ekspor-csv-guests.csv"');
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const body = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await res.arrayBuffer());
    expect(body.startsWith("﻿Nama,Nomor WhatsApp,Link personal")).toBe(true);
    expect(body).toContain("'=HYPERLINK(1),6281200000001,http://localhost:8787/u/ekspor-csv/hyperlink-1-");
  });

  test("T-072: the columns are in the language of the dashboard", async () => {
    const { cookie, editor } = await publishedWedding("csv-language");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Emma" } });
    await h.db.prepare("INSERT INTO rsvps (page_id, recipient_id, name, attendance, pax, created_at, updated_at) SELECT page_id, id, name, 'yes', 2, created_at, created_at FROM recipients WHERE name = 'Emma' AND page_id = (SELECT id FROM pages WHERE slug = 'csv-language')").run();
    const read = async (query: string) => (await h.request(`${editor}/recipients.csv${query}`, { cookie })).text();
    expect(await read("?lang=en")).toMatch(/Name,WhatsApp number,Personal link,Sent,Opened,RSVP,Number of guests,Food\r\nEmma,.*,Attending,2,/);
    expect(await read("?lang=de")).toContain("WhatsApp-Nummer");
    expect(await read("?lang=xx")).toContain("WhatsApp number");
  });

  test("non-members get 404", async () => {
    const { editor } = await publishedWedding("csv-rahasia");
    const stranger = await h.signUp("bukan-anggota@example.com");
    expect((await h.request(`${editor}/recipients.csv`, { cookie: stranger })).status).toBe(404);
  });
});

describe("F-25 countdown and calendar file", () => {
  test("the public page counts down to the next event and links its calendar file", async () => {
    await publishedWedding("hitung-mundur");
    const html = await (await h.request("/u/hitung-mundur")).text();
    expect(html).toContain('data-countdown="2027-02-13T12:00:00.000Z"');
    const link = /href="(\/u\/hitung-mundur\/calendar\/\d+)"/.exec(html)?.[1];
    if (!link) throw new Error("no calendar link");
    const res = await h.request(link);
    expect(res.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    const ics = await res.text();
    expect(ics).toContain("DTSTART:20270213T120000Z");
    expect(ics).toContain("DTEND:20270213T140000Z");
    expect(ics).toContain("URL:http://localhost:8787/u/hitung-mundur");
  });

  test("past events show no countdown", async () => {
    await publishedWedding("sudah-lewat");
    h.setNow("2027-03-01T00:00:00.000Z");
    try {
      expect(await (await h.request("/u/sudah-lewat")).text()).not.toContain("data-countdown");
    } finally {
      h.setNow(T0);
    }
  });

  test("calendar files are 404 for unknown, foreign or draft events", async () => {
    const { cookie, editor } = await publishedWedding("kalender-a");
    await h.createPage(cookie, "wedding", "kalender-draf");
    const html = await (await h.request("/u/kalender-a")).text();
    const eventId = /\/calendar\/(\d+)/.exec(html)?.[1];
    expect((await h.request("/u/kalender-a/calendar/999999")).status).toBe(404);
    expect((await h.request(`/u/kalender-draf/calendar/${eventId}`)).status).toBe(404);
    expect(editor).toBeTruthy();
  });
});

describe("F-29 duplicate page", () => {
  test("copies content as a new draft without recipients", async () => {
    const { cookie, editor } = await publishedWedding("lebaran-2026");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Tamu Lama" } });
    const res = await h.request(`${editor}/duplicate`, { cookie, json: { slug: "lebaran-2027" } });
    expect(res.status).toBe(201);
    const { id } = await res.json<{ id: number }>();
    const copyEditor = await (await h.request(`/api/v1/pages/${id}`, { cookie })).text();
    expect(copyEditor).toContain("Budi Santoso");
    expect(copyEditor).toContain("Resepsi");
    const copy = await h.db
      .prepare("SELECT status, (SELECT COUNT(*) FROM recipients WHERE page_id = pages.id) AS n FROM pages WHERE slug = 'lebaran-2027'")
      .first<{ status: string; n: number }>();
    expect(copy).toEqual({ status: "draft", n: 0 });
  });

  test("a taken slug is refused and non-members get 404", async () => {
    const { cookie, editor } = await publishedWedding("salin-a");
    expect(await outcome(h.request(`${editor}/duplicate`, { cookie, json: { slug: "salin-a" } }))).toBe("slug_taken");
    const stranger = await h.signUp("penyalin@example.com");
    expect((await h.request(`${editor}/duplicate`, { cookie: stranger, json: { slug: "salin-curian" } })).status).toBe(404);
  });
});
