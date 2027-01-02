import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { billFor, type Prices } from "../src/domain/billing";
import { regionFor } from "../src/domain/regions";
import { signPolarWebhook } from "../src/modules/payments/polar";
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
const NOW_SECONDS = String(Date.parse(NOW) / 1000);
const PRODUCT = crypto.randomUUID();
const SECRET = `whsec_${btoa(crypto.randomUUID())}`;
const KEYS = { POLAR_ACCESS_TOKEN: crypto.randomUUID(), POLAR_WEBHOOK_SECRET: SECRET, POLAR_PRODUCT_ID: PRODUCT, POLAR_SANDBOX: "on" };
const from = (country: string) => ({ "cf-ipcountry": country });

const switchOn = () => Object.assign(h.env, KEYS);
function switchOff() {
  for (const key of Object.keys(KEYS) as (keyof typeof KEYS)[]) delete h.env[key];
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
    const dollars: Prices = { invitation: 500, card: 300, photo: 20, music: 100, theme: 100, theme3d: 150, recipients: 200, checkin: 300, album: 300, video: 100, domain: 300, bundle: 900, unbranded: 300, currency: "USD" };
    expect(billFor({ photo: 3 }, {}, dollars)).toEqual({ lines: [{ code: "photo", quantity: 3, unitAmount: 20 }, { code: "minimum", quantity: 1, unitAmount: 140 }], totalAmount: 200, currency: "USD" });
    expect(billFor({ invitation: 1 }, {}, dollars).totalAmount).toBe(500);
    expect(billFor({}, {}, dollars)).toEqual({ lines: [], totalAmount: 0, currency: "USD" });
    expect(billFor({ photo: 1 }, {}, { ...dollars, photo: 1_000, currency: "IDR" }).totalAmount).toBe(1_000);
  });
});

const pricing = async (headers: Record<string, string>, query = "") => (await h.request(`/pricing${query}`, { headers: { "accept-language": "en", ...headers } })).text();

test("T-065 until Polar is set up dollar prices say they cannot be paid yet, and bills stay in rupiah", async () => {
  switchOff();
  const html = await pricing(from("US"));
  expect(html).toContain(">$12<");
  expect(html).not.toContain("?currency=");
  expect(html).toContain("<p>Card payments in US dollars, handled by Polar, are opening soon.</p>");
  expect(html).toContain("For now, with QRIS");
  const indonesia = await pricing(from("ID"));
  expect(indonesia).toContain("25,000");
  expect(indonesia).not.toContain("<p>Card payments in US dollars");
  const cookie = await h.signUp("belum-dolar@example.com");
  const editor = await h.createPage(cookie, "wedding", "belum-dolar", { isPaid: false });
  expect(await (await h.request(`${editor}/bill`, { cookie, headers: from("US") })).json()).toMatchObject({ currency: "IDR", canChooseCurrency: false });
  expect(await (await h.request("/llms.txt")).text()).toContain("are opening soon");
});

