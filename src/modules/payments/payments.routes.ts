import { Hono } from "hono";
import { z } from "zod";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT } from "./nyecan";
import { apiError, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { createOrder, findPlan, listPageOrders, listPaidPlans, type PlanRow } from "./payments.repository";

const PAYMENT_WINDOW_MINUTES = 60;
const checkoutSchema = z.strictObject({ planId: z.number().int().positive() });

const planPath = (pageId: number) => `/app/pages/${pageId}/plan`;
const newOrderId = () => `SRI-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;

const planView = ({ id, code, name, priceIdr, maxRecipients, maxPhotos, hasMusic, hasWatermark, hasCheckin }: PlanRow) => ({
  id,
  code,
  name,
  priceIdr,
  maxRecipients,
  maxPhotos,
  hasMusic,
  hasWatermark,
  hasCheckin,
});

export const paymentsRoutes = new Hono<PageEnv>();

paymentsRoutes.get("/plan", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [current, plans, orders] = await Promise.all([findPlan(db, page.planId), listPaidPlans(db, page.kind), listPageOrders(db, page.id)]);
  const now = c.get("now")();
  const plansById = new Map([...plans, ...(current ? [current] : [])].map((plan) => [plan.id, plan]));
  return c.json({
    current: current ? planView(current) : null,
    plans: plans.map(planView),
    orders: orders.map(({ publicId, planId, totalIdr, status, checkoutUrl, expiresAt }) => ({
      publicId,
      planCode: plansById.get(planId)?.code ?? "",
      planName: plansById.get(planId)?.name ?? "",
      totalIdr,
      status: status === "pending" && expiresAt <= now ? ("expired" as const) : status,
      checkoutUrl,
    })),
    paymentsEnabled: c.get("payments") !== null,
  });
});

/** F-20: bills the plan's price through a Nyecan QRIS invoice, and returns the address of Nyecan's payment page. */
paymentsRoutes.post("/checkout", async (c) => {
  const page = c.get("page");
  const nyecan = c.get("payments");
  if (!nyecan) return apiError(c, "payments_unavailable");
  const body = await parseJson(c, checkoutSchema);
  const db = c.get("db");
  const plan = body ? (await listPaidPlans(db, page.kind)).find((candidate) => candidate.id === body.planId) : undefined;
  if (!plan || plan.id === page.planId || plan.priceIdr < NYECAN_MIN_AMOUNT || plan.priceIdr > NYECAN_MAX_AMOUNT) {
    return apiError(c, "plan_invalid");
  }

  const publicId = newOrderId();
  // Only the plan name leaves Sorai: no page title, names or email go to the gateway.
  const created = await nyecan.createInvoice({
    externalId: publicId,
    amount: plan.priceIdr,
    expiresInMinutes: PAYMENT_WINDOW_MINUTES,
    returnUrl: new URL(planPath(page.id), c.env.BASE_URL).toString(),
    description: `Sorai ${plan.name}`,
  });
  if (!created.ok) return apiError(c, created.error === "pool_full" ? "payment_pool_full" : "payment_failed");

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
  return c.json({ checkoutUrl: invoice.checkout_url }, 201);
});
