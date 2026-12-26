import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pages, paymentEvents, plans, user } from "../../db/schema";
import { queueEmail } from "../notifications/notifications.repository";
import { publishAfterPayment } from "../pages/publish";

export type OrderRow = typeof orders.$inferSelect;
export type NewOrder = Omit<typeof orders.$inferInsert, "id" | "status" | "paidAt" | "updatedAt" | "invoiceNumber">;

const ORDERS_SHOWN = 20;

export async function createOrder(db: Db, order: NewOrder): Promise<void> {
  await db.insert(orders).values({ ...order, updatedAt: order.createdAt });
}

export async function listPageOrders(db: Db, pageId: number): Promise<OrderRow[]> {
  return db.select().from(orders).where(eq(orders.pageId, pageId)).orderBy(desc(orders.createdAt), desc(orders.id)).limit(ORDERS_SHOWN).all();
}

const OWN_ORDERS_SHOWN = 200;

/** Everything someone has paid or started to pay, over all their pages. A deleted page leaves its order without one. */
export async function listUserOrders(db: Db, userId: string) {
  return db
    .select({ order: orders, pageTitle: pages.title, pageSlug: pages.slug })
    .from(orders)
    .leftJoin(pages, eq(pages.id, orders.pageId))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(OWN_ORDERS_SHOWN)
    .all();
}

/** One paid order with its buyer: found by whoever manages the page, or by the buyer, also once the page is deleted. Orders from before T-033 name the plan they bought. */
export async function findReceipt(db: Db, owner: { pageId: number } | { userId: string }, publicId: string) {
  return db
    .select({ order: orders, planName: plans.name, buyerName: user.name, buyerEmail: user.email, pageTitle: pages.title, pageSlug: pages.slug, occasion: pages.occasion })
    .from(orders)
    .innerJoin(plans, eq(plans.id, orders.planId))
    .leftJoin(pages, eq(pages.id, orders.pageId))
    .leftJoin(user, eq(user.id, orders.userId))
    .where(and("pageId" in owner ? eq(orders.pageId, owner.pageId) : eq(orders.userId, owner.userId), eq(orders.publicId, publicId), eq(orders.status, "paid")))
    .get();
}

/** Every payment that arrived, in the order of the receipts. */
export async function listPaidOrders(db: Db) {
  return db
    .select({ order: orders, planName: plans.name, buyerName: user.name, buyerEmail: user.email, pageSlug: pages.slug })
    .from(orders)
    .innerJoin(plans, eq(plans.id, orders.planId))
    .leftJoin(pages, eq(pages.id, orders.pageId))
    .leftJoin(user, eq(user.id, orders.userId))
    .where(isNotNull(orders.paidAt))
    .orderBy(asc(orders.invoiceNumber))
    .all();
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

/** Logs the event; for a fulfilled one also marks the order paid, which is what gives the page its items, and publishes a draft that is ready. */
export async function recordPaymentEvent(db: Db, event: PaymentEvent, fulfil?: OrderRow): Promise<void> {
  const log = db.insert(paymentEvents).values(event).onConflictDoNothing({ target: paymentEvents.providerEventId });
  if (!fulfil) {
    await log;
    return;
  }
  const paid = db
    .update(orders)
    .set({ status: "paid", paidAt: event.receivedAt, updatedAt: event.receivedAt, invoiceNumber: sql`(SELECT COALESCE(MAX(invoice_number), 0) + 1 FROM orders)` })
    .where(and(eq(orders.id, fulfil.id), inArray(orders.status, ["pending", "expired"])));
  // The buyer's account may be gone by now; the payment counts either way.
  if (fulfil.userId) await db.batch([log, paid, queueEmail(db, { kind: "payment", dedupeKey: `payment:${fulfil.publicId}`, userId: fulfil.userId, pageId: fulfil.pageId, orderId: fulfil.id }, event.receivedAt)]);
  else await db.batch([log, paid]);
  if (fulfil.pageId !== null) await publishAfterPayment(db, fulfil.pageId, event.receivedAt);
}
