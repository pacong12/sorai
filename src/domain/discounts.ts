import { BILL_ITEMS, type Prices, reduction } from "./billing";

/** T-098. Never free: a bill of nothing would skip the gateway, and with it the receipt. */
export const MIN_PERCENT = 5;
export const MAX_PERCENT = 90;
/** T-115: what a partner may earn. More than this and the sale is not worth making. */
export const MAX_COMMISSION = 50;
/** Of what the buyer pays, in the smallest unit of the currency. */
export const commissionOn = (total: number, percent: number): number => Math.floor((total * percent) / 100);
export const DISCOUNT_CODE = /^[A-Z0-9]{4,20}$/;

/** A public discount is a sale: everyone gets it without a code, and the site shows the normal price crossed out. */
export type Discount = { id: number; code: string; percent: number; lastDay: string; isPublic: boolean };
export type Period = { firstDay: string; lastDay: string };

const HOUR_MS = 3_600_000;
/** From midnight in Jakarta until the last day has ended everywhere on earth, so nobody misses the day they were promised. */
export const startsAt = ({ firstDay }: Period): number => Date.parse(`${firstDay}T00:00:00+07:00`);
export const endsAt = ({ lastDay }: Period): number => Date.parse(`${lastDay}T00:00:00Z`) + 36 * HOUR_MS;
export const isRunning = (period: Period, now: string): boolean => startsAt(period) <= Date.parse(now) && Date.parse(now) < endsAt(period);

export const readCode = (typed: string): string => typed.replace(/[\s-]/g, "").toUpperCase();

export function reducedPrices(prices: Prices, percent: number): Prices {
  const amounts = Object.fromEntries(BILL_ITEMS.map((code) => [code, prices[code] - reduction(prices[code], percent)]));
  return { ...prices, ...amounts };
}

/** Discounts are not added up: the largest one counts. */
export const bestOf = (discounts: readonly Discount[]): Discount | null => discounts.toSorted((a, b) => b.percent - a.percent || a.id - b.id)[0] ?? null;

export const saleDay = (lastDay: string, locale: string): string => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${lastDay}T00:00:00Z`));
