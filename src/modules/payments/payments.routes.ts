import { type Context, Hono } from "hono";
import { z } from "zod";
import { brand } from "../../config/brand";
import { type Bill, type BillLine, EXTRAS, receiptNumber } from "../../domain/billing";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { PAY_PATH } from "./pay.routes";
import { siteMessages } from "../../i18n/site-messages";
import type { PageEnv } from "../pages/page-access";
import { blockersOf } from "../pages/publish";
import { loadBill, setExtras } from "./billing.repository";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT } from "./nyecan";
import { paddlePayment } from "./paddle";
import { createOrder, findReceipt, listPageOrders, type NewOrder, type OrderRow } from "./payments.repository";
import { visitorRegion } from "./visitor-region";

const PAYMENT_WINDOW_MINUTES = 60;
/** Paddle's checkouts do not run out by themselves; ours do, so an old price is not offered for ever. */
const PADDLE_WINDOW_MS = 24 * 60 * 60_000;
/** An open invoice is offered again only while there is time left to pay it. */
const REUSE_MARGIN_MS = 5 * 60_000;
/** The total on the owner's screen: they never pay another amount than the one they saw. */
const checkoutSchema = z.strictObject({ totalAmount: z.number().int().positive(), currency: z.enum(["IDR", "USD"]) });
const extrasSchema = z.strictObject({ extras: z.array(z.enum(EXTRAS)).max(EXTRAS.length) });

const newOrderId = () => `WRL-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;

const sameLines = (a: readonly BillLine[], b: readonly BillLine[]) =>
  a.length === b.length && a.every((line, index) => line.code === b[index]?.code && line.quantity === b[index]?.quantity && line.unitAmount === b[index]?.unitAmount);

export const paymentsRoutes = new Hono<PageEnv>();

export function orderView({ publicId, items, totalAmount, currency, status, checkoutUrl, expiresAt, invoiceNumber, paidAt, createdAt }: OrderRow, now: string) {
  return {
    publicId,
    items,
    totalAmount,
    currency,
    status: status === "pending" && expiresAt <= now ? ("expired" as const) : status,
    checkoutUrl,
    receipt: invoiceNumber !== null && paidAt ? receiptNumber(invoiceNumber, paidAt) : null,
    date: paidAt ?? createdAt,
  };
}

paymentsRoutes.get("/bill", async (c) => {
  const db = c.get("db");
  const page = c.get("page");
  const now = c.get("now")();
  const [bill, orders] = await Promise.all([loadBill(db, page, visitorRegion(c)), listPageOrders(db, page.id)]);
  const gateway = bill.currency === "IDR" ? c.get("payments") : c.get("paddle");
  return c.json({ ...bill, orders: orders.map((order) => orderView(order, now)), paymentsEnabled: gateway !== null, canChooseCurrency: c.get("paddle") !== null });
});

paymentsRoutes.put("/extras", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, extrasSchema);
  if (!body || (page.kind === "card" && body.extras.includes("checkin"))) return apiError(c, "invalid_input");
  await setExtras(c.get("db"), page.id, EXTRAS.filter((extra) => body.extras.includes(extra)), c.get("now")());
  return apiOk(c);
});

/** The numbered receipt of a paid order. */
paymentsRoutes.get("/receipts/:publicId", async (c) => {
  const found = await findReceipt(c.get("db"), c.get("page").id, c.req.param("publicId"));
  if (!found) return c.notFound();
  const { order, planName, ...rest } = found;
  if (order.invoiceNumber === null || !order.paidAt) return c.notFound();
  return c.json({
    ...rest,
    number: receiptNumber(order.invoiceNumber, order.paidAt),
    orderId: order.publicId,
    paidAt: order.paidAt,
    items: order.items,
    planName: order.items.length === 0 ? planName : null,
    amount: order.amount,
    totalAmount: order.totalAmount,
    currency: order.currency,
  });
});

type Checkout = Pick<NewOrder, "provider" | "providerRef" | "checkoutUrl" | "expiresAt" | "totalAmount">;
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
    description: page.kind === "card" ? `${brand.name} Kartu ucapan` : `${brand.name} Undangan`,
  });
  if (!created.ok) return failed(created.error === "pool_full" ? "payment_pool_full" : "payment_failed");
  const { id, checkout_url, expires_at, total_amount } = created.invoice;
  return { ok: true, checkout: { provider: "nyecan", providerRef: id, checkoutUrl: checkout_url, expiresAt: expires_at, totalAmount: total_amount } };
}

/** Dollars go through Paddle, which sells to the buyer and settles the tax where they live. */
async function startPaddle(c: Context<PageEnv>, orderId: string, { lines, totalAmount }: Bill, now: string): Promise<Started> {
  const paddle = c.get("paddle");
  if (!paddle) return failed("payments_unavailable");
  const { billItems, minimumCharge } = siteMessages("en");
  const answer = await paddle.createTransaction({
    orderId,
    lines: lines.map(({ code, quantity, unitAmount }) => ({ name: code === "minimum" ? minimumCharge : billItems[code], quantity, unitCents: unitAmount })),
  });
  if (!answer.ok) return failed("payment_failed");
  // The buyer pays what our screen says, or nothing.
  const { id, totalAmount: asked, currency } = paddlePayment(answer.transaction);
  if (asked !== totalAmount || currency !== "USD") {
    console.error("Paddle asks another amount than the bill", id, asked, currency);
    return failed("payment_failed");
  }
  // Our own link: Paddle only gives out links on approved domains, which a developer's machine is not.
  const checkoutUrl = new URL(`${PAY_PATH}?_ptxn=${id}`, c.env.BASE_URL).toString();
  return { ok: true, checkout: { provider: "paddle", providerRef: id, checkoutUrl, expiresAt: new Date(Date.parse(now) + PADDLE_WINDOW_MS).toISOString(), totalAmount } };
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
  const bill = await loadBill(db, page, region);
  if (bill.totalAmount !== body.totalAmount || bill.currency !== body.currency) return apiError(c, "bill_changed");
  if (bill.totalAmount === 0) return apiError(c, "payment_failed");

  const now = c.get("now")();
  const isOpen = (order: OrderRow) => order.status === "pending" && order.currency === bill.currency && Date.parse(order.expiresAt) - REUSE_MARGIN_MS > Date.parse(now) && sameLines(order.items, bill.lines);
  const open = (await listPageOrders(db, page.id)).find(isOpen);
  if (open) return c.json({ checkoutUrl: open.checkoutUrl }, 201);

  const publicId = newOrderId();
  const started = await (bill.currency === "IDR" ? startQris(c, publicId, bill) : startPaddle(c, publicId, bill, now));
  if (!started.ok) return apiError(c, started.error);
  await createOrder(db, { publicId, userId: c.get("user").id, pageId: page.id, planId: page.planId, items: bill.lines, amount: bill.totalAmount, currency: bill.currency, ...started.checkout, createdAt: now });
  return c.json({ checkoutUrl: started.checkout.checkoutUrl }, 201);
});
