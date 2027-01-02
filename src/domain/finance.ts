import type { BillLine } from "./billing";
import type { Currency } from "./regions";

/** T-106: "refund" is money given back to a customer; the gateways do not tell us about it, so it is typed in like the rest. */
export const EXPENSE_CATEGORIES = ["server", "domain", "ads", "fees", "commission", "refund", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type Sale = { day: string; items: readonly BillLine[]; amount: number; totalAmount: number; currency: Currency };
export type Spending = { day: string; category: ExpenseCategory; amount: number; currency: Currency };
/** What the income is made of. "unique" is the few rupiah that tell QRIS payments apart; "plan" an order from before the bills had lines. */
export type IncomePart = BillLine["code"] | "unique" | "plan";

const MONTHS = 12;
const sumBy = <T>(rows: readonly T[], value: (row: T) => number) => rows.reduce((total, row) => total + value(row), 0);
const totalOfLine = ({ quantity, unitAmount }: BillLine) => quantity * unitAmount;
const discountOf = ({ items }: Sale) => -sumBy(items.filter(({ code }) => code === "discount"), totalOfLine);

/** One year in one currency; different currencies are never added up. Amounts are in the smallest unit of the currency. */
export function yearInBooks(year: string, currency: Currency, allSales: readonly Sale[], allSpending: readonly Spending[]) {
  const inYear = (row: { day: string; currency: Currency }) => row.currency === currency && row.day.startsWith(year);
  const sales = allSales.filter(inYear);
  const spending = allSpending.filter(inYear);

  const months = Array.from({ length: MONTHS }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    const sold = sales.filter(({ day }) => day.startsWith(month));
    const spent = spending.filter(({ day }) => day.startsWith(month));
    const income = sumBy(sold, ({ totalAmount }) => totalAmount);
    const expense = sumBy(spent, ({ amount }) => amount);
    return { month, orders: sold.length, income, discount: sumBy(sold, discountOf), expense, profit: income - expense };
  });

  const parts = new Map<IncomePart, { quantity: number; amount: number }>();
  const addPart = (code: IncomePart, quantity: number, amount: number) => {
    if (amount === 0) return;
    const part = parts.get(code) ?? { quantity: 0, amount: 0 };
    parts.set(code, { quantity: part.quantity + quantity, amount: part.amount + amount });
  };
  for (const sale of sales) {
    for (const line of sale.items) addPart(line.code, line.quantity, totalOfLine(line));
    addPart("plan", 1, sale.amount - sumBy(sale.items, totalOfLine));
    addPart("unique", 1, sale.totalAmount - sale.amount);
  }

  return {
    currency,
    months,
    /** Adds up to exactly the income of the year. */
    parts: [...parts].map(([code, part]) => ({ code, ...part })).sort((a, b) => b.amount - a.amount),
    categories: EXPENSE_CATEGORIES.map((category) => ({ category, amount: sumBy(spending.filter((row) => row.category === category), ({ amount }) => amount) })).filter(({ amount }) => amount > 0),
  };
}

/** The years that can be chosen, newest first; the current one is always there. */
export const yearsOf = (days: readonly string[], today: string): string[] => [...new Set([today, ...days].map((day) => day.slice(0, 4)))].sort().reverse();
