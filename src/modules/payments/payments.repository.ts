import { and, asc, desc, eq, gt, inArray } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pages, paymentEvents, plans } from "../../db/schema";

export type PlanRow = typeof plans.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type NewOrder = Omit<typeof orders.$inferInsert, "id" | "status" | "paidAt" | "updatedAt">;

export async function findPlan(db: Db, planId: number): Promise<PlanRow | undefined> {
  return db.select().from(plans).where(eq(plans.id, planId)).get();
}

/** F-20: paid plans a page of this kind can move to. */
export async function listPaidPlans(db: Db, kind: "invitation" | "card"): Promise<PlanRow[]> {
  return db
    .select()
    .from(plans)
    .where(and(eq(plans.isActive, true), gt(plans.priceIdr, 0), inArray(plans.kind, [kind, "any"])))
    .orderBy(asc(plans.priceIdr))
    .all();
}

export async function createOrder(db: Db, order: NewOrder): Promise<void> {
  await db.insert(orders).values({ ...order, updatedAt: order.createdAt });
}

export async function listPageOrders(db: Db, pageId: number): Promise<OrderRow[]> {
  return db.select().from(orders).where(eq(orders.pageId, pageId)).orderBy(desc(orders.createdAt)).limit(5).all();
}

export async function findPageOrder(db: Db, pageId: number, publicId: string): Promise<OrderRow | undefined> {
  return db
    .select()
    .from(orders)
    .where(and(eq(orders.pageId, pageId), eq(orders.publicId, publicId)))
    .get();
}

export async function eventSeen(db: Db, providerEventId: string): Promise<boolean> {
  const row = await db.select({ id: paymentEvents.id }).from(paymentEvents).where(eq(paymentEvents.providerEventId, providerEventId)).get();
  return row !== undefined;
}

export async function findOrderByPublicId(db: Db, publicId: string): Promise<OrderRow | undefined> {
  return db.select().from(orders).where(eq(orders.publicId, publicId)).get();
}

export type PaymentEvent = {
  providerEventId: string;
  eventType: string;
  outcome: "fulfilled" | "ignored" | "mismatch";
  orderId: number | null;
  payloadJson: string;
  receivedAt: string;
};

/** Logs the event; for a fulfilled one also marks the order paid and moves its page to the bought plan, all at once. */
export async function recordPaymentEvent(db: Db, event: PaymentEvent, fulfil?: OrderRow): Promise<void> {
  const log = db.insert(paymentEvents).values(event).onConflictDoNothing({ target: paymentEvents.providerEventId });
  if (!fulfil) {
    await log;
    return;
  }
  const paid = db
    .update(orders)
    .set({ status: "paid", paidAt: event.receivedAt, updatedAt: event.receivedAt })
    .where(and(eq(orders.id, fulfil.id), inArray(orders.status, ["pending", "expired"])));
  if (fulfil.pageId === null) {
    await db.batch([log, paid]);
    return;
  }
  const upgrade = db.update(pages).set({ planId: fulfil.planId, updatedAt: event.receivedAt }).where(eq(pages.id, fulfil.pageId));
  await db.batch([log, paid, upgrade]);
}

/** Every plan on sale, free first, for the public pricing page. */
export async function listActivePlans(db: Db): Promise<PlanRow[]> {
  return db.select().from(plans).where(eq(plans.isActive, true)).orderBy(asc(plans.priceIdr)).all();
}
