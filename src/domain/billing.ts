import type { HideablePart } from "./occasion-content";
import type { PageKind } from "./occasions";
import type { TemplateTier } from "./themes";

/** Everything a page can be charged for (T-033). The first two are the page itself. */
export const BILL_ITEMS = ["invitation", "card", "photo", "music", "theme", "recipients", "checkin"] as const;
export type BillItem = (typeof BILL_ITEMS)[number];
export type Items = Partial<Record<BillItem, number>>;
export type Prices = Record<BillItem, number>;
export type BillLine = { code: BillItem; quantity: number; unitIdr: number };
export type Bill = { lines: BillLine[]; totalIdr: number };

/** What an owner switches on; the other items follow from what is on the page. */
export const EXTRAS = ["checkin", "recipients"] as const;
export type Extra = (typeof EXTRAS)[number];

export const INCLUDED_RECIPIENTS = 300;
/** Not a plan limit: it keeps one page from filling the storage. */
export const MAX_PHOTOS = 200;

export const isBillItem = (value: string): value is BillItem => (BILL_ITEMS as readonly string[]).includes(value);

type Photo = { id: number; kind: "cover" | "person" | "gallery" };
const PHOTO_ORDER = { cover: 0, person: 1, gallery: 2 } as const;

/** The photos guests can see, the most important first; a switched-off gallery costs nothing. */
export function billablePhotos<P extends Photo>(photos: readonly P[], hiddenParts: readonly HideablePart[]): P[] {
  return photos.filter(({ kind }) => kind !== "gallery" || !hiddenParts.includes("gallery")).toSorted((a, b) => PHOTO_ORDER[a.kind] - PHOTO_ORDER[b.kind] || a.id - b.id);
}

export type PageUse = { kind: PageKind; photos: number; hasMusic: boolean; tier: TemplateTier; recipients: number; extras: readonly Extra[] };

export function usageOf(page: PageUse): Items {
  return {
    [page.kind]: 1,
    photo: page.photos,
    music: page.hasMusic ? 1 : 0,
    theme: page.tier === "free" ? 0 : 1,
    recipients: page.recipients > INCLUDED_RECIPIENTS || page.extras.includes("recipients") ? 1 : 0,
    checkin: page.kind === "invitation" && page.extras.includes("checkin") ? 1 : 0,
  };
}

/** What is used beyond what has been paid. */
export function shortfall(usage: Items, covered: Items): Items {
  return Object.fromEntries(BILL_ITEMS.map((code) => [code, (usage[code] ?? 0) - (covered[code] ?? 0)] as const).filter(([, missing]) => missing > 0));
}

export function billFor(usage: Items, covered: Items, prices: Prices): Bill {
  const missing = shortfall(usage, covered);
  const lines = BILL_ITEMS.flatMap((code) => {
    const quantity = missing[code] ?? 0;
    return quantity > 0 && prices[code] > 0 ? [{ code, quantity, unitIdr: prices[code] }] : [];
  });
  return { lines, totalIdr: lines.reduce((sum, { quantity, unitIdr }) => sum + quantity * unitIdr, 0) };
}

export function addItems(...all: readonly Items[]): Items {
  const sum: Items = {};
  for (const items of all) for (const code of BILL_ITEMS) if (items[code]) sum[code] = (sum[code] ?? 0) + items[code];
  return sum;
}

export const itemsOf = (lines: readonly BillLine[]): Items => addItems(...lines.map(({ code, quantity }) => ({ [code]: quantity })));

/** Paid for, or free of charge right now. */
export const isPaidFor = (code: BillItem, covered: Items, prices: Prices): boolean => prices[code] === 0 || (covered[code] ?? 0) > 0;

/** Guests of a published page only see what was paid for; the rest appears once its bill is settled. */
export function paidPhotos<P extends Photo>(photos: readonly P[], hiddenParts: readonly HideablePart[], covered: Items, prices: Prices): P[] {
  const billable = billablePhotos(photos, hiddenParts);
  return prices.photo === 0 ? billable : billable.slice(0, covered.photo ?? 0);
}

export type LegacyPlan = { maxPhotos: number; hasMusic: boolean; hasCheckin: boolean };

/** What an order for one of the plans sold before T-033 bought. */
export const itemsOfPlan = (kind: PageKind, plan: LegacyPlan): Items => ({ [kind]: 1, photo: plan.maxPhotos, music: plan.hasMusic ? 1 : 0, theme: 1, recipients: 1, checkin: plan.hasCheckin ? 1 : 0 });

export type PriceBounds = { min: number; max: number };

/** Free, or at least what the payment gateway accepts, so no bill can be too small to pay. */
export const priceAllowed = (amountIdr: number, bounds: PriceBounds): boolean => amountIdr === 0 || (amountIdr >= bounds.min && amountIdr <= bounds.max);

/** NOTA-2027-00012: numbered in the order payments arrived. */
export const receiptNumber = (invoiceNumber: number, paidAt: string): string => `NOTA-${paidAt.slice(0, 4)}-${String(invoiceNumber).padStart(5, "0")}`;
