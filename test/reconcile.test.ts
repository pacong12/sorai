import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import type { Nyecan, NyecanInvoice } from "../src/modules/payments/nyecan";
import { reconcilePendingOrders } from "../src/modules/payments/reconcile.job";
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

const CREATED = "2027-01-10T03:00:00.000Z";
const EXPIRES = "2027-01-10T04:00:00.000Z";

function fakeNyecan(invoices: Record<string, Partial<NyecanInvoice>>, asked: string[]): Nyecan {
  return {
    createInvoice: async () => ({ ok: false, error: "gateway_error" }),
    getInvoice: async (id) => {
      asked.push(id);
      const found = invoices[id];
      if (!found) return { ok: false, error: "gateway_error" };
      return { ok: true, invoice: { id, external_id: "x", status: "PENDING", total_amount: 49_123, checkout_url: "https://pay.example.test/c", expires_at: EXPIRES, ...found } };
    },
  };
}

async function pendingOrder(slug: string, ref: string, createdAt = CREATED, expiresAt = EXPIRES) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const page = await h.createPage(cookie, "wedding", slug, { isPaid: false });
  await h.db
    .prepare(
      `INSERT INTO orders (public_id, page_id, plan_id, amount, total_amount, status, provider, provider_ref, checkout_url, expires_at, created_at, updated_at)
       SELECT ?, id, 3, 49000, 49123, 'pending', 'nyecan', ?, 'https://pay.example.test/c', ?, ?, ? FROM pages WHERE slug = ?`,
    )
    .bind(`SRI-${ref}`, ref, expiresAt, createdAt, createdAt, slug)
    .run();
  return { cookie, page };
}

const orderState = (ref: string) =>
  h.db
    .prepare("SELECT status, invoice_number AS invoice FROM orders WHERE provider_ref = ?")
    .bind(ref)
    .first<{ status: string; invoice: number | null }>();

describe("F-20 automatic reconcile", () => {
  test("a paid invoice whose webhook never came is fulfilled once, after the grace period", async () => {
    // An order from before T-033: no items, only the plan it bought.
    const { cookie, page } = await pendingOrder("rekon-otomatis", "inv_auto");
    const asked: string[] = [];
    const nyecan = fakeNyecan({ inv_auto: { status: "PAID" } }, asked);
    const db = createDb(h.db);
    expect((await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-10T03:05:00.000Z")).checked).toBe(0);
    expect(asked).toEqual([]);
    expect(await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-10T03:15:00.000Z")).toEqual({ checked: 1, fulfilled: 1, expired: 0 });
    expect(await orderState("inv_auto")).toEqual({ status: "paid", invoice: 1 });
    const { paid } = await (await h.request(page, { cookie })).json<{ paid: Record<string, number> }>();
    expect(paid).toMatchObject({ invitation: 1, photo: 10, music: 1, theme: 1, recipients: 1 });
    expect((await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-10T03:30:00.000Z")).checked).toBe(0);
  });

  test("a wrong amount is never fulfilled", async () => {
    await pendingOrder("rekon-nominal", "inv_short");
    const nyecan = fakeNyecan({ inv_short: { status: "PAID", total_amount: 1_000 } }, []);
    expect((await reconcilePendingOrders(createDb(h.db), { nyecan, paddle: null }, "2027-01-10T03:15:00.000Z")).fulfilled).toBe(0);
    expect(await orderState("inv_short")).toEqual({ status: "pending", invoice: null });
  });

  test("an expired invoice is marked expired only after the late-payment day", async () => {
    await pendingOrder("rekon-kedaluwarsa", "inv_old");
    const nyecan = fakeNyecan({ inv_old: { status: "EXPIRED" } }, []);
    const db = createDb(h.db);
    await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-10T05:00:00.000Z");
    expect((await orderState("inv_old"))?.status).toBe("pending");
    await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-11T03:59:00.000Z");
    expect((await orderState("inv_old"))?.status).toBe("pending");
    await h.db.prepare("UPDATE orders SET expires_at = ? WHERE provider_ref = 'inv_old'").bind("2027-01-10T03:59:00.000Z").run();
    await reconcilePendingOrders(db, { nyecan, paddle: null }, "2027-01-11T04:00:00.000Z");
    expect((await orderState("inv_old"))?.status).toBe("expired");
  });

  test("without Nyecan keys nothing is checked", async () => {
    expect(await reconcilePendingOrders(createDb(h.db), { nyecan: null, paddle: null }, "2027-01-10T03:15:00.000Z")).toEqual({ checked: 0, fulfilled: 0, expired: 0 });
  });
});
