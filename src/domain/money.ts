import type { Currency } from "./regions";

/** Amounts are whole numbers in the smallest unit that is charged: rupiah, or US cents. */
const UNITS: Record<Currency, number> = { IDR: 1, USD: 100 };

export function formatMoney(amount: number, currency: Currency, locale: string): string {
  const value = amount / UNITS[currency];
  const digits = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/** As plain data, for schema.org: 1250 cents → 12.5. */
export const moneyValue = (amount: number, currency: Currency): number => amount / UNITS[currency];
