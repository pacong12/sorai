import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { guestDataPurgeDate, retentionCutoff } from "../src/modules/privacy/guest-data.repository";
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

async function pageWithGuests(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  await h.request(`${editor}/recipients`, { cookie, json: { name: "Pak Joko", phone: "08123456789" } });
  await h.request(`/u/${slug}/rsvp`, { form: { name: "Tamu Umum", attendance: "yes", pax: "2" } });
  await h.request(`/u/${slug}/wishes`, { form: { name: "Tamu Umum", message: "Selamat menempuh hidup baru" } });
  return { cookie, editor };
}

async function guestRows(slug: string) {
  const row = await h.db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM recipients r WHERE r.page_id = p.id) AS recipients,
              (SELECT COUNT(*) FROM rsvps v WHERE v.page_id = p.id) AS rsvps,
              (SELECT COUNT(*) FROM wishes w WHERE w.page_id = p.id) AS wishes,
              p.guest_data_purged_at AS purgedAt
       FROM pages p WHERE p.slug = ?`,
    )
    .bind(slug)
    .first<{ recipients: number; rsvps: number; wishes: number; purgedAt: string | null }>();
  return row;
}

const archive = (slug: string, archivedAt: string) =>
  h.db.prepare("UPDATE pages SET status = 'archived', archived_at = ? WHERE slug = ?").bind(archivedAt, slug).run();

describe("BR-05 guest data retention", () => {
  test("the deadline is 90 days after archiving", () => {
    expect(guestDataPurgeDate("2027-01-01T00:00:00.000Z")).toBe("2027-04-01T00:00:00.000Z");
    expect(retentionCutoff("2027-04-01T00:00:00.000Z")).toBe("2027-01-01T00:00:00.000Z");
  });

  test("the daily job deletes guest data only once an archived page is past 90 days", async () => {
    await pageWithGuests("retensi-lama");
    await pageWithGuests("retensi-baru");
    await pageWithGuests("retensi-terbit");
    expect(await guestRows("retensi-lama")).toMatchObject({ recipients: 1, rsvps: 1, wishes: 1, purgedAt: null });
    await archive("retensi-lama", "2027-01-01T00:00:00.000Z");
    await archive("retensi-baru", "2027-03-15T00:00:00.000Z");

    await runDailyJobs(createDb(h.db), "2027-04-02T00:00:00.000Z", h.media);

    expect(await guestRows("retensi-lama")).toEqual({ recipients: 0, rsvps: 0, wishes: 0, purgedAt: "2027-04-02T00:00:00.000Z" });
    expect(await guestRows("retensi-baru")).toMatchObject({ recipients: 1, rsvps: 1, wishes: 1, purgedAt: null });
    expect(await guestRows("retensi-terbit")).toMatchObject({ recipients: 1, rsvps: 1, wishes: 1, purgedAt: null });
    expect((await h.request("/u/retensi-lama")).status).toBe(200);
  });

  test("the owner sees the deadline and can delete guest data early after confirming", async () => {
    const { cookie, editor } = await pageWithGuests("retensi-pemilik");
    await archive("retensi-pemilik", "2027-01-05T00:00:00.000Z");
    const guestData = async () => (await (await h.request(`${editor}/recipients`, { cookie })).json<{ guestData: { purgedAt: string | null; purgeOn: string | null } }>()).guestData;
    expect(await guestData()).toEqual({ purgedAt: null, purgeOn: "2027-04-05T00:00:00.000Z" });
    expect(await outcome(h.request(`${editor}/guest-data/delete`, { cookie, json: {} }))).toBe("guest_data_confirm");
    expect((await guestRows("retensi-pemilik"))?.recipients).toBe(1);
    expect(await outcome(h.request(`${editor}/guest-data/delete`, { cookie, json: { confirm: true } }))).toBe("ok");
    expect(await guestRows("retensi-pemilik")).toMatchObject({ recipients: 0, rsvps: 0, wishes: 0 });
    expect((await guestData()).purgedAt).not.toBeNull();
  });

  test("another user cannot delete someone else's guest data", async () => {
    const { editor } = await pageWithGuests("retensi-asing");
    const stranger = await h.signUp("orang-lain-retensi@example.com");
    expect((await h.request(`${editor}/guest-data/delete`, { cookie: stranger, json: { confirm: true } })).status).toBe(404);
    expect((await guestRows("retensi-asing"))?.recipients).toBe(1);
  });
});
