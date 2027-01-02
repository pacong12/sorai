import type { HideablePart } from "./occasion-content";
import type { PageKind } from "./occasions";
import type { PageFormat } from "./page-formats";
import { type Currency, currencyOf, type Region, REGIONS } from "./regions";
import { is3D, type PageTheme, type TemplateTier } from "./themes";

/** Everything a page can be charged for (T-033). The first two are the page itself. */
export const BILL_ITEMS = ["invitation", "card", "photo", "music", "theme", "theme3d", "recipients", "checkin", "album", "video", "domain", "bundle", "unbranded"] as const;
export type BillItem = (typeof BILL_ITEMS)[number];
export type Items = Partial<Record<BillItem, number>>;
/** In the smallest unit of their currency: rupiah, or US cents. */
export type Prices = Record<BillItem, number> & { currency: Currency };
/** T-102: enough of everything, for the pages of our own marketing account. */
export const EVERYTHING: Items = Object.fromEntries(BILL_ITEMS.map((code) => [code, 1_000_000]));
/** "discount" and "credit" (paid before, taken off the package) are negative. "minimum" tops a small bill up to what is worth sending through the gateway. None of them buys anything. */
export type BillLine = { code: BillItem | "minimum" | "discount" | "credit"; quantity: number; unitAmount: number };
/** Whether an order still buys exactly what a bill asks for. */
export const sameLines = (a: readonly BillLine[], b: readonly BillLine[]): boolean =>
  a.length === b.length && a.every((line, index) => line.code === b[index]?.code && line.quantity === b[index]?.quantity && line.unitAmount === b[index]?.unitAmount);
export type Bill = { lines: BillLine[]; totalAmount: number; currency: Currency };

/** Polar keeps 5% and 50 cents of every payment, so one photo on its own would cost us money. Nyecan has no such fee, but takes nothing below Rp1.000. */
export const MINIMUM_BILL: Record<Currency, number> = { IDR: 1_000, USD: 200, MYR: 800, INR: 18_000, KRW: 2_600, EUR: 200 };

/** Where the prices of each region are kept. */
export const PRICE_COLUMNS = { id: "amountIdr", my: "myr", in: "inr", kr: "krw", eu: "eur", mid: "usdMid", high: "usdHigh" } as const satisfies Record<Region, string>;
export type PriceRow = Record<(typeof PRICE_COLUMNS)[Region], number>;

export function pricesIn(region: Region, rows: Readonly<Record<BillItem, PriceRow>>): Prices {
  const amounts = Object.fromEntries(BILL_ITEMS.map((code) => [code, rows[code][PRICE_COLUMNS[region]]])) as Record<BillItem, number>;
  return { ...amounts, currency: currencyOf(region) };
}

/** What an owner switches on; the other items follow from what is on the page. */
export const EXTRAS = ["bundle", "checkin", "album", "recipients", "unbranded"] as const;
export type Extra = (typeof EXTRAS)[number];
/** Check-in, the album and the package are for events; only a card carries our name (T-133). */
const EXTRAS_OF: Record<PageKind, readonly Extra[]> = { invitation: ["bundle", "checkin", "album", "recipients"], card: ["recipients", "unbranded"] };
export const extrasOf = (kind: PageKind): readonly Extra[] => EXTRAS_OF[kind];

/** T-133: all that "bundle" buys for one invitation. A domain is bought from somebody else and stays apart. */
export const BUNDLED: readonly BillItem[] = ["invitation", "photo", "music", "theme", "theme3d", "recipients", "checkin", "album", "video"];
const PLENTY = 1_000_000;
/** What someone with the package has: enough of everything in it. */
export const unpackBundle = (covered: Items): Items => (covered.bundle ? { ...covered, ...Object.fromEntries(BUNDLED.map((code) => [code, PLENTY])) } : covered);

export const INCLUDED_RECIPIENTS = 300;
/** T-109, T-133: the first photos of every page come with it. */
export const INCLUDED_PHOTOS = 15;
/** Of this many photos on a page, the ones on the bill. */
export const chargedPhotos = (photos: number): number => Math.max(0, photos - INCLUDED_PHOTOS);
/** Not a plan limit: it keeps one page from filling the storage. */
export const MAX_PHOTOS = 200;

