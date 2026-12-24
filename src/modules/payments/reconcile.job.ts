import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders } from "../../db/schema";
import { paymentOutcome } from "../../domain/payment-outcome";
import type { Nyecan } from "./nyecan";
import { recordPaymentEvent } from "./payments.repository";

const MINUTE_MS = 60_000;
// Give the webhook a head start; Nyecan usually delivers within seconds.
const GRACE_MS = 10 * MINUTE_MS;
// Late payments on an expired invoice are still fulfilled, so keep asking for a day after expiry.
const LATE_PAYMENT_WINDOW_MS = 24 * 60 * MINUTE_MS;
// Keep selecting a little past that window so the run that closes the order still sees it.
const LOOKBACK_MS = LATE_PAYMENT_WINDOW_MS + 60 * MINUTE_MS;
const ORDERS_PER_RUN = 20;

export type ReconcileSummary = { checked: number; fulfilled: number; expired: number };

const iso = (ms: number) => new Date(ms).toISOString();

/**
 * F-20 safety net for a webhook that never arrived: asks Nyecan about pending orders and applies
 * the same checks as the webhook. Runs from the 15-minute cron.
 */
export async function reconcilePendingOrders(db: Db, nyecan: Nyecan | null, now: string): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = { checked: 0, fulfilled: 0, expired: 0 };
  if (!nyecan) return summary;
  const nowMs = Date.parse(now);
  const due = await db
    .select()
    .from(orders)
    .where(and(eq(orders.status, "pending"), lt(orders.createdAt, iso(nowMs - GRACE_MS)), gt(orders.expiresAt, iso(nowMs - LOOKBACK_MS))))
    .orderBy(asc(orders.createdAt))
    .limit(ORDERS_PER_RUN)
    .all();
  for (const order of due) {
    const fetched = await nyecan.getInvoice(order.providerRef);
    if (!fetched.ok) continue;
    summary.checked += 1;
    const { invoice } = fetched;
    const outcome = paymentOutcome("invoice.paid", { id: invoice.id, externalId: invoice.external_id, status: invoice.status, totalAmount: invoice.total_amount }, order);
    if (outcome === "fulfilled") {
      summary.fulfilled += 1;
      await recordPaymentEvent(
        db,
        { providerEventId: `reconcile:${order.publicId}`, eventType: "cron.reconcile", outcome, orderId: order.id, payloadJson: JSON.stringify(invoice), receivedAt: now },
        order,
      );
    } else if (invoice.status === "EXPIRED" && Date.parse(order.expiresAt) + LATE_PAYMENT_WINDOW_MS <= nowMs) {
      summary.expired += 1;
      await db.update(orders).set({ status: "expired", updatedAt: now }).where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
    }
  }
  return summary;
}
