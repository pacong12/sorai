import { and, asc, count, desc, eq, gte, inArray, lte } from "drizzle-orm";
import type { Db } from "../../db/client";
import { guestPhotos, pages } from "../../db/schema";
import type { ImageMime } from "../../domain/image-sniff";

export type GuestPhotoRow = Pick<typeof guestPhotos.$inferSelect, "id" | "name" | "storageKey" | "mime" | "isShown" | "createdAt">;

export const albumObjectKey = (storageKey: string) => `album/${storageKey}`;

const columns = { id: guestPhotos.id, name: guestPhotos.name, storageKey: guestPhotos.storageKey, mime: guestPhotos.mime, isShown: guestPhotos.isShown, createdAt: guestPhotos.createdAt };

export async function listGuestPhotos(db: Db, pageId: number, { shownOnly = false } = {}): Promise<GuestPhotoRow[]> {
  return db
    .select(columns)
    .from(guestPhotos)
    .where(and(eq(guestPhotos.pageId, pageId), shownOnly ? eq(guestPhotos.isShown, true) : undefined))
    .orderBy(desc(guestPhotos.id));
}

/** The same in the order they came in, for the numbers of the files in a download. */
export const listForDownload = (db: Db, pageId: number): Promise<GuestPhotoRow[]> => db.select(columns).from(guestPhotos).where(eq(guestPhotos.pageId, pageId)).orderBy(asc(guestPhotos.id)).all();

export async function countGuestPhotos(db: Db, pageId: number): Promise<number> {
  return (await db.select({ n: count() }).from(guestPhotos).where(eq(guestPhotos.pageId, pageId)).get())?.n ?? 0;
}

export async function countGuestPhotosSince(db: Db, ipHash: string, since: string): Promise<number> {
  const row = await db
    .select({ n: count() })
    .from(guestPhotos)
    .where(and(eq(guestPhotos.ipHash, ipHash), gte(guestPhotos.createdAt, since)))
    .get();
  return row?.n ?? 0;
}

type NewGuestPhoto = { pageId: number; name: string; storageKey: string; mime: ImageMime; bytes: number; ipHash: string; now: string };

export async function addGuestPhoto(db: Db, { now, ...photo }: NewGuestPhoto): Promise<void> {
  await db.insert(guestPhotos).values({ ...photo, createdAt: now });
}

export async function setGuestPhotoShown(db: Db, pageId: number, photoId: number, isShown: boolean): Promise<boolean> {
  const updated = await db
    .update(guestPhotos)
    .set({ isShown })
    .where(and(eq(guestPhotos.id, photoId), eq(guestPhotos.pageId, pageId)))
    .returning({ id: guestPhotos.id });
  return updated.length === 1;
}

/** Only the photos the owner has seen: one that arrives meanwhile waits for its own turn. */
export async function showGuestPhotosUpTo(db: Db, pageId: number, lastId: number): Promise<void> {
  await db.update(guestPhotos).set({ isShown: true }).where(and(eq(guestPhotos.pageId, pageId), lte(guestPhotos.id, lastId)));
}

export async function deleteGuestPhoto(db: Db, pageId: number, photoId: number): Promise<string | null> {
  const removed = await db
    .delete(guestPhotos)
    .where(and(eq(guestPhotos.id, photoId), eq(guestPhotos.pageId, pageId)))
    .returning({ storageKey: guestPhotos.storageKey });
  return removed[0]?.storageKey ?? null;
}

export async function guestPhotoKeys(db: Db, pageIds: number[]): Promise<string[]> {
  const rows = await db.select({ storageKey: guestPhotos.storageKey }).from(guestPhotos).where(inArray(guestPhotos.pageId, pageIds));
  return rows.map((row) => row.storageKey);
}

export async function findGuestPhotoForServing(db: Db, storageKey: string) {
  return db
    .select({ mime: guestPhotos.mime, isShown: guestPhotos.isShown, pageId: guestPhotos.pageId, status: pages.status })
    .from(guestPhotos)
    .innerJoin(pages, eq(pages.id, guestPhotos.pageId))
    .where(eq(guestPhotos.storageKey, storageKey))
    .get();
}
