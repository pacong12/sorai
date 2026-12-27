import { and, count, eq, gte, inArray, isNull, lt, notExists, or } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pageMembers, pages, pageVideos } from "../../db/schema";
import { DRAFT_VIDEO_DAYS } from "../../domain/video";
import type { VideoStore } from "./video-store";

const DAY_MS = 86_400_000;
/** One run of the daily job; what is left waits for the next. */
const MAX_CLEARED = 100;

export type VideoRow = Pick<typeof pageVideos.$inferSelect, "storageKey" | "width" | "height">;
const onPage = (pageId: number) => and(eq(pageVideos.pageId, pageId), eq(pageVideos.isReady, true));

export async function pageVideo(db: Db, pageId: number): Promise<VideoRow | null> {
  const row = await db.select({ storageKey: pageVideos.storageKey, width: pageVideos.width, height: pageVideos.height }).from(pageVideos).where(onPage(pageId)).get();
  return row ?? null;
}

/** Uploads this user started in the last day, on any of their pages. */
export async function countRecentUploads(db: Db, userId: string, now: string): Promise<number> {
  const mine = db.select({ id: pageMembers.pageId }).from(pageMembers).where(eq(pageMembers.userId, userId));
  const row = await db.select({ n: count() }).from(pageVideos).where(and(inArray(pageVideos.pageId, mine), gte(pageVideos.createdAt, new Date(Date.parse(now) - DAY_MS).toISOString()))).get();
  return row?.n ?? 0;
}

export async function startVideo(db: Db, video: typeof pageVideos.$inferInsert): Promise<void> {
  await db.insert(pageVideos).values(video);
}

export async function findUpload(db: Db, pageId: number, storageKey: string): Promise<{ bytes: number } | undefined> {
  return db.select({ bytes: pageVideos.bytes }).from(pageVideos).where(and(eq(pageVideos.storageKey, storageKey), eq(pageVideos.pageId, pageId), eq(pageVideos.isReady, false))).get();
}

/** Off the page first, so that a file which cannot be deleted right now is only a leftover for the daily job. */
async function takeOff(db: Db, pageId: number): Promise<string[]> {
  const rows = await db.update(pageVideos).set({ isReady: false }).where(onPage(pageId)).returning({ key: pageVideos.storageKey });
  return rows.map(({ key }) => key);
}

async function erase(db: Db, store: VideoStore, keys: readonly string[]): Promise<number> {
  let gone = 0;
  for (const key of keys) {
    try {
      await store.delete(key);
      await db.delete(pageVideos).where(eq(pageVideos.storageKey, key));
      gone += 1;
    } catch (error) {
      console.error("A video could not be deleted yet", error);
    }
  }
  return gone;
}

/** The new video takes the place of the one before it. */
export async function finishVideo(db: Db, store: VideoStore, pageId: number, storageKey: string, now: string): Promise<void> {
  const old = await takeOff(db, pageId);
  await db.batch([db.update(pageVideos).set({ isReady: true }).where(eq(pageVideos.storageKey, storageKey)), db.update(pages).set({ updatedAt: now }).where(eq(pages.id, pageId))]);
  await erase(db, store, old);
}

export async function removeVideo(db: Db, store: VideoStore, pageId: number, now: string): Promise<boolean> {
  const old = await takeOff(db, pageId);
  if (old.length === 0) return false;
  await db.update(pages).set({ updatedAt: now }).where(eq(pages.id, pageId));
  await erase(db, store, old);
  return true;
}

/** Whose video it is, for the serving route. */
export async function findVideoPage(db: Db, storageKey: string) {
  const row = await db.select({ page: pages }).from(pageVideos).innerJoin(pages, eq(pages.id, pageVideos.pageId)).where(and(eq(pageVideos.storageKey, storageKey), eq(pageVideos.isReady, true))).get();
  return row?.page;
}

/** Uploads that never finished or were taken off, and videos on drafts left behind. */
export async function clearVideos(db: Db, store: VideoStore, now: string): Promise<number> {
  const before = (days: number) => new Date(Date.parse(now) - days * DAY_MS).toISOString();
  const paid = db.select({ id: orders.id }).from(orders).where(and(eq(orders.pageId, pages.id), eq(orders.status, "paid")));
  const rows = await db
    .select({ key: pageVideos.storageKey })
    .from(pageVideos)
    .innerJoin(pages, eq(pages.id, pageVideos.pageId))
    .where(or(and(eq(pageVideos.isReady, false), lt(pageVideos.createdAt, before(1))), and(eq(pages.status, "draft"), isNull(pages.publishedAt), lt(pages.updatedAt, before(DRAFT_VIDEO_DAYS)), notExists(paid))))
    .limit(MAX_CLEARED);
  return erase(db, store, rows.map(({ key }) => key));
}