export const isBillItem = (value: string): value is BillItem => (BILL_ITEMS as readonly string[]).includes(value);

type Photo = { id: number; kind: "cover" | "person" | "gallery" };
const PHOTO_ORDER = { cover: 0, person: 1, gallery: 2 } as const;

/** A drawn card (T-103) has no cover: its pictures lie on the canvas, and are counted there. */
export const photosIn = <P extends Photo>(format: PageFormat, photos: readonly P[]): readonly P[] => (format === "canvas" ? photos.filter(({ kind }) => kind === "gallery") : photos);

/** The photos guests can see, the most important first; a switched-off gallery costs nothing. */
export function billablePhotos<P extends Photo>(photos: readonly P[], hiddenParts: readonly HideablePart[]): P[] {
  return photos.filter(({ kind }) => kind !== "gallery" || !hiddenParts.includes("gallery")).toSorted((a, b) => PHOTO_ORDER[a.kind] - PHOTO_ORDER[b.kind] || a.id - b.id);
}

export type PageUse = { kind: PageKind; photos: number; hasMusic: boolean; hasVideo: boolean; hasDomain: boolean; tier: TemplateTier; theme: PageTheme; recipients: number; extras: readonly Extra[] };

/** T-141: a theme in 3D is a premium one and something on top, so who already paid for a premium theme pays the difference. */
export const themeItems = ({ tier, theme }: { tier: TemplateTier; theme: PageTheme }) => ({ theme: tier === "free" ? 0 : 1, theme3d: tier === "free" || !is3D(theme) ? 0 : 1 });
/** What a look adds to the price of a page. */
export function themePrice(look: { tier: TemplateTier; theme: PageTheme }, prices: Prices): number {
  const { theme, theme3d } = themeItems(look);
  return theme * prices.theme + theme3d * prices.theme3d;
}

export function usageOf(page: PageUse): Items {
  return {
    [page.kind]: 1,
    photo: chargedPhotos(page.photos),
    music: page.hasMusic ? 1 : 0,
    ...themeItems(page),
    recipients: page.recipients > INCLUDED_RECIPIENTS || page.extras.includes("recipients") ? 1 : 0,
    checkin: page.kind === "invitation" && page.extras.includes("checkin") ? 1 : 0,
    album: page.kind === "invitation" && page.extras.includes("album") ? 1 : 0,
    video: page.hasVideo ? 1 : 0,
    domain: page.hasDomain ? 1 : 0,
    unbranded: page.kind === "card" && page.extras.includes("unbranded") ? 1 : 0,
  };
}

/** What is used beyond what has been paid. */
export function shortfall(usage: Items, covered: Items): Items {
  return Object.fromEntries(BILL_ITEMS.map((code) => [code, (usage[code] ?? 0) - (covered[code] ?? 0)] as const).filter(([, missing]) => missing > 0));
}

/** What a discount takes off one piece. Rounded down per piece, so a crossed-out price list and the bill always agree. */
export const reduction = (amount: number, percent: number): number => Math.floor((amount * percent) / 100);

const sumOf = (lines: readonly BillLine[]): number => lines.reduce((total, { quantity, unitAmount }) => total + quantity * unitAmount, 0);
/** What the same things cost without the discount. What was paid before is no discount. */
export const normalTotal = (lines: readonly BillLine[]): number => sumOf(lines.filter(({ code }) => code !== "discount" && code !== "minimum"));

/** `paidBefore` comes off the package, so nobody pays twice for what is in it. */
export function billFor(usage: Items, covered: Items, prices: Prices, percentOff = 0, paidBefore = 0): Bill {
  const missing = shortfall(usage, covered);
  const lines: BillLine[] = BILL_ITEMS.flatMap((code) => {
    const quantity = missing[code] ?? 0;
    return quantity > 0 && prices[code] > 0 ? [{ code, quantity, unitAmount: prices[code] }] : [];
  });
  const off = lines.reduce((total, { quantity, unitAmount }) => total + quantity * reduction(unitAmount, percentOff), 0);
  if (off > 0) lines.push({ code: "discount", quantity: 1, unitAmount: -off });
  const credit = missing.bundle ? Math.min(paidBefore, prices.bundle - reduction(prices.bundle, percentOff)) : 0;
  if (credit > 0) lines.push({ code: "credit", quantity: 1, unitAmount: -credit });
  const sum = sumOf(lines);
  const topUp = lines.length === 0 ? 0 : Math.max(0, MINIMUM_BILL[prices.currency] - sum);
  if (topUp > 0) lines.push({ code: "minimum", quantity: 1, unitAmount: topUp });
  return { lines, totalAmount: sum + topUp, currency: prices.currency };
}

