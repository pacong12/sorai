import { and, count, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { media, orders, pages, plans, prices, recipients, templates } from "../../db/schema";
import { addItems, type Bill, billablePhotos, billFor, BILL_ITEMS, type Extra, type Items, itemsOf, itemsOfPlan, paidPhotos, isPaidFor, type Prices, shortfall, usageOf } from "../../domain/billing";
import type { PageMedia } from "../media/media.repository";
import type { PageRow } from "../pages/pages.repository";

type BilledPage = Pick<PageRow, "id" | "kind" | "templateId" | "musicTrackId" | "hiddenParts" | "extras" | "grantedItems">;

function pricesFrom(rows: readonly { code: string; amountIdr: number }[]): Prices {
  const byCode = new Map(rows.map(({ code, amountIdr }) => [code, amountIdr]));
  const missing = BILL_ITEMS.find((code) => !byCode.has(code));
  // Giving things away because a row is missing would be worse than stopping.
  if (missing) throw new Error(`no price for ${missing}`);
  return Object.fromEntries(BILL_ITEMS.map((code) => [code, byCode.get(code) ?? 0])) as Prices;
}

export async function loadPrices(db: Db): Promise<Prices> {
  return pricesFrom(await db.select({ code: prices.code, amountIdr: prices.amountIdr }).from(prices).all());
}

/** Prices, and what the page has: earlier rights plus every paid order. Added up from the orders, so no payment can count twice. */
export async function loadCoverage(db: Db, page: BilledPage): Promise<{ prices: Prices; covered: Items }> {
  const [priceRows, paid] = await db.batch([
    db.select({ code: prices.code, amountIdr: prices.amountIdr }).from(prices),
    db
      .select({ items: orders.items, maxPhotos: plans.maxPhotos, hasMusic: plans.hasMusic, hasCheckin: plans.hasCheckin })
      .from(orders)
      .innerJoin(plans, eq(plans.id, orders.planId))
      .where(and(eq(orders.pageId, page.id), eq(orders.status, "paid"))),
  ]);
  const granted: Items = { ...page.grantedItems };
  for (const plan of paid.filter(({ items }) => items.length === 0)) {
    const bought = itemsOfPlan(page.kind, plan);
    for (const code of BILL_ITEMS) granted[code] = Math.max(granted[code] ?? 0, bought[code] ?? 0);
  }
  return { prices: pricesFrom(priceRows), covered: addItems(granted, ...paid.map(({ items }) => itemsOf(items))) };
}

export type PageBill = Bill & { prices: Prices; covered: Items; usage: Items };

/** What the page still has to pay for, from what is on it right now. */
export async function loadBill(db: Db, page: BilledPage): Promise<PageBill> {
  const [coverage, [photos, template, guests]] = await Promise.all([
    loadCoverage(db, page),
    db.batch([
      db.select({ id: media.id, kind: media.kind }).from(media).where(eq(media.pageId, page.id)),
      db.select({ tier: templates.tier }).from(templates).where(eq(templates.id, page.templateId)),
      db.select({ n: count() }).from(recipients).where(eq(recipients.pageId, page.id)),
    ]),
  ]);
  const usage = usageOf({
    kind: page.kind,
    photos: billablePhotos(photos, page.hiddenParts).length,
    hasMusic: page.musicTrackId !== null,
    tier: template[0]?.tier ?? "free",
    recipients: guests[0]?.n ?? 0,
    extras: page.extras,
  });
  return { ...coverage, usage, ...billFor(usage, coverage.covered, coverage.prices) };
}

export type PaidContent = { media: PageMedia; hasCheckin: boolean };

/** What guests may see of the page's photos, music and check-in code. */
export async function paidContent(db: Db, page: BilledPage, all: PageMedia): Promise<PaidContent> {
  const { covered, prices: now } = await loadCoverage(db, page);
  return {
    media: { photos: paidPhotos(all.photos, page.hiddenParts, covered, now), music: isPaidFor("music", covered, now) ? all.music : null },
    hasCheckin: page.extras.includes("checkin") && isPaidFor("checkin", covered, now),
  };
}

export async function checkinPaid(db: Db, page: BilledPage): Promise<boolean> {
  if (!page.extras.includes("checkin")) return false;
  const { covered, prices: now } = await loadCoverage(db, page);
  return isPaidFor("checkin", covered, now);
}

/** What was free when the page was published stays free for it, also after a price is set. */
export async function grantFreeItems(db: Db, page: BilledPage, bill: PageBill): Promise<void> {
  const free = shortfall(bill.usage, bill.covered);
  if (Object.keys(free).length === 0) return;
  await db.update(pages).set({ grantedItems: addItems(page.grantedItems, free) }).where(eq(pages.id, page.id));
}

export async function setExtras(db: Db, pageId: number, extras: Extra[], now: string): Promise<void> {
  await db.update(pages).set({ extras, updatedAt: now }).where(eq(pages.id, pageId));
}
