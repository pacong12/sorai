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

const NOW = "2027-01-10T03:00:00.000Z";
const at = (hour: number) => `2027-01-10T0${hour}:00:00.000Z`;
type Notices = { unread: number; notices: { kind: string; name?: string; at: string; pageId: number; pageTitle: string; isUnread: boolean }[] };
type Payments = { orders: { publicId: string; status: string; pageId: number | null; pageTitle: string | null; receipt: string | null }[] };

async function owner(slug: string) {
  const email = `${slug}@example.com`;
  const cookie = await h.signUp(email);
  const editor = await h.createPage(cookie, "wedding", slug, { isPaid: false });
  const found = await h.db.prepare("SELECT id FROM user WHERE email = ?").bind(email).first<{ id: string }>();
  return { cookie, editor, userId: found?.id ?? "", pageId: Number(editor.split("/").at(-1)) };
}
const order = (slug: string, { userId, pageId }: { userId: string; pageId: number }, status: "paid" | "pending", expiresAt: string) =>
  h.db
    .prepare(
      `INSERT INTO orders (public_id, user_id, page_id, plan_id, items, invoice_number, amount, total_amount, status, provider, provider_ref, checkout_url, paid_at, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, 3, '[{"code":"invitation","quantity":1,"unitAmount":35000}]', ?, 35000, 35123, ?, 'nyecan', ?, 'https://pay.example.test/c', ?, ?, ?, ?)`,
    )
    .bind(slug, userId, pageId, status === "paid" ? 900 + pageId : null, status, `inv_${slug}`, status === "paid" ? at(1) : null, expiresAt, at(1), at(1))
    .run();
const rsvp = (pageId: number, name: string, when: string) => h.db.prepare("INSERT INTO rsvps (page_id, name, attendance, pax, created_at, updated_at) VALUES (?, ?, 'yes', 2, ?, ?)").bind(pageId, name, when, when).run();
const wish = (pageId: number, name: string, when: string) => h.db.prepare("INSERT INTO wishes (page_id, name, message, ip_hash, created_at) VALUES (?, ?, ?, 'x', ?)").bind(pageId, name, "Selamat ".repeat(40), when).run();
const noticesOf = async (cookie: string) => (await h.request("/api/v1/notices", { cookie })).json<Notices>();
const see = (cookie: string, until: string) => outcome(h.request("/api/v1/notices/seen", { method: "PUT", cookie, json: { until } }));

describe("T-063 bell", () => {
  test("payments, RSVPs and wishes of the user's own pages, newest first", async () => {
    h.setNow(NOW);
    const mine = await owner("lonceng-a");
    const other = await owner("lonceng-b");
    await order("WRL-LONCENG", mine, "paid", at(2));
    await rsvp(mine.pageId, "Sari", at(2));
    await wish(mine.pageId, "Budi", at(3));
    await rsvp(other.pageId, "Orang lain", at(2));
    const { notices, unread } = await noticesOf(mine.cookie);
    expect(notices.map(({ kind, name }) => [kind, name])).toEqual([["wish", "Budi"], ["rsvp", "Sari"], ["payment", undefined]]);
    expect(unread).toBe(3);
    expect(JSON.stringify(notices)).not.toContain("Orang lain");
    expect(JSON.stringify(notices).length).toBeLessThan(1_200);
  });

  test("what was shown is read; what comes later is not", async () => {
    const { cookie, pageId } = await owner("lonceng-c");
    await rsvp(pageId, "Sari", at(1));
    expect(await see(cookie, at(1))).toBe("ok");
    await rsvp(pageId, "Dewi", at(2));
    expect((await noticesOf(cookie)).notices.map(({ name, isUnread }) => [name, isUnread])).toEqual([["Dewi", true], ["Sari", false]]);
    await see(cookie, at(2));
    await see(cookie, at(1));
    expect((await noticesOf(cookie)).unread).toBe(0);
    expect(await see(cookie, "2099-01-01T00:00:00.000Z")).toBe("invalid_input");
  });

  test("deleting guest data also empties the bell", async () => {
    const { cookie, editor, pageId } = await owner("lonceng-d");
    await rsvp(pageId, "Sari", at(1));
    await wish(pageId, "Budi", at(1));
    await h.request(`${editor}/guest-data/delete`, { cookie, json: { confirm: true } });
    expect((await noticesOf(cookie)).notices).toEqual([]);
  });

  test("needs a signed-in user", async () => {
    for (const path of ["/api/v1/notices", "/api/v1/payments"]) expect((await h.request(path)).status).toBe(401);
  });
});

describe("T-063 payments of all pages", () => {
  test("lists only the user's own orders and says when an open one has run out", async () => {
    const mine = await owner("bayar-a");
    const other = await owner("bayar-b");
    await order("WRL-MINE", mine, "paid", at(2));
    await order("WRL-LATE", mine, "pending", at(2));
    await order("WRL-OTHER", other, "paid", at(2));
    const { orders } = await (await h.request("/api/v1/payments", { cookie: mine.cookie })).json<Payments>();
    expect(orders.map(({ publicId, status, pageId }) => [publicId, status, pageId])).toEqual([["WRL-LATE", "expired", mine.pageId], ["WRL-MINE", "paid", mine.pageId]]);
    expect(orders[1]?.receipt).toMatch(/^NOTA-2027-\d{5}$/);
  });
});
