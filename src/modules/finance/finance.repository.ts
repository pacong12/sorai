import { asc, desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { expenses, orders } from "../../db/schema";
import type { Sale } from "../../domain/finance";
import { wibDay } from "../../domain/wib";
import { auditInsert } from "../admin/admin.repository";

export type ExpenseValues = Pick<typeof expenses.$inferSelect, "day" | "category" | "note" | "amount" | "currency" | "partnerDiscountId">;
export type Expense = ExpenseValues & { id: number };
export type PaidSale = Sale & { publicId: string; provider: "nyecan" | "polar" };

/** Everything that was paid, on the Jakarta day the money arrived; without the names of the buyers. */
export async function listSales(db: Db): Promise<PaidSale[]> {
  const rows = await db
    .select({ paidAt: orders.paidAt, items: orders.items, amount: orders.amount, totalAmount: orders.totalAmount, currency: orders.currency, publicId: orders.publicId, provider: orders.provider })
    .from(orders)
    .where(isNotNull(orders.paidAt))
    .orderBy(asc(orders.paidAt))
    .all();
  return rows.flatMap(({ paidAt, ...sale }) => (paidAt ? [{ ...sale, day: wibDay(paidAt) }] : []));
}

const COLUMNS = { id: expenses.id, day: expenses.day, category: expenses.category, note: expenses.note, amount: expenses.amount, currency: expenses.currency, partnerDiscountId: expenses.partnerDiscountId };

export const listExpenses = (db: Db): Promise<Expense[]> => db.select(COLUMNS).from(expenses).orderBy(desc(expenses.day), desc(expenses.id)).all();

export const findExpense = (db: Db, id: number): Promise<Expense | undefined> => db.select(COLUMNS).from(expenses).where(eq(expenses.id, id)).get();

export async function createExpense(db: Db, expense: ExpenseValues, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.insert(expenses).values({ ...expense, createdAt: now }), auditInsert(db, { actorUserId, action: "expense.create", entityType: "expense", entityId: expense.day, meta: { after: expense } }, now)]);
}

export async function updateExpense(db: Db, before: Expense, after: ExpenseValues, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.update(expenses).set(after).where(eq(expenses.id, before.id)), auditInsert(db, { actorUserId, action: "expense.update", entityType: "expense", entityId: String(before.id), meta: { before, after } }, now)]);
}

export async function deleteExpense(db: Db, before: Expense, actorUserId: string, now: string): Promise<void> {
  await db.batch([db.delete(expenses).where(eq(expenses.id, before.id)), auditInsert(db, { actorUserId, action: "expense.delete", entityType: "expense", entityId: String(before.id), meta: { before } }, now)]);
}
