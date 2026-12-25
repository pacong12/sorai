import { Hono } from "hono";
import { z } from "zod";
import { brand } from "../../config/brand";
import { type BillLine, EXTRAS, receiptNumber } from "../../domain/billing";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { blockersOf } from "../pages/publish";
import { loadBill, setExtras } from "./billing.repository";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT } from "./nyecan";
import { createOrder, findReceipt, listPageOrders, type OrderRow } from "./payments.repository";

const PAYMENT_WINDOW_MINUTES = 60;
/** An open invoice is offered again only while there is time left to pay it. */
const REUSE_MARGIN_MS = 5 * 60_000;
/** The total on the owner's screen: they never pay another amount than the one they saw. */
const checkoutSchema = z.strictObject({ totalIdr: z.number().int().positive() });
const extrasSchema = z.strictObject({ extras: z.array(z.enum(EXTRAS)).max(EXTRAS.length) });

const newOrderId = () => `WRL-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;

const sameLines = (a: readonly BillLine[], b: readonly BillLine[]) =>
  a.length === b.length && a.every((line, index) => line.code === b[index]?.code && line.quantity === b[index]?.quantity && line.unitIdr === b[index]?.unitIdr);

export const paymentsRoutes = new Hono<PageEnv>();

function orderView({ publicId, items, totalIdr, status, checkoutUrl, expiresAt, invoiceNumber, paidAt, createdAt }: OrderRow, now: string) {
  return {
    publicId,
    items,
    totalIdr,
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
  const [{ lines, totalIdr }, orders] = await Promise.all([loadBill(db, page), listPageOrders(db, page.id)]);
  return c.json({ lines, totalIdr, orders: orders.map((order) => orderView(order, now)), paymentsEnabled: c.get("payments") !== null });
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
    amountIdr: order.amountIdr,
    totalIdr: order.totalIdr,
  });
});

/** F-20: bills what the page uses through a Nyecan QRIS invoice, and returns the address of Nyecan's payment page. */
paymentsRoutes.post("/checkout", async (c) => {
  const page = c.get("page");
  const nyecan = c.get("payments");
  if (!nyecan) return apiError(c, "payments_unavailable");
  const body = await parseJson(c, checkoutSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  // A draft goes out as soon as it is paid, so it has to be complete first.
  const [blocker] = page.status === "draft" ? await blockersOf(db, page) : [];
  if (blocker) return apiError(c, blocker);
  const { lines, totalIdr } = await loadBill(db, page);
  if (totalIdr !== body.totalIdr) return apiError(c, "bill_changed");
  if (totalIdr < NYECAN_MIN_AMOUNT || totalIdr > NYECAN_MAX_AMOUNT) return apiError(c, "payment_failed");

  const now = c.get("now")();
  const open = (await listPageOrders(db, page.id)).find((order) => order.status === "pending" && Date.parse(order.expiresAt) - REUSE_MARGIN_MS > Date.parse(now) && sameLines(order.items, lines));
  if (open) return c.json({ checkoutUrl: open.checkoutUrl }, 201);

  const publicId = newOrderId();
  // Only the kind of page leaves Wrenletters: no page title, names or email go to the gateway.
  const created = await nyecan.createInvoice({
    externalId: publicId,
    amount: totalIdr,
    expiresInMinutes: PAYMENT_WINDOW_MINUTES,
    returnUrl: new URL(`/app/pages/${page.id}/bill`, c.env.BASE_URL).toString(),
    description: page.kind === "card" ? `${brand.name} Kartu ucapan` : `${brand.name} Undangan`,
  });
  if (!created.ok) return apiError(c, created.error === "pool_full" ? "payment_pool_full" : "payment_failed");

  const { invoice } = created;
  await createOrder(db, {
    publicId,
    userId: c.get("user").id,
    pageId: page.id,
    planId: page.planId,
    items: lines,
    amountIdr: totalIdr,
    totalIdr: invoice.total_amount,
    provider: "nyecan",
    providerRef: invoice.id,
    checkoutUrl: invoice.checkout_url,
    expiresAt: invoice.expires_at,
    createdAt: now,
  });
  return c.json({ checkoutUrl: invoice.checkout_url }, 201);
});
