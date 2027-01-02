import { Hono } from "hono";
import { z } from "zod";
import { type CsvValue, toCsv } from "../../domain/csv";
import { isLocalDate } from "../../domain/datetime";
import { EXPENSE_CATEGORIES, type ExpenseCategory, yearInBooks, yearsOf } from "../../domain/finance";
import { moneyValue } from "../../domain/money";
import { CURRENCIES } from "../../domain/regions";
import { wibDay } from "../../domain/wib";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { auditInsert } from "../admin/admin.repository";
import { itemsText } from "../admin/payment-rows";
import { requireSuperAdmin } from "../admin/require-super-admin";
import { createExpense, deleteExpense, type Expense, findExpense, listExpenses, listSales, type PaidSale, updateExpense } from "./finance.repository";

const LARGEST_AMOUNT = 10_000_000_000;
const expenseSchema = z.strictObject({
  day: z.string().refine(isLocalDate),
  category: z.enum(EXPENSE_CATEGORIES),
  note: z.string().trim().max(200),
  amount: z.number().int().min(1).max(LARGEST_AMOUNT),
  currency: z.enum(CURRENCIES),
  /** T-115: whose commission this pays. */
  partnerDiscountId: z.number().int().positive().nullable().default(null),
}).refine(({ category, partnerDiscountId }) => partnerDiscountId === null || category === "commission");
const YEAR = /^20\d\d$/;

/** T-106: the money of the business; only a super admin sees it. */
export const financeRoutes = new Hono<AppEnv>();
financeRoutes.use(requireSuperAdmin);

financeRoutes.get("/", async (c) => {
  const today = wibDay(c.get("now")());
  const year = c.req.query("year") ?? today.slice(0, 4);
  if (!YEAR.test(year)) return apiError(c, "invalid_input");
  const db = c.get("db");
  const [sales, spending] = await Promise.all([listSales(db), listExpenses(db)]);
  return c.json({
    year,
    years: yearsOf([...sales, ...spending].map(({ day }) => day), today),
    books: CURRENCIES.map((currency) => yearInBooks(year, currency, sales, spending)),
    expenses: spending.filter(({ day }) => day.startsWith(year)),
  });
});

financeRoutes.post("/expenses", async (c) => {
  const body = await parseJson(c, expenseSchema);
  if (!body) return apiError(c, "invalid_input");
  await createExpense(c.get("db"), body, c.get("user").id, c.get("now")());
  return apiOk(c);
});

financeRoutes.put("/expenses/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const body = await parseJson(c, expenseSchema);
  if (id === null || !body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const before = await findExpense(db, id);
  if (!before) return apiError(c, "not_found");
  await updateExpense(db, before, body, c.get("user").id, c.get("now")());
  return apiOk(c);
});

financeRoutes.delete("/expenses/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const db = c.get("db");
  const before = id === null ? undefined : await findExpense(db, id);
  if (!before) return apiError(c, "not_found");
  await deleteExpense(db, before, c.get("user").id, c.get("now")());
  return apiOk(c);
});

const CATEGORY_NAMES: Record<ExpenseCategory, string> = { server: "Server", domain: "Domain", ads: "Iklan", fees: "Biaya pembayaran", commission: "Komisi mitra", refund: "Pengembalian uang", other: "Lainnya" };
const GATEWAY_NAMES: Record<PaidSale["provider"], string> = { nyecan: "Nyecan (QRIS)", polar: "Polar" };

const saleRow = (sale: PaidSale): CsvValue[] => [sale.day, "Pemasukan", GATEWAY_NAMES[sale.provider], `${sale.publicId}: ${itemsText(sale.items)}`, sale.currency, moneyValue(sale.totalAmount, sale.currency), 0];
const expenseRow = (expense: Expense): CsvValue[] => [expense.day, "Pengeluaran", CATEGORY_NAMES[expense.category], expense.note, expense.currency, 0, moneyValue(expense.amount, expense.currency)];

/** A cash book of one year, one row for every payment and expense. It names no buyers; the payments export does. */
financeRoutes.get("/book.csv", async (c) => {
  const now = c.get("now")();
  const year = c.req.query("year") ?? wibDay(now).slice(0, 4);
  if (!YEAR.test(year)) return apiError(c, "invalid_input");
  const db = c.get("db");
  const [sales, spending] = await Promise.all([listSales(db), listExpenses(db)]);
  const rows = [...sales.filter(({ day }) => day.startsWith(year)).map(saleRow), ...spending.filter(({ day }) => day.startsWith(year)).map(expenseRow)].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  await auditInsert(db, { actorUserId: c.get("user").id, action: "finance.export", entityType: "expense", entityId: year, meta: { rows: rows.length } }, now);
  return c.body(toCsv([["Tanggal", "Jenis", "Kategori", "Keterangan", "Mata uang", "Masuk", "Keluar"], ...rows]), 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="wrenletters-book-${year}.csv"`,
    "Cache-Control": "private, no-store",
  });
});
