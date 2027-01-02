import { type Context, Hono } from "hono";
import { z } from "zod";
import { brand } from "../../config/brand";
import { type Bill, type BillLine, EXTRAS, extrasOf, MINIMUM_BILL, receiptNumber, sameLines } from "../../domain/billing";
import { commissionOn, readCode } from "../../domain/discounts";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { discountFor, findDiscountByCode, partnerOf, setPageDiscount } from "../discounts/discounts.repository";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { blockersOf } from "../pages/publish";
import { loadBill, setExtras } from "./billing.repository";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT, PAYMENT_WEBHOOK_PREFIX } from "./nyecan";
import { createOrder, findReceipt, listPageOrders, type NewOrder, type OrderRow } from "./payments.repository";
import { resolveSiteLocale } from "../marketing/site-locale";
import { CURRENCIES, type Currency, currenciesFor, dollarRegion, waysToPay } from "../../domain/regions";
import { visitorCountry, visitorRegion } from "./visitor-region";

const PAYMENT_WINDOW_MINUTES = 60;
/** An open invoice is offered again only while there is time left to pay it. */
const REUSE_MARGIN_MS = 5 * 60_000;
/** The total on the owner's screen: they never pay another amount than the one they saw. */
const checkoutSchema = z.strictObject({ totalAmount: z.number().int().positive(), currency: z.enum(CURRENCIES) });
const extrasSchema = z.strictObject({ extras: z.array(z.enum(EXTRAS)).max(EXTRAS.length) });