/** T-133: the package when the owner chose it, and also when buying everything apart would cost more. A package without a price is not for sale. */
export function pageBill({ usage, covered, prices, percentOff, paidBefore, wantsBundle }: { usage: Items; covered: Items; prices: Prices; percentOff?: number | undefined; paidBefore: number; wantsBundle: boolean }): Bill {
  const apart = billFor(usage, covered, prices, percentOff);
  if (!usage.invitation || covered.bundle || prices.bundle === 0) return apart;
  const rest = Object.fromEntries(Object.entries(usage).filter(([code]) => !BUNDLED.includes(code as BillItem)));
  const packed = billFor({ ...rest, bundle: 1 }, covered, prices, percentOff, paidBefore);
  return wantsBundle || packed.totalAmount < apart.totalAmount ? packed : apart;
}

/** What an order brought in for things the package holds: its amount without the share of a domain. */
export function paidTowardsBundle({ amount, items }: { amount: number; items: readonly BillLine[] }): number {
  const bought = items.filter(({ code }) => code !== "discount" && code !== "credit" && code !== "minimum");
  const all = sumOf(bought);
  return all === 0 ? amount : Math.floor((amount * sumOf(bought.filter(({ code }) => code !== "domain"))) / all);
}

export function addItems(...all: readonly Items[]): Items {
  const sum: Items = {};
  for (const items of all) for (const code of BILL_ITEMS) if (items[code]) sum[code] = (sum[code] ?? 0) + items[code];
  return sum;
}

export const itemsOf = (lines: readonly BillLine[]): Items => addItems(...lines.map(({ code, quantity }) => ({ [code]: quantity })));

/** Paid for, or free of charge right now. */
export const isPaidFor = (code: BillItem, covered: Items, prices: Prices): boolean => prices[code] === 0 || (covered[code] ?? 0) > 0;

/** How many photos guests may see: those that come with the page, and those paid for. */
export const photosAllowed = (covered: Items, prices: Prices): number => (prices.photo === 0 ? Infinity : INCLUDED_PHOTOS + (covered.photo ?? 0));

/** Guests of a published page only see what was paid for; the rest appears once its bill is settled. */
export function paidPhotos<P extends Photo>(photos: readonly P[], hiddenParts: readonly HideablePart[], allowed: number): P[] {
  return billablePhotos(photos, hiddenParts).slice(0, allowed);
}

export type LegacyPlan = { maxPhotos: number; hasMusic: boolean; hasCheckin: boolean };

/** What an order for one of the plans sold before T-033 bought. */
export const itemsOfPlan = (kind: PageKind, plan: LegacyPlan): Items => ({ [kind]: 1, photo: plan.maxPhotos, music: plan.hasMusic ? 1 : 0, theme: 1, theme3d: 1, recipients: 1, checkin: plan.hasCheckin ? 1 : 0, ...(kind === "card" ? { unbranded: 1 } : {}) });

export type PriceBounds = { min: number; max: number };

const priceAllowed = (amount: number, { min, max }: PriceBounds): boolean => amount >= min && amount <= max;

/** Free in every region or in none: what guests may see is decided by the owner's payment, not by the country it is read from. */
export function priceRowAllowed(row: PriceRow, bounds: Record<Currency, PriceBounds>): boolean {
  return REGIONS.every((region) => row[PRICE_COLUMNS[region]] === 0) || REGIONS.every((region) => priceAllowed(row[PRICE_COLUMNS[region]], bounds[currencyOf(region)]));
}

/** INV-7982ADAE7F8D4CC9: the random part of the order number, so it tells nobody when someone paid or how much we sell. The running number stays in our own books. */
export const receiptNumber = (orderId: string): string => `INV-${orderId.replace(/^[A-Z]+-/, "")}`;
