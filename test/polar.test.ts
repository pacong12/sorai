import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { LOCALE_CODES } from "../src/i18n/locales";
import { siteMessages } from "../src/i18n/site-messages";
import { signPolarWebhook, verifyPolarWebhook } from "../src/modules/payments/polar";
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
const SECRET = `whsec_${btoa(crypto.randomUUID())}`;
const PRODUCT = crypto.randomUUID();
const KEYS = { POLAR_ACCESS_TOKEN: crypto.randomUUID(), POLAR_WEBHOOK_SECRET: SECRET, POLAR_PRODUCT_ID: PRODUCT, POLAR_SANDBOX: "on" };
const US = { "cf-ipcountry": "US", "accept-language": "en" };

beforeEach(() => {
  Object.assign(h.env, KEYS);
});
afterEach(() => {
  for (const key of Object.keys(KEYS) as (keyof typeof KEYS)[]) delete h.env[key];
});

type Asked = { metadata: { order_id: string }; prices: Record<string, { price_amount: number; tax_behavior: string }[]>; success_url: string; allow_discount_codes: boolean };
const askedOf = (init: RequestInit | undefined) => JSON.parse(String(init?.body)) as Asked;

/** Answers like Polar: an open checkout for the price we asked, plus `extra`. */
function mockPolar(id: string, { extra = 0, status = "open" } = {}) {
  let last: Asked | undefined;
  h.respondToPayments(({ init }) => {
    if (init?.body) last = askedOf(init);
    const amount = (last?.prices[PRODUCT]?.[0]?.price_amount ?? 0) + extra;
    return Response.json({ id, status, url: `https://sandbox.polar.sh/checkout/${id}`, expires_at: "2027-01-10T04:00:00Z", amount, total_amount: amount, currency: "usd", metadata: last?.metadata ?? {} });
  });
}

async function readyWedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug, { isPaid: false });
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
  const bill = await (await h.request(`${editor}/bill`, { cookie, headers: US })).json<{ totalAmount: number; currency: string; paymentsEnabled: boolean }>();
  const checkout = () => h.request(`${editor}/checkout`, { cookie, headers: US, json: { totalAmount: bill.totalAmount, currency: "USD" } });
  return { cookie, editor, bill, checkout };
}

const orderOf = (id: string) => h.db.prepare("SELECT public_id AS publicId, status, currency, provider, total_amount AS total FROM orders WHERE provider_ref = ?").bind(id).first<{ publicId: string; status: string; currency: string; provider: string; total: number }>();

async function deliver(id: string, type: string, data: object, secret = SECRET) {
  const raw = JSON.stringify({ type, timestamp: NOW, data });
  const headers = { "Content-Type": "application/json", "webhook-id": id, "webhook-timestamp": NOW_SECONDS, "webhook-signature": `v1,${await signPolarWebhook(secret, id, NOW_SECONDS, raw)}` };
  return h.request("/api/payments/webhook/polar", { raw, origin: null, headers });
}
const paidOrder = (checkoutId: string, orderId: string, total: number, currency = "usd") => ({ checkout_id: checkoutId, status: "paid", total_amount: total, currency, metadata: { order_id: orderId }, customer: { email: "buyer@example.com" } });

describe("T-067 Polar's signature", () => {
  test("follows the Standard Webhooks example and covers the id, the time and the body", async () => {
    const body = '{"test": 2432232314}';
    // The published test vector of the specification.
    const known = `whsec_${"MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"}`;
    expect(await signPolarWebhook(known, "msg_p5jXN8AQM9LWM0D4loKWxJek", "1614265330", body)).toBe("g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=");
    const signature = `v1,${await signPolarWebhook(SECRET, "msg", NOW_SECONDS, body)}`;
    const check = (changes: object, raw = body, secret: string | undefined = SECRET) => verifyPolarWebhook(secret, { id: "msg", timestamp: NOW_SECONDS, signature, ...changes }, raw, NOW);
    expect(await check({})).toBe(true);
    expect(await check({ signature: `v1,other ${signature}` })).toBe(true);
    expect(await check({ id: "other" })).toBe(false);
    expect(await check({ signature: undefined })).toBe(false);
    expect(await check({ timestamp: String(Number(NOW_SECONDS) - 301) })).toBe(false);
    expect(await check({}, `${body} `)).toBe(false);
    expect(await verifyPolarWebhook(undefined, { id: "msg", timestamp: NOW_SECONDS, signature }, body, NOW)).toBe(false);
    expect(await verifyPolarWebhook("not base64!", { id: "msg", timestamp: NOW_SECONDS, signature }, body, NOW)).toBe(false);
  });
});