const newOrderId = () => `WRL-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;

export const paymentsRoutes = new Hono<PageEnv>();

export function orderView({ publicId, items, amount, totalAmount, currency, status, checkoutUrl, qris, expiresAt, invoiceNumber, paidAt, createdAt }: OrderRow, now: string) {
  const secondsLeft = Math.max(0, Math.floor((Date.parse(expiresAt) - Date.parse(now)) / 1000));
  const isOpen = status === "pending" && secondsLeft > 0;
  return {
    publicId,
    items,
    amount,
    totalAmount,
    currency,
    status: status === "pending" && !isOpen ? ("expired" as const) : status,
    checkoutUrl,
    /** Only while it can be paid: nobody should scan an old code. */
    qris: isOpen ? qris : null,
    secondsLeft: isOpen ? secondsLeft : 0,
    receipt: invoiceNumber !== null && paidAt ? receiptNumber(publicId) : null,
    date: paidAt ?? createdAt,
  };
}

paymentsRoutes.get("/bill", async (c) => {
  const db = c.get("db");
  const page = c.get("page");
  const now = c.get("now")();
  const [bill, orders] = await Promise.all([loadBill(db, page, visitorRegion(c), await discountFor(db, page, now)), c.get("role") === "owner" ? listPageOrders(db, page.id) : []]);
  const hasPolar = c.get("polar") !== null;
  const country = visitorCountry(c);
  return c.json({
    ...bill,
    orders: orders.map((order) => orderView(order, now)),
    paymentsEnabled: bill.currency === "IDR" ? c.get("payments") !== null : hasPolar,
    currencies: hasPolar ? currenciesFor(country) : [bill.currency],
    waysToPay: waysToPay(bill.currency, country, bill.totalAmount),
  });
});

paymentsRoutes.put("/extras", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, extrasSchema);
  if (!body || body.extras.some((extra) => !extrasOf(page.kind).includes(extra))) return apiError(c, "invalid_input");
  await setExtras(c.get("db"), page.id, EXTRAS.filter((extra) => body.extras.includes(extra)), c.get("now")());
  return apiOk(c);
});

const codeSchema = z.strictObject({ code: z.string().max(40) });

/** T-098: the owner's discount code; empty takes it off again. Tries are counted, so codes cannot be guessed. */
paymentsRoutes.put("/discount", async (c) => {
  const body = await parseJson(c, codeSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const page = c.get("page");
  const now = c.get("now")();
  const code = readCode(body.code);
  if (code === "") {
    await setPageDiscount(db, page.id, null, now);
    return apiOk(c);
  }
  const keys: ThrottleKey[] = [{ scope: "discount_user", keyHash: await saltedHash(c.get("user").id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return apiError(c, "discount_locked");
  const found = await findDiscountByCode(db, code, now);
  if (!found) {
    await recordAttempts(db, keys, now);
    return apiError(c, "discount_invalid");
  }
  await setPageDiscount(db, page.id, found.id, now);
  return apiOk(c);
});

type FoundReceipt = Awaited<ReturnType<typeof findReceipt>>;

/** What the receipt screen prints; null when the order is not a paid one of this owner. */
export function receiptView(found: FoundReceipt) {
  if (!found || found.order.invoiceNumber === null || !found.order.paidAt) return null;
  const { order, planName, ...rest } = found;
  return {
    ...rest,
    seller: { ...brand.company, email: brand.supportEmail },
    number: receiptNumber(order.publicId),
    orderId: order.publicId,
    paidAt: found.order.paidAt,
    items: order.items,
    planName: order.items.length === 0 ? planName : null,
    amount: order.amount,
    totalAmount: order.totalAmount,
    currency: order.currency,
    provider: order.provider,
  };
}

/** The numbered receipt of a paid order. */
paymentsRoutes.get("/receipts/:publicId", async (c) => {
  const receipt = receiptView(await findReceipt(c.get("db"), { pageId: c.get("page").id }, c.req.param("publicId")));
  return receipt ? c.json(receipt) : c.notFound();
});

type Checkout = Pick<NewOrder, "provider" | "providerRef" | "checkoutUrl" | "qris" | "expiresAt" | "totalAmount">;
type Started = { ok: true; checkout: Checkout } | { ok: false; error: "payments_unavailable" | "payment_pool_full" | "payment_failed" };
const failed = (error: Extract<Started, { ok: false }>["error"]): Started => ({ ok: false, error });

/** Rupiah goes through a Nyecan QRIS invoice. Only the kind of page leaves Wrenletters: no page title, names or email go to a gateway. */
async function startQris(c: Context<PageEnv>, orderId: string, { totalAmount }: Bill): Promise<Started> {
  const page = c.get("page");
  const nyecan = c.get("payments");
  if (!nyecan) return failed("payments_unavailable");
  if (totalAmount < NYECAN_MIN_AMOUNT || totalAmount > NYECAN_MAX_AMOUNT) return failed("payment_failed");
  const created = await nyecan.createInvoice({
    externalId: orderId,
    amount: totalAmount,
    expiresInMinutes: PAYMENT_WINDOW_MINUTES,
    returnUrl: new URL(`/app/pages/${page.id}/checkout`, c.env.BASE_URL).toString(),
    callbackUrl: new URL(`${PAYMENT_WEBHOOK_PREFIX}/nyecan`, c.env.BASE_URL).toString(),
    description: page.kind === "card" ? `${brand.name} Kartu ucapan` : `${brand.name} Undangan`,
  });
  if (!created.ok) return failed(created.error === "pool_full" ? "payment_pool_full" : "payment_failed");
  const { id, checkout_url, qris_string, expires_at, total_amount } = created.invoice;
  return { ok: true, checkout: { provider: "nyecan", providerRef: id, checkoutUrl: checkout_url, qris: qris_string || null, expiresAt: expires_at, totalAmount: total_amount } };
}

/** All other money goes through Polar, which sells to the buyer and settles the tax where they live. It gets one amount and our order number; the receipt with every line is ours. */
async function startCard(c: Context<PageEnv>, orderId: string, { totalAmount }: Bill, currency: Exclude<Currency, "IDR">, dollars: number): Promise<Started> {
  const polar = c.get("polar");
  if (!polar) return failed("payments_unavailable");
  const backUrl = new URL(`/app/pages/${c.get("page").id}/checkout`, c.env.BASE_URL).toString();
  const answer = await polar.createCheckout({ orderId, total: totalAmount, currency, dollars, locale: resolveSiteLocale(c), successUrl: backUrl, returnUrl: backUrl });
  if (!answer.ok) return failed("payment_failed");
  // The buyer pays what our screen says, or nothing.
  const { id, url, expires_at, amount, currency: asked } = answer.checkout;
  if (amount !== totalAmount || asked.toUpperCase() !== currency) {
    console.error("Polar asks another amount than the bill", id, amount, asked);
    return failed("payment_failed");
  }
  return { ok: true, checkout: { provider: "polar", providerRef: id, checkoutUrl: url, expiresAt: new Date(expires_at).toISOString(), totalAmount } };
}

/** F-20: bills what the page uses in the buyer's currency, and returns the address where it is paid. */
paymentsRoutes.post("/checkout", async (c) => {
  const page = c.get("page");
  const region = visitorRegion(c);
  const body = await parseJson(c, checkoutSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  // A draft goes out as soon as it is paid, so it has to be complete first.
  const [blocker] = page.status === "draft" ? await blockersOf(db, page) : [];
  if (blocker) return apiError(c, blocker);
  const now = c.get("now")();
  const discount = await discountFor(db, page, now);
  const bill = await loadBill(db, page, region, discount);
  if (bill.totalAmount !== body.totalAmount || bill.currency !== body.currency) return apiError(c, "bill_changed");
  if (bill.totalAmount === 0) return apiError(c, "payment_failed");

  const provider = bill.currency === "IDR" ? "nyecan" : "polar";
  const isOpen = (order: OrderRow) => order.status === "pending" && order.provider === provider && order.currency === bill.currency && Date.parse(order.expiresAt) - REUSE_MARGIN_MS > Date.parse(now) && sameLines(order.items, bill.lines);
  const open = (await listPageOrders(db, page.id)).find(isOpen);
  if (open) return c.json({ checkoutUrl: open.checkoutUrl, hasQris: open.qris !== null }, 201);

  const publicId = newOrderId();
  const { currency } = bill;
  // Never below the minimum: an earlier payment in dollars may have covered the dollar bill, and Polar refuses a price of nothing.
  const dollars = async () => Math.max(MINIMUM_BILL.USD, (currency === "USD" ? bill : await loadBill(db, page, dollarRegion(region), discount)).totalAmount);
  const started = await (currency === "IDR" ? startQris(c, publicId, bill) : startCard(c, publicId, bill, currency, await dollars()));
  if (!started.ok) return apiError(c, started.error);
  const partner = await partnerOf(db, page, now);
  await createOrder(db, { ...(partner ? { partnerDiscountId: partner.id, commission: commissionOn(bill.totalAmount, partner.commissionPercent) } : {}), discountId: bill.lines.some(({ code }) => code === "discount") ? (discount?.id ?? null) : null, publicId, userId: c.get("user").id, pageId: page.id, planId: page.planId, items: bill.lines, amount: bill.totalAmount, currency: bill.currency, ...started.checkout, createdAt: now });
  return c.json({ checkoutUrl: started.checkout.checkoutUrl, hasQris: Boolean(started.checkout.qris) }, 201);
});