describe("T-061 with dollar payments", () => {
  beforeEach(switchOn);
  afterEach(switchOff);

  test("the pricing page follows the country and remembers the visitor's own choice", async () => {
    const [us, india, indonesia] = [await pricing(from("US")), await pricing(from("IN")), await pricing(from("ID"))];
    expect(us).toContain(">$12<");
    expect(us).toContain('"priceCurrency":"USD"');
    expect(us).toContain('"price":12');
    expect(us).toContain("by card or another method");
    expect(india).toContain(">$5<");
    expect(indonesia).toContain("25,000");
    const chosen = await h.request("/pricing?currency=IDR", { headers: { ...from("US"), "accept-language": "en" } });
    expect(await chosen.text()).toContain("25,000");
    const cookie = chosen.headers.getSetCookie().find((value) => value.startsWith("site_currency="))?.split(";")[0] ?? "";
    expect(await pricing({ ...from("US"), Cookie: cookie })).toContain("25,000");
    expect(await pricing({ ...from("US"), Cookie: "site_currency=EUR" })).toContain(">$12<");
    expect(await (await h.request("/catalog/wedding", { headers: { ...from("US"), "accept-language": "en" } })).text()).toContain("From $12");
    expect(await (await h.request("/llms.txt")).text()).toContain("US dollars");
  });

  /** Answers like Polar: the price we asked for, plus `extra`. */
  function mockPolar(id: string, extra = 0) {
    h.respondToPayments(({ init }) => {
      const body = JSON.parse(String(init?.body)) as { metadata: object; prices: Record<string, { price_amount: number }[]> };
      const amount = (body.prices[PRODUCT]?.[0]?.price_amount ?? 0) + extra;
      return Response.json({ id, status: "open", url: `https://sandbox.polar.sh/checkout/${id}`, expires_at: "2027-01-10T04:00:00Z", amount, total_amount: amount, currency: "usd", metadata: body.metadata });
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

  async function pay(checkoutId: string, orderId: string, total: number) {
    const raw = JSON.stringify({ type: "order.paid", timestamp: NOW, data: { checkout_id: checkoutId, status: "paid", total_amount: total, currency: "usd", metadata: { order_id: orderId } } });
    const headers = { "Content-Type": "application/json", "webhook-id": checkoutId, "webhook-timestamp": NOW_SECONDS, "webhook-signature": `v1,${await signPolarWebhook(SECRET, checkoutId, NOW_SECONDS, raw)}` };
    return (await h.request("/api/payments/webhook/polar", { raw, origin: null, headers })).json();
  }
  const orderOf = (id: string) => h.db.prepare("SELECT public_id AS publicId FROM orders WHERE provider_ref = ?").bind(id).first<{ publicId: string }>();

  test("the bill follows the country until it is paid, and is empty everywhere after that", async () => {
    mockPolar("chk_us");
    const buyer = await readyWedding("dolar-nikah");
    const bill = await billOf(buyer, "US");
    expect(bill).toMatchObject({ currency: "USD", paymentsEnabled: true, canChooseCurrency: true });
    expect(await billOf(buyer, "ID")).toMatchObject({ currency: "IDR" });
    const total = bill.totalAmount;
    const pays = () => checkout(buyer, "US", { totalAmount: total, currency: "USD" });
    expect((await pays()).status).toBe(201);
    // Asked again, the open checkout is offered instead of a second one.
    const calls = h.paymentCalls.length;
    expect(await (await pays()).json()).toEqual({ checkoutUrl: "https://sandbox.polar.sh/checkout/chk_us", hasQris: false });
    expect(h.paymentCalls.length).toBe(calls);
    const orderId = (await orderOf("chk_us"))?.publicId ?? "";
    expect(await pay("chk_us", orderId, total)).toEqual({ result: "fulfilled" });
    expect((await h.request("/u/dolar-nikah")).status).toBe(200);
    expect(await (await h.request(`${buyer.editor}/receipts/${orderId}`, { cookie: buyer.cookie })).json()).toMatchObject({ currency: "USD", totalAmount: total });
    // Paid is paid, wherever the owner opens the bill next.
    for (const country of ["ID", "US"]) expect((await billOf(buyer, country)).totalAmount).toBe(0);
  });

  test("a rupiah total cannot be paid as dollars, and a different total from Polar makes no order", async () => {
    const buyer = await readyWedding("dolar-salah");
    const { totalAmount } = await billOf(buyer, "US");
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "IDR" }))).toBe("bill_changed");
    expect(await outcome(checkout(buyer, "IN", { totalAmount, currency: "USD" }))).toBe("bill_changed");
    mockPolar("chk_dear", 100);
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "USD" }))).toBe("payment_failed");
    h.respondToPayments(() => new Response("down", { status: 503 }));
    expect(await outcome(checkout(buyer, "US", { totalAmount, currency: "USD" }))).toBe("payment_failed");
    expect(await orderOf("chk_dear")).toBeNull();
  });
});
