import type { Currency } from "./regions";

/** Amounts are whole numbers in the smallest unit that is charged: rupiah and won, or the cents, sen and paise of the others. Polar counts the same way. */
const UNITS: Record<Currency, number> = { IDR: 1, USD: 100, MYR: 100, INR: 100, KRW: 1, EUR: 100 };

/** Ringgit is written RM in every language; its code says less to the people who use it. */
export function formatMoney(amount: number, currency: Currency, locale: string): string {
  const value = amount / UNITS[currency];
  const digits = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: currency === "MYR" ? "narrowSymbol" : "symbol", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/** As plain data, for schema.org: 1250 cents → 12.5. */
export const moneyValue = (amount: number, currency: Currency): number => amount / UNITS[currency];
