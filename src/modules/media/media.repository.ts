import { and, asc, count, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { media, musicTracks, pagePeople, pages, type MediaKind } from "../../db/schema";
import type { ImageMime } from "../../domain/image-sniff";
import { pageVideo, type VideoRow } from "../videos/videos.repository";

export type MediaRow = Pick<typeof media.$inferSelect, "id" | "kind" | "personId" | "storageKey">;
export type TrackRow = Pick<typeof musicTracks.$inferSelect, "id" | "title" | "artist" | "storageKey">;

export async function listPageMedia(db: Db, pageId: number): Promise<MediaRow[]> {
  return db
    .select({ id: media.id, kind: media.kind, personId: media.personId, storageKey: media.storageKey })
    .from(media)
    .where(eq(media.pageId, pageId))
    .orderBy(asc(media.id));
}

export async function countPhotos(db: Db, pageId: number): Promise<number> {
  const row = await db.select({ n: count() }).from(media).where(eq(media.pageId, pageId)).get();
  return row?.n ?? 0;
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

/** The library, with the page's own song first. */
export async function listActiveTracks(db: Db, pageId: number): Promise<(TrackRow & { isOwn: boolean })[]> {
  return db
    .select({ id: musicTracks.id, title: musicTracks.title, artist: musicTracks.artist, storageKey: musicTracks.storageKey, isOwn: sql<boolean>`${musicTracks.pageId} is not null`.mapWith(Boolean) })
    .from(musicTracks)
    .where(and(eq(musicTracks.isActive, true), or(isNull(musicTracks.pageId), eq(musicTracks.pageId, pageId))))
    .orderBy(asc(isNull(musicTracks.pageId)), asc(musicTracks.title));
}

export async function findTrack(db: Db, trackId: number, pageId: number): Promise<TrackRow | undefined> {
  return db
    .select({ id: musicTracks.id, title: musicTracks.title, artist: musicTracks.artist, storageKey: musicTracks.storageKey })
    .from(musicTracks)
    .where(and(eq(musicTracks.id, trackId), eq(musicTracks.isActive, true), or(isNull(musicTracks.pageId), eq(musicTracks.pageId, pageId))))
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

/** T-120: the owner's own song takes the place of the one before and plays right away. Gives back the file that is no longer needed. */
export async function saveOwnTrack(db: Db, pageId: number, track: { title: string; storageKey: string; bytes: number }, now: string): Promise<string[]> {
  const before = await ownTrackKeys(db, pageId);
  const [, added] = await db.batch([
    db.delete(musicTracks).where(eq(musicTracks.pageId, pageId)),
    db.insert(musicTracks).values({ ...track, artist: "", license: "owner", pageId, createdAt: now }).returning({ id: musicTracks.id }),
  ]);
  await setPageMusic(db, pageId, added[0]?.id ?? null, now);
  return before;
}

const ownTrackKeys = async (db: Db, pageId: number): Promise<string[]> => (await db.select({ storageKey: musicTracks.storageKey }).from(musicTracks).where(eq(musicTracks.pageId, pageId))).map(({ storageKey }) => storageKey);

export async function deleteOwnTrack(db: Db, pageId: number): Promise<string[]> {
  const keys = await ownTrackKeys(db, pageId);
  await db.delete(musicTracks).where(eq(musicTracks.pageId, pageId));
  return keys;
}

export type PageMedia = { photos: MediaRow[]; music: TrackRow | null; /** T-113: the uploaded one, not the link to YouTube. */ video: VideoRow | null };

export async function loadPageMedia(db: Db, page: { id: number; musicTrackId: number | null }): Promise<PageMedia> {
  const [photos, music, video] = await Promise.all([
    listPageMedia(db, page.id),
    page.musicTrackId === null ? Promise.resolve(undefined) : findTrack(db, page.musicTrackId, page.id),
    pageVideo(db, page.id),
  ]);
  return { photos, music: music ?? null, video };
}
