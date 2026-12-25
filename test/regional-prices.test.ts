import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { billFor, type Prices } from "../src/domain/billing";
import { regionFor } from "../src/domain/regions";
import { signPaddleWebhook, verifyPaddleWebhook } from "../src/modules/payments/paddle";
import { paddleSender } from "../src/modules/payments/paddle-senders";
import { createHarness, outcome, PADDLE_IP, type Harness } from "./harness";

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
const KEYS = { PADDLE_API_KEY: crypto.randomUUID(), PADDLE_CLIENT_TOKEN: `test_${crypto.randomUUID()}`, PADDLE_WEBHOOK_SECRET: crypto.randomUUID() };
const from = (country: string) => ({ "cf-ipcountry": country });

const switchOn = () => Object.assign(h.env, KEYS);
function switchOff() {
  delete h.env.PADDLE_API_KEY;
  delete h.env.PADDLE_CLIENT_TOKEN;
  delete h.env.PADDLE_WEBHOOK_SECRET;
}

describe("T-061 region rules", () => {
  test("the country decides, and the visitor may correct the currency", () => {
    expect(["ID", "IN", "BR", "MY", "US", "DE", "JP", "XX", "T1"].map((country) => regionFor(country, undefined))).toEqual(["id", "mid", "mid", "mid", "high", "high", "high", "high", "high"]);
    expect(regionFor(undefined, undefined)).toBe("id");
    expect(regionFor("US", "IDR")).toBe("id");
    // No cheaper dollars by picking them from Indonesia.
    expect(regionFor("ID", "USD")).toBe("high");
    expect(regionFor("IN", "USD")).toBe("mid");
  });

  test("a small dollar bill is topped up, a rupiah one and an empty one are not", () => {
    const dollars: Prices = { invitation: 500, card: 300, photo: 20, music: 100, theme: 100, recipients: 200, checkin: 300, currency: "USD" };
    expect(billFor({ photo: 3 }, {}, dollars)).toEqual({ lines: [{ code: "photo", quantity: 3, unitAmount: 20 }, { code: "minimum", quantity: 1, unitAmount: 140 }], totalAmount: 200, currency: "USD" });
    expect(billFor({ invitation: 1 }, {}, dollars).totalAmount).toBe(500);
    expect(billFor({}, {}, dollars)).toEqual({ lines: [], totalAmount: 0, currency: "USD" });
    expect(billFor({ photo: 1 }, {}, { ...dollars, photo: 1_000, currency: "IDR" }).totalAmount).toBe(1_000);
  });

  test("a Paddle signature covers the exact body and a fresh timestamp", async () => {
    const secret = crypto.randomUUID();
    const good = await signPaddleWebhook(secret, NOW_SECONDS, "{}");
    const other = "0".repeat(64);
    expect(await verifyPaddleWebhook(secret, `ts=${NOW_SECONDS};h1=${good}`, "{}", NOW)).toBe(true);
    expect(await verifyPaddleWebhook(secret, `ts=${NOW_SECONDS};h1=${other};h1=${good}`, "{}", NOW)).toBe(true);
    expect(await verifyPaddleWebhook(secret, `ts=${NOW_SECONDS};h1=${good}`, "{ }", NOW)).toBe(false);
    expect(await verifyPaddleWebhook(secret, `ts=${NOW_SECONDS}`, "{}", NOW)).toBe(false);
    expect(await verifyPaddleWebhook(secret, undefined, "{}", NOW)).toBe(false);
    expect(await verifyPaddleWebhook(undefined, `ts=${NOW_SECONDS};h1=${good}`, "{}", NOW)).toBe(false);
    const stale = String(Number(NOW_SECONDS) - 301);
    expect(await verifyPaddleWebhook(secret, `ts=${stale};h1=${await signPaddleWebhook(secret, stale, "{}")}`, "{}", NOW)).toBe(false);
  });
});

test("T-066 Paddle's address list is remembered, refreshed for new addresses and kept when Paddle is away", async () => {
  let addresses: string[] | null = null;
  let asked = 0;
  const send = async () => {
    asked += 1;
    return addresses ? Response.json({ data: { ipv4_cidrs: addresses.map((address) => `${address}/32`) } }) : new Response("away", { status: 500 });
  };
  const check = (address: string | undefined, seconds: number) => paddleSender(address, "https://api.paddle.com", send, seconds * 1000);
  expect(await check(PADDLE_IP, 0)).toBe("unknown");
  addresses = [PADDLE_IP];
  expect(await check(PADDLE_IP, 0)).toBe("paddle");
  expect(await check(undefined, 1)).toBe("stranger");
  expect(await check("203.0.113.8", 1)).toBe("stranger");
  expect(asked).toBe(2);
  addresses = [PADDLE_IP, "203.0.113.8"];
  expect(await check("203.0.113.8", 62)).toBe("paddle");
  addresses = null;
  expect(await check(PADDLE_IP, 100_000)).toBe("paddle");
  expect(asked).toBe(4);
});

