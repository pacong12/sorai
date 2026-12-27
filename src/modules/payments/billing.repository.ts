import { and, count, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { media, orders, pageDomains, pageMembers, pages, pageVideos, plans, prices, recipients, templates, user } from "../../db/schema";
import { addItems, type Bill, type BillItem, billablePhotos, billFor, BILL_ITEMS, EVERYTHING, type Extra, type Items, itemsOf, itemsOfPlan, paidPhotos, photosAllowed, photosIn, isPaidFor, type PriceRow, type Prices, pricesIn, shortfall, usageOf } from "../../domain/billing";
import type { Discount } from "../../domain/discounts";
import { parsePlatformRole, publishesFree } from "../../domain/platform-roles";
import { BASE_REGION, type Region } from "../../domain/regions";
import { assetsOnCard } from "../design/design.repository";
import type { PageMedia } from "../media/media.repository";
import type { PageRow } from "../pages/pages.repository";

type BilledPage = Pick<PageRow, "id" | "kind" | "format" | "templateId" | "musicTrackId" | "hiddenParts" | "extras" | "grantedItems">;

const priceColumns = { code: prices.code, amountIdr: prices.amountIdr, usdMid: prices.usdMid, usdHigh: prices.usdHigh };

export type PriceTable = Record<BillItem, PriceRow>;

function tableFrom(rows: readonly (PriceRow & { code: BillItem })[]): PriceTable {
  const byCode = new Map(rows.map((row) => [row.code, row]));
  const missing = BILL_ITEMS.find((code) => !byCode.has(code));
  // Giving things away because a row is missing would be worse than stopping.
  if (missing) throw new Error(`no price for ${missing}`);
  return Object.fromEntries(rows.map(({ code, ...row }) => [code, row])) as PriceTable;
}

export async function loadPriceTable(db: Db): Promise<PriceTable> {
  return tableFrom(await db.select(priceColumns).from(prices).all());
}

export const loadPrices = async (db: Db, region: Region): Promise<Prices> => pricesIn(region, await loadPriceTable(db));

/** Prices, and what the page has: earlier rights plus every paid order, or everything for our marketing account. Added up from the orders, so no payment can count twice. */
export async function loadCoverage(db: Db, page: BilledPage, region: Region): Promise<{ prices: Prices; covered: Items }> {
  const [priceRows, paid, owners] = await db.batch([
    db.select(priceColumns).from(prices),
    db
      .select({ items: orders.items, maxPhotos: plans.maxPhotos, hasMusic: plans.hasMusic, hasCheckin: plans.hasCheckin })
      .from(orders)
      .innerJoin(plans, eq(plans.id, orders.planId))
      .where(and(eq(orders.pageId, page.id), eq(orders.status, "paid"))),
    db
      .select({ role: user.platformRole })
      .from(pageMembers)
      .innerJoin(user, eq(user.id, pageMembers.userId))
      .where(and(eq(pageMembers.pageId, page.id), eq(pageMembers.role, "owner"))),
  ]);
  const now = pricesIn(region, tableFrom(priceRows));
  if (owners.some(({ role }) => publishesFree(parsePlatformRole(role)))) return { prices: now, covered: EVERYTHING };
  const granted: Items = { ...page.grantedItems };
  for (const plan of paid.filter(({ items }) => items.length === 0)) {
    const bought = itemsOfPlan(page.kind, plan);
    for (const code of BILL_ITEMS) granted[code] = Math.max(granted[code] ?? 0, bought[code] ?? 0);
  }
  return { prices: now, covered: addItems(granted, ...paid.map(({ items }) => itemsOf(items))) };
}

export type PageBill = Bill & { prices: Prices; covered: Items; usage: Items };

/** What the page still has to pay for, from what is on it right now. Whether there is anything to pay does not depend on the discount. */
export async function loadBill(db: Db, page: BilledPage, region: Region, discount: Discount | null = null): Promise<PageBill> {
  const [coverage, drawn, [photos, template, guests, videos, own]] = await Promise.all([
    loadCoverage(db, page, region),
    page.format === "canvas" ? assetsOnCard(db, page.id) : [],
    db.batch([
      db.select({ id: media.id, kind: media.kind }).from(media).where(eq(media.pageId, page.id)),
      db.select({ tier: templates.tier }).from(templates).where(eq(templates.id, page.templateId)),
      db.select({ n: count() }).from(recipients).where(eq(recipients.pageId, page.id)),
      db.select({ key: pageVideos.storageKey }).from(pageVideos).where(and(eq(pageVideos.pageId, page.id), eq(pageVideos.isReady, true))),
      db.select({ id: pageDomains.pageId }).from(pageDomains).where(eq(pageDomains.pageId, page.id)),
    ]),
  ]);
  const usage = usageOf({
    kind: page.kind,
    photos: drawn.length + billablePhotos(photosIn(page.format, photos), page.hiddenParts).length,
    hasMusic: page.musicTrackId !== null,
    hasVideo: videos.length > 0 && !page.hiddenParts.includes("video"),
    hasDomain: own.length > 0,
    tier: template[0]?.tier ?? "free",
    recipients: guests[0]?.n ?? 0,
    extras: page.extras,
  });
  return { ...coverage, usage, ...billFor(usage, coverage.covered, coverage.prices, discount?.percent) };
}

export type PaidContent = { media: PageMedia; hasCheckin: boolean; hasAlbum: boolean; /** Which pictures of a drawn card. */ assets: ReadonlySet<string> };

/** What guests may see of the page's photos, music, video and check-in code. */
export async function paidContent(db: Db, page: BilledPage, all: PageMedia): Promise<PaidContent> {
  const [{ covered, prices: now }, drawn] = await Promise.all([loadCoverage(db, page, BASE_REGION), page.format === "canvas" ? assetsOnCard(db, page.id) : []]);
  const allowed = photosAllowed(covered, now);
  return {
    assets: new Set(drawn.slice(0, allowed)),
    // What lies on the card comes before the gallery below it.
    media: { ...all, photos: paidPhotos(photosIn(page.format, all.photos), page.hiddenParts, Math.max(0, allowed - drawn.length)), music: isPaidFor("music", covered, now) ? all.music : null, video: isPaidFor("video", covered, now) ? all.video : null },
    hasCheckin: page.extras.includes("checkin") && isPaidFor("checkin", covered, now),
    hasAlbum: page.extras.includes("album") && isPaidFor("album", covered, now),
  };
}

export async function extraPaid(db: Db, page: BilledPage, extra: Extra): Promise<boolean> {
  if (!page.extras.includes(extra)) return false;
  const { covered, prices: now } = await loadCoverage(db, page, BASE_REGION);
  return isPaidFor(extra, covered, now);
}

/** Whether guests may watch the uploaded video. */
export async function videoPaid(db: Db, page: BilledPage): Promise<boolean> {
  const { covered, prices: now } = await loadCoverage(db, page, BASE_REGION);
  return isPaidFor("video", covered, now);
}

/** Whether the page may be shown under its owner's domain. */
export async function domainPaid(db: Db, page: BilledPage): Promise<boolean> {
  const { covered, prices: now } = await loadCoverage(db, page, BASE_REGION);
  return isPaidFor("domain", covered, now);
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
