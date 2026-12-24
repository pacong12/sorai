import { Hono } from "hono";
import { z } from "zod";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT } from "./nyecan";
import { parseForm, redirectWithMessage } from "../../lib/http";
import { PlanView } from "../../views/dashboard/plan";
import type { PageEnv } from "../pages/page-access";
import { createOrder, findPlan, listPageOrders, listPaidPlans } from "./payments.repository";

const PAYMENT_WINDOW_MINUTES = 60;
const checkoutSchema = z.object({ planId: z.coerce.number().int().positive() });

const planPath = (pageId: number) => `/dashboard/p/${pageId}/plan`;
const newOrderId = () => `SRI-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;

export const paymentsRoutes = new Hono<PageEnv>();

paymentsRoutes.get("/plan", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [current, plans, orders] = await Promise.all([findPlan(db, page.planId), listPaidPlans(db, page.kind), listPageOrders(db, page.id)]);
  const now = c.get("now")();
  const planNames = new Map([...plans, ...(current ? [current] : [])].map((plan) => [plan.id, plan.name]));
  const views = orders.map((order) => ({
    ...order,
    planName: planNames.get(order.planId) ?? "",
    displayStatus: order.status === "pending" && order.expiresAt <= now ? ("expired" as const) : order.status,
  }));
  return c.html(
    <PlanView page={page} current={current} plans={plans} orders={views} paymentsEnabled={c.get("payments") !== null} flash={c.req.query("msg")} />,
  );
});

/** F-20: bills the plan's price through a Nyecan QRIS invoice, then sends the owner to Nyecan's payment page. */
paymentsRoutes.post("/checkout", async (c) => {
  const page = c.get("page");
  const back = planPath(page.id);
  const nyecan = c.get("payments");
  if (!nyecan) return redirectWithMessage(c, back, "payments_unavailable");
  const form = await parseForm(c, checkoutSchema);
  const db = c.get("db");
  const plan = form ? (await listPaidPlans(db, page.kind)).find((candidate) => candidate.id === form.planId) : undefined;
  if (!plan || plan.id === page.planId || plan.priceIdr < NYECAN_MIN_AMOUNT || plan.priceIdr > NYECAN_MAX_AMOUNT) {
    return redirectWithMessage(c, back, "plan_invalid");
  }

  const publicId = newOrderId();
  // Only the plan name leaves Sorai: no page title, names or email go to the gateway.
  const created = await nyecan.createInvoice({
    externalId: publicId,
    amount: plan.priceIdr,
    expiresInMinutes: PAYMENT_WINDOW_MINUTES,
    returnUrl: new URL(back, c.env.BASE_URL).toString(),
    description: `Sorai ${plan.name}`,
  });
  if (!created.ok) return redirectWithMessage(c, back, created.error === "pool_full" ? "payment_pool_full" : "payment_failed");

  const { invoice } = created;
  await createOrder(db, {
    publicId,
    userId: c.get("user").id,
    pageId: page.id,
    planId: plan.id,
    amountIdr: plan.priceIdr,
    totalIdr: invoice.total_amount,
    provider: "nyecan",
    providerRef: invoice.id,
    checkoutUrl: invoice.checkout_url,
    expiresAt: invoice.expires_at,
    createdAt: c.get("now")(),
  });
  return c.redirect(invoice.checkout_url, 303);
});