const pricing = async (headers: Record<string, string>, query = "") => (await h.request(`/pricing${query}`, { headers: { "accept-language": "en", ...headers } })).text();

test("T-065 until Paddle is set up dollar prices say they cannot be paid yet, and bills stay in rupiah", async () => {
  switchOff();
  const html = await pricing(from("US"));
  expect(html).toContain(">$12<");
  expect(html).toContain("?currency=IDR");
  expect(html).toContain("<p>Card payments in US dollars, handled by Paddle, are opening soon.</p>");
  expect(html).toContain("For now, with QRIS");
  const indonesia = await pricing(from("ID"));
  expect(indonesia).toContain("35,000");
  expect(indonesia).not.toContain("<p>Card payments in US dollars");
  const cookie = await h.signUp("belum-dolar@example.com");
  const editor = await h.createPage(cookie, "wedding", "belum-dolar", { isPaid: false });
  expect(await (await h.request(`${editor}/bill`, { cookie, headers: from("US") })).json()).toMatchObject({ currency: "IDR", canChooseCurrency: false });
  expect((await h.request("/pay?_ptxn=txn_1")).status).toBe(404);
  expect(await (await h.request("/llms.txt")).text()).toContain("are opening soon");
});

describe("T-061 with Paddle", () => {
  beforeEach(switchOn);
  afterEach(switchOff);

  test("the pricing page follows the country and remembers the visitor's own choice", async () => {
    const [us, india, indonesia] = [await pricing(from("US")), await pricing(from("IN")), await pricing(from("ID"))];
    expect(us).toContain(">$12<");
    expect(us).toContain('"priceCurrency":"USD"');
    expect(us).toContain('"price":12');
    expect(us).toContain("by card or another method");
    expect(india).toContain(">$5<");
    expect(indonesia).toContain("35,000");
    const chosen = await h.request("/pricing?currency=IDR", { headers: { ...from("US"), "accept-language": "en" } });
    expect(await chosen.text()).toContain("35,000");
    const cookie = chosen.headers.getSetCookie().find((value) => value.startsWith("site_currency="))?.split(";")[0] ?? "";
    expect(await pricing({ ...from("US"), Cookie: cookie })).toContain("35,000");
    expect(await pricing({ ...from("US"), Cookie: "site_currency=EUR" })).toContain(">$12<");
    expect(await (await h.request("/catalog/wedding", { headers: { ...from("US"), "accept-language": "en" } })).text()).toContain("From $12");
    expect(await (await h.request("/llms.txt")).text()).toContain("US dollars");
  });

  test("T-066 a webhook from another address is refused, even before its signature is read", async () => {
    const send = (ip?: string) => h.request("/api/payments/webhook/paddle", { raw: "{}", origin: null, ...(ip ? { ip } : {}) });
    expect((await send("198.51.100.4")).status).toBe(403);
    expect((await send()).status).toBe(403);
    expect((await send(PADDLE_IP)).status).toBe(401);
  });

  /** Answers like Paddle: the total is the sum of what we asked for, plus `extra`. */
  function mockPaddle(id: string, extra = 0) {
    h.respondToPayments(({ init }) => {
      const body = JSON.parse(String(init?.body)) as { custom_data: { order_id: string }; items: { quantity: number; price: { unit_price: { amount: string } } }[] };
      const total = body.items.reduce((sum, { quantity, price }) => sum + quantity * Number(price.unit_price.amount), extra);
      return Response.json({ data: { id, status: "ready", currency_code: "USD", custom_data: body.custom_data, details: { totals: { total: String(total) } } } }, { status: 201 });
    });
  }

  async function readyWedding(slug: string) {
    const cookie = await h.signUp(`${slug}@example.com`);
    const editor = await h.createPage(cookie, "wedding", slug, { isPaid: false });
    await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
    await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
    return { cookie, editor };
  }
  type Buyer = { cookie: string; editor: string };
  const billOf = async ({ cookie, editor }: Buyer, country: string) => (await h.request(`${editor}/bill`, { cookie, headers: from(country) })).json<{ totalAmount: number; currency: string; paymentsEnabled: boolean; canChooseCurrency: boolean }>();
  const checkout = ({ cookie, editor }: Buyer, country: string, json: object) => h.request(`${editor}/checkout`, { cookie, json, headers: from(country) });

  async function deliver(eventId: string, eventType: string, data: object) {
    const raw = JSON.stringify({ event_id: eventId, event_type: eventType, data });
    const signature = await signPaddleWebhook(KEYS.PADDLE_WEBHOOK_SECRET, NOW_SECONDS, raw);
    return h.request("/api/payments/webhook/paddle", { raw, origin: null, ip: PADDLE_IP, headers: { "Content-Type": "application/json", "Paddle-Signature": `ts=${NOW_SECONDS};h1=${signature}` } });
  }
  const orderOf = (id: string) => h.db.prepare("SELECT public_id AS publicId, status, currency, provider, amount, total_amount AS total FROM orders WHERE provider_ref = ?").bind(id).first<{ publicId: string; status: string; currency: string; provider: string; amount: number; total: number }>();
  const transaction = (id: string, orderId: string, total: number, status = "completed", currency = "USD") => ({ id, status, currency_code: currency, custom_data: { order_id: orderId }, details: { totals: { total: String(total) } } });

  test("a buyer abroad pays dollars through Paddle, and the page goes out when it is completed", async () => {
    mockPaddle("txn_us");
    const buyer = await readyWedding("dolar-nikah");
    const bill = await billOf(buyer, "US");
    expect(bill).toMatchObject({ currency: "USD", paymentsEnabled: true, canChooseCurrency: true });
    expect(await billOf(buyer, "ID")).toMatchObject({ currency: "IDR" });
    const res = await checkout(buyer, "US", { totalAmount: bill.totalAmount, currency: "USD" });
    expect(await res.json()).toEqual({ checkoutUrl: `${h.env.BASE_URL}/pay?_ptxn=txn_us` });
    const order = await orderOf("txn_us");
    expect(order).toMatchObject({ status: "pending", currency: "USD", provider: "paddle", amount: bill.totalAmount, total: bill.totalAmount });
    const call = h.paymentCalls.at(-1);
    expect(call?.url).toBe("https://sandbox-api.paddle.com/transactions");
    for (const secret of ["dolar-nikah", "Budi"]) expect(String(call?.init?.body)).not.toContain(secret);

    const page = await h.request("/pay?_ptxn=txn_us", { headers: { "accept-language": "en" } });
    const html = await page.text();
    expect(html).toContain(KEYS.PADDLE_CLIENT_TOKEN);
    expect(html).not.toContain(KEYS.PADDLE_API_KEY);
    expect(html).toContain("/checkout");
    expect(page.headers.get("Content-Security-Policy")).toContain("https://*.paddle.com");
    expect((await h.request("/pricing")).headers.get("Content-Security-Policy")).not.toContain("paddle.com");
    expect((await h.request("/pay?_ptxn=txn_other")).status).toBe(404);

    const total = bill.totalAmount;
    const orderId = order?.publicId ?? "";
    expect(await (await deliver("evt_paid", "transaction.paid", transaction("txn_us", orderId, total, "paid"))).json()).toEqual({ result: "ignored" });
    expect(await (await deliver("evt_short", "transaction.completed", transaction("txn_us", orderId, 1))).json()).toEqual({ result: "mismatch" });
    expect(await (await deliver("evt_idr", "transaction.completed", transaction("txn_us", orderId, total, "completed", "IDR"))).json()).toEqual({ result: "mismatch" });
    expect(await (await deliver("evt_done", "transaction.completed", transaction("txn_us", orderId, total))).json()).toEqual({ result: "fulfilled" });
    expect(await (await deliver("evt_done", "transaction.completed", transaction("txn_us", orderId, total))).json()).toEqual({ result: "duplicate" });
    expect(await (await deliver("evt_refund", "adjustment.created", { id: "adj_1" })).json()).toEqual({ result: "ignored" });
    expect((await h.request("/u/dolar-nikah")).status).toBe(200);
    const receipt = await (await h.request(`${buyer.editor}/receipts/${orderId}`, { cookie: buyer.cookie })).json();
    expect(receipt).toMatchObject({ currency: "USD", totalAmount: total });
    // Paid is paid, wherever the owner opens the bill next.
    for (const country of ["ID", "US"]) expect((await billOf(buyer, country)).totalAmount).toBe(0);
  });

  test("a rupiah total cannot be paid as dollars, and a different total from Paddle makes no order", async () => {
    const buyer = await readyWedding("dolar-salah");
    const { totalAmount } = await billOf(buyer, "US");
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "IDR" }))).toBe("bill_changed");
    expect(await outcome(checkout(buyer, "IN", { totalAmount, currency: "USD" }))).toBe("bill_changed");
    mockPaddle("txn_dear", 100);
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "USD" }))).toBe("payment_failed");
    h.respondToPayments(() => new Response("down", { status: 503 }));
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "USD" }))).toBe("payment_failed");
    expect(await orderOf("txn_dear")).toBeNull();
  });

  test("a forged Paddle notice is refused", async () => {
    const res = await h.request("/api/payments/webhook/paddle", { raw: "{}", origin: null, ip: PADDLE_IP, headers: { "Paddle-Signature": `ts=${NOW_SECONDS};h1=${"0".repeat(64)}` } });
    expect(res.status).toBe(401);
  });
});
