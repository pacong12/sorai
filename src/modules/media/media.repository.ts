import { and, asc, count, eq, inArray } from "drizzle-orm";
import type { Db } from "../../db/client";
import { media, musicTracks, pagePeople, pages, plans, type MediaKind } from "../../db/schema";
import type { ImageMime } from "../../domain/image-sniff";

export type MediaRow = Pick<typeof media.$inferSelect, "id" | "kind" | "personId" | "storageKey">;
export type TrackRow = Pick<typeof musicTracks.$inferSelect, "id" | "title" | "artist" | "storageKey">;

export async function listPageMedia(db: Db, pageId: number): Promise<MediaRow[]> {
  return db
    .select({ id: media.id, kind: media.kind, personId: media.personId, storageKey: media.storageKey })
    .from(media)
    .where(eq(media.pageId, pageId))
    .orderBy(asc(media.id));
}

/** Photos used on the page, and the photo and music allowance of its plan. */
export async function planAllowance(db: Db, pageId: number, planId: number): Promise<{ used: number; max: number; hasMusic: boolean }> {
  const [used, plan] = await db.batch([
    db.select({ n: count() }).from(media).where(eq(media.pageId, pageId)),
    db.select({ max: plans.maxPhotos, hasMusic: plans.hasMusic }).from(plans).where(eq(plans.id, planId)),
  ]);
  return { used: used[0]?.n ?? 0, max: plan[0]?.max ?? 0, hasMusic: plan[0]?.hasMusic ?? false };
}

export async function personOnPage(db: Db, pageId: number, personId: number): Promise<boolean> {
  const row = await db
    .select({ id: pagePeople.id })
    .from(pagePeople)
    .where(and(eq(pagePeople.id, personId), eq(pagePeople.pageId, pageId)))
    .get();
  return row !== undefined;
}

/** Cover and person photos are single slots: the keys they replace, so the caller can delete the old objects. */
export async function replacedSlotKeys(db: Db, pageId: number, kind: MediaKind, personId: number | null): Promise<string[]> {
  if (kind === "gallery") return [];
  const slot = kind === "person" && personId !== null ? eq(media.personId, personId) : eq(media.kind, "cover");
  const rows = await db
    .select({ storageKey: media.storageKey })
    .from(media)
    .where(and(eq(media.pageId, pageId), slot));
  return rows.map((row) => row.storageKey);
}

type NewMedia = { pageId: number; kind: MediaKind; personId: number | null; storageKey: string; mime: ImageMime; bytes: number; now: string };

export async function saveMedia(db: Db, input: NewMedia, replacedKeys: string[]): Promise<void> {
  const insert = db.insert(media).values({ ...input, createdAt: input.now });
  if (replacedKeys.length === 0) {
    await insert;
    return;
  }
  await db.batch([db.delete(media).where(inArray(media.storageKey, replacedKeys)), insert]);
}

export async function deleteMedia(db: Db, pageId: number, mediaId: number): Promise<string | null> {
  const removed = await db
    .delete(media)
    .where(and(eq(media.id, mediaId), eq(media.pageId, pageId)))
    .returning({ storageKey: media.storageKey });
  return removed[0]?.storageKey ?? null;
}

export async function personMediaKeys(db: Db, pageId: number, personId: number): Promise<string[]> {
  const rows = await db
    .select({ storageKey: media.storageKey })
    .from(media)
    .where(and(eq(media.pageId, pageId), eq(media.personId, personId)));
  return rows.map((row) => row.storageKey);
}

/** The page a stored photo belongs to, for the serving route's visibility check. */
export async function findMediaForServing(db: Db, storageKey: string) {
  return db
    .select({ mime: media.mime, pageId: media.pageId, status: pages.status })
    .from(media)
    .innerJoin(pages, eq(pages.id, media.pageId))
    .where(eq(media.storageKey, storageKey))
    .get();
}

export async function listActiveTracks(db: Db): Promise<TrackRow[]> {
  return db
    .select({ id: musicTracks.id, title: musicTracks.title, artist: musicTracks.artist, storageKey: musicTracks.storageKey })
    .from(musicTracks)
    .where(eq(musicTracks.isActive, true))
    .orderBy(asc(musicTracks.title));
}

export async function findTrack(db: Db, trackId: number): Promise<TrackRow | undefined> {
  return db
    .select({ id: musicTracks.id, title: musicTracks.title, artist: musicTracks.artist, storageKey: musicTracks.storageKey })
    .from(musicTracks)
    .where(and(eq(musicTracks.id, trackId), eq(musicTracks.isActive, true)))
    .get();
}

export async function findActiveTrackByKey(db: Db, storageKey: string): Promise<{ bytes: number } | undefined> {
  return db
    .select({ bytes: musicTracks.bytes })
    .from(musicTracks)
    .where(and(eq(musicTracks.storageKey, storageKey), eq(musicTracks.isActive, true)))
    .get();
}

export async function setPageMusic(db: Db, pageId: number, trackId: number | null, now: string): Promise<void> {
  await db.update(pages).set({ musicTrackId: trackId, updatedAt: now }).where(eq(pages.id, pageId));
}

export type PageMedia = { photos: MediaRow[]; music: TrackRow | null };

export async function loadPageMedia(db: Db, page: { id: number; musicTrackId: number | null }): Promise<PageMedia> {
  const [photos, music] = await Promise.all([
    listPageMedia(db, page.id),
    page.musicTrackId === null ? Promise.resolve(undefined) : findTrack(db, page.musicTrackId),
  ]);
  return { photos, music: music ?? null };
}
