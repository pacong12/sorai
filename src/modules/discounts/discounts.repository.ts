import { and, count, desc, eq, gte, inArray, isNotNull, lte, or, sql, sum } from "drizzle-orm";
import type { Db } from "../../db/client";
import { discounts, expenses, orders, pages } from "../../db/schema";
import type { Prices } from "../../domain/billing";
import { bestOf, type Discount, isRunning, reducedPrices } from "../../domain/discounts";
import { CURRENCIES, type Currency, type Region } from "../../domain/regions";
import { auditInsert } from "../admin/admin.repository";
import { loadPrices } from "../payments/billing.repository";

// The condition is built with and()/eq(): Drizzle drops the table names of columns written straight into a selected sql``.
const usesOf = sql<number>`(SELECT COUNT(*) FROM ${orders} WHERE ${and(or(eq(orders.discountId, discounts.id), eq(orders.partnerDiscountId, discounts.id)), inArray(orders.status, ["paid", "refunded"]))})`;

const DAY_MS = 86_400_000;
const day = (now: string, days: number) => new Date(Date.parse(now) + days * DAY_MS).toISOString().slice(0, 10);

/** Running now and not used up: the public ones, and the one with this id or code. */
async function listRunning(db: Db, now: string, own: { id: number } | { code: string } | null): Promise<Discount[]> {
  const rows = await db
    .select({ id: discounts.id, code: discounts.code, percent: discounts.percent, firstDay: discounts.firstDay, lastDay: discounts.lastDay, isPublic: discounts.isPublic, maxUses: discounts.maxUses, uses: usesOf })
    .from(discounts)
    .where(
      and(
        eq(discounts.isActive, true),
        // Wide enough for every time zone; isRunning() decides.
        lte(discounts.firstDay, day(now, 1)),
        gte(discounts.lastDay, day(now, -2)),
        or(eq(discounts.isPublic, true), own ? ("id" in own ? eq(discounts.id, own.id) : eq(discounts.code, own.code)) : undefined),
      ),
    )
    .all();
  return rows.filter((row) => isRunning(row, now) && (row.maxUses === null || row.uses < row.maxUses)).map(({ id, code, percent, lastDay, isPublic }) => ({ id, code, percent, lastDay, isPublic }));
}

/** What comes off the bill of this page: the code of its owner, or a sale if that is better. */
export const discountFor = async (db: Db, { discountId }: { discountId: number | null }, now: string): Promise<Discount | null> => bestOf(await listRunning(db, now, discountId === null ? null : { id: discountId }));

export const findDiscountByCode = async (db: Db, code: string, now: string): Promise<Discount | undefined> => (await listRunning(db, now, { code })).find((discount) => discount.code === code);

/** T-115: the partner whose code the owner filled in, while that code runs. */
export async function partnerOf(db: Db, { discountId }: { discountId: number | null }, now: string): Promise<{ id: number; commissionPercent: number } | null> {
  if (discountId === null || !(await listRunning(db, now, { id: discountId })).some(({ id }) => id === discountId)) return null;
  const found = await db.select({ id: discounts.id, commissionPercent: discounts.commissionPercent, partner: discounts.partner }).from(discounts).where(eq(discounts.id, discountId)).get();
  return found?.partner ? found : null;
}

export type Money = { currency: Currency; orders: number; sales: number; earned: number; paidOut: number };

/** What each partner brought in and what we still owe them. Different currencies are never added up. */
export async function listPartners(db: Db) {
  const [partners, sold, paid] = await db.batch([
    db.select({ id: discounts.id, code: discounts.code, partner: discounts.partner, percent: discounts.percent, commissionPercent: discounts.commissionPercent, isActive: discounts.isActive }).from(discounts).where(isNotNull(discounts.partner)).orderBy(desc(discounts.id)),
    db.select({ id: orders.partnerDiscountId, currency: orders.currency, orders: count(), sales: sum(orders.amount), earned: sum(orders.commission) }).from(orders).where(and(isNotNull(orders.partnerDiscountId), eq(orders.status, "paid"))).groupBy(orders.partnerDiscountId, orders.currency),
    db.select({ id: expenses.partnerDiscountId, currency: expenses.currency, total: sum(expenses.amount) }).from(expenses).where(isNotNull(expenses.partnerDiscountId)).groupBy(expenses.partnerDiscountId, expenses.currency),
  ]);
  return partners.map((partner) => ({
    ...partner,
    partner: partner.partner ?? "",
    money: CURRENCIES.flatMap((currency): Money[] => {
      const sales = sold.find((row) => row.id === partner.id && row.currency === currency);
      const paidOut = Number(paid.find((row) => row.id === partner.id && row.currency === currency)?.total ?? 0);
      return sales || paidOut > 0 ? [{ currency, orders: sales?.orders ?? 0, sales: Number(sales?.sales ?? 0), earned: Number(sales?.earned ?? 0), paidOut }] : [];
    }),
  }));
}

export async function setPageDiscount(db: Db, pageId: number, discountId: number | null, now: string): Promise<void> {
  await db.update(pages).set({ discountId, updatedAt: now }).where(eq(pages.id, pageId));
}

/** What a visitor pays today, and the normal prices beside it while there is a sale. */
export type Sale = { percent: number; lastDay: string; normal: Prices };
export type Offer = { prices: Prices; sale: Sale | null };

export async function loadOffer(db: Db, region: Region, now: string): Promise<Offer> {
  const [normal, best] = await Promise.all([loadPrices(db, region), discountFor(db, { discountId: null }, now)]);
  return best ? { prices: reducedPrices(normal, best.percent), sale: { percent: best.percent, lastDay: best.lastDay, normal } } : { prices: normal, sale: null };
}

export type DiscountValues = Pick<typeof discounts.$inferInsert, "percent" | "firstDay" | "lastDay" | "maxUses" | "isPublic" | "isActive" | "partner" | "commissionPercent">;

export const listDiscounts = (db: Db) =>
  db
    .select({ id: discounts.id, code: discounts.code, percent: discounts.percent, firstDay: discounts.firstDay, lastDay: discounts.lastDay, maxUses: discounts.maxUses, isPublic: discounts.isPublic, isActive: discounts.isActive, partner: discounts.partner, commissionPercent: discounts.commissionPercent, uses: usesOf })
    .from(discounts)
    .orderBy(desc(discounts.id))
    .all();

export const codeTaken = async (db: Db, code: string): Promise<boolean> => (await db.$count(discounts, eq(discounts.code, code))) > 0;

export async function createDiscount(db: Db, discount: DiscountValues & { code: string }, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.insert(discounts).values({ ...discount, createdAt: now }), auditInsert(db, { actorUserId, action: "discount.create", entityType: "discount", entityId: discount.code, meta: { after: discount } }, now)]);
}

export async function updateDiscount(db: Db, before: DiscountValues & { id: number; code: string }, after: DiscountValues, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.update(discounts).set(after).where(eq(discounts.id, before.id)), auditInsert(db, { actorUserId, action: "discount.update", entityType: "discount", entityId: before.code, meta: { before, after } }, now)]);
}

export async function deleteDiscount(db: Db, { id, code }: { id: number; code: string }, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.delete(discounts).where(eq(discounts.id, id)), auditInsert(db, { actorUserId, action: "discount.delete", entityType: "discount", entityId: code }, now)]);
}
