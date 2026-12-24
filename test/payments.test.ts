import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { formatRupiah, paymentOutcome } from "../src/domain/payment-outcome";
import { signWebhook, verifyWebhook } from "../src/modules/payments/nyecan";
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

const NOW = "2027-01-10T03:00:00.000Z";
const NOW_SECONDS = String(Date.parse(NOW) / 1000);
const PLAN = { free: 1, card: 2, basic: 3, premium: 4 } as const;
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");

describe("F-20 payment rules", () => {
  const order = { providerRef: "inv_1", totalIdr: 49_123, status: "pending" };
  const paid = { id: "inv_1", externalId: "SRI-1", status: "PAID", totalAmount: 49_123 };

  test("only invoice.paid for our invoice at the billed amount fulfils the order", () => {
    expect(paymentOutcome("invoice.paid", paid, order)).toBe("fulfilled");
    expect(paymentOutcome("invoice.paid", paid, { ...order, status: "expired" })).toBe("fulfilled");
    expect(paymentOutcome("ping", paid, order)).toBe("ignored");
    expect(paymentOutcome("invoice.paid", { ...paid, status: "PENDING" }, order)).toBe("ignored");
    expect(paymentOutcome("invoice.paid", paid, { ...order, status: "paid" })).toBe("ignored");
    expect(paymentOutcome("invoice.paid", { ...paid, totalAmount: 49_000 }, order)).toBe("mismatch");
    expect(paymentOutcome("invoice.paid", { ...paid, id: "inv_other" }, order)).toBe("mismatch");
    expect(paymentOutcome("invoice.paid", paid, undefined)).toBe("mismatch");
  });

  test("prices are shown in rupiah", () => {
    expect(formatRupiah(49_000).replace(/\s/g, "")).toBe("Rp49.000");
  });

  test("a webhook signature covers the exact body and a fresh timestamp", async () => {
    const secret = crypto.randomUUID();
    const signature = await signWebhook(secret, NOW_SECONDS, "{}");
    expect(await verifyWebhook(secret, { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(true);
    expect(await verifyWebhook(secret, { timestamp: NOW_SECONDS, signature }, "{ }", NOW)).toBe(false);
    expect(await verifyWebhook(crypto.randomUUID(), { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(false);
    const stale = String(Number(NOW_SECONDS) - 301);
    expect(await verifyWebhook(secret, { timestamp: stale, signature: await signWebhook(secret, stale, "{}") }, "{}", NOW)).toBe(false);
    expect(await verifyWebhook(undefined, { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(false);
  });
});

function invoiceFor(externalId: string, amount: number) {
  return { id: `inv_${externalId}`, external_id: externalId, status: "PENDING", base_amount: amount, unique_code: 123, total_amount: amount + 123, qris_string: "000201", checkout_url: `https://pay.example.test/c/${externalId}`, expires_at: "2027-01-10T04:00:00.000Z" };
}

function mockInvoices() {
  h.respondToPayments(({ init }) => {
    const body = JSON.parse(String(init?.body)) as { external_id: string; amount: number };
    return Response.json(invoiceFor(body.external_id, body.amount), { status: 201 });
  });
}

async function weddingPage(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  return { cookie, editor };
}

async function checkout(cookie: string, editor: string, planId: number) {
  return h.request(`${editor}/checkout`, { cookie, json: { planId } });
}

async function deliver(event: object, eventId: string, timestamp = NOW_SECONDS) {
  const raw = JSON.stringify(event);
  const signature = await signWebhook(h.env.NYECAN_WEBHOOK_SECRET ?? "", timestamp, raw);
  return h.request("/api/payments/webhook/nyecan", {
    raw,
    origin: null,
    headers: { "Content-Type": "application/json", "X-Timestamp": timestamp, "X-Signature": signature, "X-Event-Id": eventId },
  });
}

async function latestOrder(slug: string) {
  return h.db
    .prepare("SELECT o.public_id AS publicId, o.total_idr AS total, o.status, o.plan_id AS planId FROM orders o JOIN pages p ON p.id = o.page_id WHERE p.slug = ? ORDER BY o.id DESC")
    .bind(slug)
    .first<{ publicId: string; total: number; status: string; planId: number }>();
}

const planOf = async (slug: string) => (await h.db.prepare("SELECT plan_id AS planId FROM pages WHERE slug = ?").bind(slug).first<{ planId: number }>())?.planId;

describe("F-20 checkout", () => {
  test("the Paket tab lists paid plans for the page's kind", async () => {
    const { cookie, editor } = await weddingPage("paket-nikah");
    const { plans, paymentsEnabled } = await (await h.request(`${editor}/plan`, { cookie })).json<{ plans: { name: string }[]; paymentsEnabled: boolean }>();
    expect(plans.map((plan) => plan.name)).toEqual(["Undangan Basic", "Undangan Premium"]);
    expect(paymentsEnabled).toBe(true);
  });

  test("checkout bills the plan price, stores the order and sends the owner to Nyecan", async () => {
    mockInvoices();
    const { cookie, editor } = await weddingPage("bayar-basic");
    const res = await checkout(cookie, editor, PLAN.basic);
    expect(res.status).toBe(201);
    const order = await latestOrder("bayar-basic");
    expect(await res.json()).toEqual({ checkoutUrl: `https://pay.example.test/c/${order?.publicId}` });
    expect(order).toMatchObject({ total: 49_123, status: "pending", planId: PLAN.basic });
    const sent = JSON.parse(String(h.paymentCalls.at(-1)?.init?.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({ amount: 49_000, external_id: order?.publicId, description: "Sorai Undangan Basic" });
    expect(JSON.stringify(sent)).not.toContain("bayar-basic@example.com");
    expect(String(sent.return_url)).toEndWith(`${editor.replace("/api/v1/", "/app/")}/plan`);
  });

  test("a plan for another kind, the free plan or the current plan is refused", async () => {
    mockInvoices();
    const { cookie, editor } = await weddingPage("paket-salah");
    expect(await outcome(checkout(cookie, editor, PLAN.card))).toBe("plan_invalid");
    expect(await outcome(checkout(cookie, editor, PLAN.free))).toBe("plan_invalid");
    await h.db.prepare("UPDATE pages SET plan_id = ? WHERE slug = ?").bind(PLAN.basic, "paket-salah").run();
    expect(await outcome(checkout(cookie, editor, PLAN.basic))).toBe("plan_invalid");
  });

  test("another user cannot buy a plan for someone else's page", async () => {
    mockInvoices();
    const { editor } = await weddingPage("bukan-milikmu");
    const stranger = await h.signUp("orang-lain-bayar@example.com");
    expect((await checkout(stranger, editor, PLAN.basic)).status).toBe(404);
  });

  test("a full QRIS pool and a gateway error are reported without creating an order", async () => {
    const { cookie, editor } = await weddingPage("qris-penuh");
    h.respondToPayments(() => Response.json({ error: { code: "POOL_EXHAUSTED" } }, { status: 422 }));
    expect(await outcome(checkout(cookie, editor, PLAN.basic))).toBe("payment_pool_full");
    h.respondToPayments(() => new Response("down", { status: 502 }));
    expect(await outcome(checkout(cookie, editor, PLAN.basic))).toBe("payment_failed");
    expect(await latestOrder("qris-penuh")).toBeNull();
  });
});

describe("F-20 / F-21 webhook", () => {
  async function pendingOrder(slug: string) {
    mockInvoices();
    const { cookie, editor } = await weddingPage(slug);
    await checkout(cookie, editor, PLAN.premium);
    const order = await latestOrder(slug);
    if (!order) throw new Error("no order");
    const paid = { event: "invoice.paid", data: { ...invoiceFor(order.publicId, 129_000), status: "PAID" } };
    return { cookie, editor, order, paid };
  }

  test("a signed invoice.paid marks the order paid, upgrades the plan and removes the watermark", async () => {
    const { cookie, editor, paid } = await pendingOrder("lunas-premium");
    const before = await (await h.request(previewOf(editor), { cookie })).text();
    expect(before).toContain("Dibuat dengan Sorai");
    const res = await deliver(paid, "evt-lunas-1");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ result: "fulfilled" });
    expect((await latestOrder("lunas-premium"))?.status).toBe("paid");
    expect(await planOf("lunas-premium")).toBe(PLAN.premium);
    const after = await (await h.request(previewOf(editor), { cookie })).text();
    expect(after).not.toContain("Dibuat dengan Sorai");
    expect(await (await h.request(`${editor}/plan`, { cookie })).json()).toMatchObject({ current: { id: PLAN.premium }, orders: [{ status: "paid" }] });
  });

  test("a redelivered event is acknowledged once and not applied twice", async () => {
    const { paid } = await pendingOrder("dobel-kirim");
    expect(await (await deliver(paid, "evt-dobel")).json()).toEqual({ result: "fulfilled" });
    expect(await (await deliver(paid, "evt-dobel")).json()).toEqual({ result: "duplicate" });
    const events = await h.db.prepare("SELECT COUNT(*) AS n FROM payment_events WHERE provider_event_id = 'evt-dobel'").first<{ n: number }>();
    expect(events?.n).toBe(1);
  });

  test("a wrong amount or foreign invoice id never upgrades the page", async () => {
    const { paid } = await pendingOrder("nominal-salah");
    const short = { ...paid, data: { ...paid.data, total_amount: 1_000 } };
    expect(await (await deliver(short, "evt-kurang")).json()).toEqual({ result: "mismatch" });
    const foreign = { ...paid, data: { ...paid.data, id: "inv_lain" } };
    expect(await (await deliver(foreign, "evt-asing")).json()).toEqual({ result: "mismatch" });
    expect((await latestOrder("nominal-salah"))?.status).toBe("pending");
    expect(await planOf("nominal-salah")).toBe(PLAN.free);
  });

  test("a bad signature or a replayed old timestamp is rejected with 401", async () => {
    const { paid } = await pendingOrder("tanda-tangan");
    const raw = JSON.stringify(paid);
    const forged = await h.request("/api/payments/webhook/nyecan", {
      raw,
      origin: null,
      headers: { "Content-Type": "application/json", "X-Timestamp": NOW_SECONDS, "X-Signature": "0".repeat(64), "X-Event-Id": "evt-palsu" },
    });
    expect(forged.status).toBe(401);
    expect((await deliver(paid, "evt-lama", String(Number(NOW_SECONDS) - 3600))).status).toBe(401);
    expect(await planOf("tanda-tangan")).toBe(PLAN.free);
  });

  test("other events such as ping are logged and ignored", async () => {
    const res = await deliver({ event: "ping", data: {} }, "evt-ping");
    expect(await res.json()).toEqual({ result: "ignored" });
  });
});