describe("T-067 paying through Polar", () => {
  test("a buyer abroad pays the exact bill, and the page goes out once", async () => {
    mockPolar("chk_us");
    const { cookie, editor, bill, checkout } = await readyWedding("polar-nikah");
    expect(bill).toMatchObject({ currency: "USD", paymentsEnabled: true });
    expect(await (await checkout()).json()).toEqual({ checkoutUrl: "https://sandbox.polar.sh/checkout/chk_us", hasQris: false });
    const call = h.paymentCalls.at(-1);
    expect(call?.url).toBe("https://sandbox-api.polar.sh/v1/checkouts/");
    const asked = askedOf(call?.init);
    expect(asked.prices[PRODUCT]).toEqual([{ amount_type: "fixed", price_amount: bill.totalAmount, price_currency: "usd", tax_behavior: "inclusive" }] as never);
    expect(asked.allow_discount_codes).toBe(false);
    expect(asked.success_url).toEndWith("/checkout");
    for (const secret of ["polar-nikah", "Budi"]) expect(String(call?.init?.body)).not.toContain(secret);

    const order = await orderOf("chk_us");
    const id = order?.publicId ?? "";
    expect(order).toMatchObject({ status: "pending", provider: "polar", currency: "USD", total: bill.totalAmount });
    const said = async (event: string, type: string, data: object) => (await deliver(event, type, data)).json();
    expect(await said("e1", "order.created", paidOrder("chk_us", id, bill.totalAmount))).toEqual({ result: "ignored" });
    expect(await said("e2", "order.paid", paidOrder("chk_us", id, bill.totalAmount - 1))).toEqual({ result: "mismatch" });
    expect(await said("e3", "order.paid", paidOrder("chk_us", id, bill.totalAmount, "eur"))).toEqual({ result: "mismatch" });
    expect(await said("e4", "order.paid", paidOrder("chk_other", id, bill.totalAmount))).toEqual({ result: "mismatch" });
    expect(await said("e5", "order.paid", paidOrder("chk_us", id, bill.totalAmount))).toEqual({ result: "fulfilled" });
    expect(await said("e5", "order.paid", paidOrder("chk_us", id, bill.totalAmount))).toEqual({ result: "duplicate" });
    expect((await orderOf("chk_us"))?.status).toBe("paid");
    expect(await (await h.request(`${editor}/receipts/${id}`, { cookie })).json()).toMatchObject({ provider: "polar", currency: "USD" });
    // The buyer's details in Polar's message are not kept.
    const kept = await h.db.prepare("SELECT group_concat(payload_json) AS all_payloads FROM payment_events").first<{ all_payloads: string }>();
    expect(kept?.all_payloads).not.toContain("buyer@example.com");
  });

  test("a price that differs from the bill is not offered", async () => {
    mockPolar("chk_extra", { extra: 100 });
    const { checkout } = await readyWedding("polar-selisih");
    expect(await outcome(checkout())).toBe("payment_failed");
    expect(await orderOf("chk_extra")).toBeNull();
  });

  test("a forged notice is refused", async () => {
    expect((await deliver("forged", "order.paid", {}, `whsec_${btoa(crypto.randomUUID())}`)).status).toBe(401);
    expect((await h.request("/api/payments/webhook/polar", { raw: "{}", origin: null })).status).toBe(401);
  });
});

describe("T-067 who sells", () => {
  test("the pricing page opens card payments only while Polar is set up", async () => {
    const read = async (path: string) => (await h.visit(path, { headers: US })).text();
    const open = await read("/pricing");
    expect(open).toContain("another method Polar offers");
    expect(open).not.toContain("opening soon");
    delete h.env.POLAR_PRODUCT_ID;
    expect(await read("/pricing")).toContain("Card payments through Polar are opening soon.");
  });

  test("the site and the legal pages name Polar, and nothing of Paddle is left in any language", async () => {
    for (const page of ["/terms", "/privacy", "/refund"]) {
      for (const language of ["en", "id"]) {
        const html = await (await h.visit(`${page}?lang=${language}`)).text();
        expect(html).toContain("Polar");
        expect(html).not.toContain("Paddle");
      }
    }
    for (const locale of LOCALE_CODES) {
      for (const canPayDollars of [true, false]) {
        const texts = JSON.stringify(siteMessages(locale, canPayDollars));
        expect(texts).toContain("Polar");
        expect(texts).not.toContain("Paddle");
      }
    }
    expect((await h.request("/pay?_ptxn=txn_1")).status).toBe(404);
    expect((await h.request("/api/payments/webhook/paddle", { raw: "{}", origin: null })).status).toBe(404);
  });
});
