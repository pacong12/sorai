import { and, asc, count, desc, eq, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { designAssets, pageDesignAssets, pageDesigns, pageMembers, pages } from "../../db/schema";
import { type CardDesign, cardSchema, type Sheet, type SheetSize } from "../../domain/design/model";
import { elementsOn, photosOn } from "../../domain/design/sheets";
import type { ImageMime } from "../../domain/image-sniff";
import { err, ok, type Result } from "../../lib/result";

/** A picture on no card at all is kept this long after it was last used. */
export const UNUSED_DAYS = 30;
const DAY_MS = 86_400_000;
/** One run of the daily job; what is left waits for the next. */
const MAX_CLEARED = 200;

export const pictureObjectKey = (key: string) => `design/${key}`;
export const assetObjectKey = (storageKey: string) => `asset/${storageKey}`;

const assetColumns = { storageKey: designAssets.storageKey, width: designAssets.width, height: designAssets.height };
export type AssetRow = { storageKey: string; width: number; height: number };

export async function loadDesign(db: Db, pageId: number): Promise<{ design: CardDesign; lockVersion: number; pictureKey: string | null } | null> {
  const row = await db.select({ design: pageDesigns.design, lockVersion: pageDesigns.lockVersion, pictureKey: pageDesigns.pictureKey }).from(pageDesigns).where(eq(pageDesigns.pageId, pageId)).get();
  // Read through the schema, so a design from before a new setting existed gets its default.
  return row ? { ...row, design: cardSchema.parse(row.design) } : null;
}

/** The drawn cards of this user, each with its first sheet to show. */
export async function listDesigns(db: Db, userId: string) {
  const rows = await db
    .select({
      id: pages.id,
      slug: pages.slug,
      occasion: pages.occasion,
      status: pages.status,
      title: pages.title,
      senderName: pages.senderName,
      publishedAt: pages.publishedAt,
      size: sql<SheetSize | null>`json_extract(${pageDesigns.design}, '$.size')`,
      sheet: sql<string | null>`json_extract(${pageDesigns.design}, '$.sheets[0]')`,
      sheets: sql<number | null>`json_array_length(${pageDesigns.design}, '$.sheets')`,
    })
    .from(pages)
    .innerJoin(pageMembers, eq(pageMembers.pageId, pages.id))
    .leftJoin(pageDesigns, eq(pageDesigns.pageId, pages.id))
    .where(and(eq(pageMembers.userId, userId), eq(pages.format, "canvas")))
    .orderBy(desc(pages.updatedAt));
  return rows.map(({ size, sheet, sheets, ...page }) => ({ ...page, sheets: sheets ?? 0, front: size && sheet ? cardSchema.parse({ version: 2, size, flow: "scroll", sheets: [JSON.parse(sheet) as Sheet] }) : null }));
}

export async function countDesigned(db: Db, pageId: number): Promise<number> {
  const saved = await loadDesign(db, pageId);
  return saved ? elementsOn(saved.design).length : 0;
}

/** Each picture on the card once, however often it lies there; the ones put on first come first. */
export async function assetsOnCard(db: Db, pageId: number): Promise<string[]> {
  const rows = await db
    .select({ storageKey: designAssets.storageKey })
    .from(pageDesignAssets)
    .innerJoin(designAssets, eq(designAssets.id, pageDesignAssets.assetId))
    .where(eq(pageDesignAssets.pageId, pageId))
    .orderBy(asc(pageDesignAssets.addedAt), asc(pageDesignAssets.assetId));
  return rows.map(({ storageKey }) => storageKey);
}

/** The pictures of this user, and those a co-owner already put on this card. */
export async function listAssets(db: Db, userId: string, pageId: number): Promise<(AssetRow & { isMine: boolean })[]> {
  const rows = await db
    .select({ ...assetColumns, userId: designAssets.userId })
    .from(designAssets)
    .where(or(eq(designAssets.userId, userId), inArray(designAssets.id, db.select({ id: pageDesignAssets.assetId }).from(pageDesignAssets).where(eq(pageDesignAssets.pageId, pageId)))))
    .orderBy(desc(designAssets.id));
  return rows.map(({ userId: owner, ...asset }) => ({ ...asset, isMine: owner === userId }));
}

/** `lockVersion` 0 = there was no design yet. Pictures that are not theirs to use are refused. */
export async function saveDesign(db: Db, input: { pageId: number; userId: string; lockVersion: number; design: CardDesign; now: string }): Promise<Result<number, "conflict" | "invalid_input">> {
  const { pageId, userId, lockVersion, design, now } = input;
  const keys = photosOn(design);
  const usable = new Set((keys.length > 0 ? await listAssets(db, userId, pageId) : []).map(({ storageKey }) => storageKey));
  if (keys.some((key) => !usable.has(key))) return err("invalid_input");
  const used = db.select({ id: designAssets.id }).from(designAssets).where(inArray(designAssets.storageKey, keys));
  // New links first and stale ones last, so a saved card never shows a picture its guests cannot fetch.
  if (keys.length > 0) await db.insert(pageDesignAssets).select(db.select({ pageId: sql<number>`${pageId}`.as("page_id"), assetId: designAssets.id, addedAt: sql<string>`${now}`.as("added_at") }).from(designAssets).where(inArray(designAssets.storageKey, keys))).onConflictDoNothing();
  const next = lockVersion + 1;
  const saved =
    lockVersion === 0
      ? await db.insert(pageDesigns).values({ pageId, design, lockVersion: next, updatedAt: now }).onConflictDoNothing().returning({ pageId: pageDesigns.pageId })
      : await db
          .update(pageDesigns)
          .set({ design, lockVersion: next, updatedAt: now })
          .where(and(eq(pageDesigns.pageId, pageId), eq(pageDesigns.lockVersion, lockVersion)))
          .returning({ pageId: pageDesigns.pageId });
  if (saved.length === 0) return err("conflict");
  const onCard = db.select({ id: pageDesignAssets.assetId }).from(pageDesignAssets).where(eq(pageDesignAssets.pageId, pageId));
  await db.batch([
    // Before the stale links go, so a picture that was just taken off starts its month now.
    db.update(designAssets).set({ lastUsedAt: now }).where(inArray(designAssets.id, onCard)),
    db.delete(pageDesignAssets).where(and(eq(pageDesignAssets.pageId, pageId), ...(keys.length > 0 ? [notInArray(pageDesignAssets.assetId, used)] : []))),
    db.update(pages).set({ updatedAt: now }).where(eq(pages.id, pageId)),
  ]);
  return ok(next);
}

export async function countAssets(db: Db, userId: string): Promise<number> {
  const row = await db.select({ n: count() }).from(designAssets).where(eq(designAssets.userId, userId)).get();
  return row?.n ?? 0;
}

export async function addAsset(db: Db, asset: AssetRow & { userId: string; mime: ImageMime; bytes: number; createdAt: string }): Promise<void> {
  await db.insert(designAssets).values({ ...asset, lastUsedAt: asset.createdAt });
}

/** A picture that lies on a card stays until it is taken off. */
export async function removeAsset(db: Db, userId: string, storageKey: string): Promise<"removed" | "asset_in_use" | "not_found"> {
  const mine = and(eq(designAssets.storageKey, storageKey), eq(designAssets.userId, userId));
  const removed = await db
    .delete(designAssets)
    .where(and(mine, notInArray(designAssets.id, db.select({ id: pageDesignAssets.assetId }).from(pageDesignAssets))))
    .returning({ id: designAssets.id });
  if (removed.length > 0) return "removed";
  return (await db.select({ id: designAssets.id }).from(designAssets).where(mine).get()) ? "asset_in_use" : "not_found";
}

/** Whose picture it is and the pages that show it, for the serving route. */
export async function findAssetForServing(db: Db, storageKey: string) {
  const asset = await db.select({ id: designAssets.id, mime: designAssets.mime, userId: designAssets.userId }).from(designAssets).where(eq(designAssets.storageKey, storageKey)).get();
  if (!asset) return undefined;
  const shownOn = await db
    .select({ id: pages.id, status: pages.status })
    .from(pageDesignAssets)
    .innerJoin(pages, eq(pages.id, pageDesignAssets.pageId))
    .where(eq(pageDesignAssets.assetId, asset.id));
  return { ...asset, shownOn };
}

/** Whose picture shows this card in link previews, once it was drawn. */
export async function findPictureKey(db: Db, pageId: number): Promise<string | null> {
  const row = await db.select({ key: pageDesigns.pictureKey }).from(pageDesigns).where(eq(pageDesigns.pageId, pageId)).get();
  return row?.key ?? null;
}

/** Returns the picture nobody needs any more. null = none until the editor sends another. */
export async function setPicture(db: Db, pageId: number, key: string | null): Promise<string | null> {
  const before = await findPictureKey(db, pageId);
  if (before === key) return null;
  await db.update(pageDesigns).set({ pictureKey: key }).where(eq(pageDesigns.pageId, pageId));
  if (!before) return null;
  const elsewhere = await db.select({ id: pageDesigns.pageId }).from(pageDesigns).where(eq(pageDesigns.pictureKey, before)).get();
  return elsewhere ? null : before;
}

/** Uploading is free, so what never made it onto a card does not stay for good. */
export async function clearUnusedAssets(db: Db, now: string, files: R2Bucket): Promise<number> {
  const before = new Date(Date.parse(now) - UNUSED_DAYS * DAY_MS).toISOString();
  const used = db.select({ id: pageDesignAssets.assetId }).from(pageDesignAssets);
  const stale = db.select({ id: designAssets.id }).from(designAssets).where(and(lt(designAssets.lastUsedAt, before), notInArray(designAssets.id, used))).limit(MAX_CLEARED);
  const gone = await db.delete(designAssets).where(inArray(designAssets.id, stale)).returning({ key: designAssets.storageKey });
  if (gone.length > 0) await files.delete(gone.map(({ key }) => assetObjectKey(key)));
  return gone.length;
}
