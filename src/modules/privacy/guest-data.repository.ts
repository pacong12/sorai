import { and, eq, inArray, isNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { guestPhotos, pages, recipients, rsvps, wishes } from "../../db/schema";
import { albumObjectKey, guestPhotoKeys } from "../album/album.repository";
import { guestVoiceKeys, voiceObjectKey } from "../voices/voices.repository";

const RETENTION_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;
// Bounds one cron run; the rest are picked up the next day.
const PAGES_PER_RUN = 100;

/** BR-05: archived pages keep guest names and phone numbers for 90 days, then lose them. */
export function retentionCutoff(now: string): string {
  return new Date(Date.parse(now) - RETENTION_DAYS * DAY_MS).toISOString();
}

export function guestDataPurgeDate(archivedAt: string): string {
  return new Date(Date.parse(archivedAt) + RETENTION_DAYS * DAY_MS).toISOString();
}

/** The most that R2 deletes in one call. */
const FILES_PER_CALL = 1000;

async function deleteFiles(files: R2Bucket, keys: string[]): Promise<void> {
  for (let at = 0; at < keys.length; at += FILES_PER_CALL) await files.delete(keys.slice(at, at + FILES_PER_CALL));
}

/** Deletes every recipient, RSVP, wish, recording and photo of the guests, and stamps when it happened. */
export async function purgeGuestData(db: Db, pageIds: number[], now: string, files: R2Bucket): Promise<void> {
  if (pageIds.length === 0) return;
  const [voices, photos] = await Promise.all([guestVoiceKeys(db, pageIds), guestPhotoKeys(db, pageIds)]);
  // The files first: a row without a file is retried tomorrow, a file without a row would stay forever.
  await deleteFiles(files, [...voices.map(voiceObjectKey), ...photos.map(albumObjectKey)]);
  await db.batch([
    // Their recordings go with the wishes (foreign key).
    db.delete(wishes).where(inArray(wishes.pageId, pageIds)),
    db.delete(guestPhotos).where(inArray(guestPhotos.pageId, pageIds)),
    db.delete(rsvps).where(inArray(rsvps.pageId, pageIds)),
    db.delete(recipients).where(inArray(recipients.pageId, pageIds)),
    db.update(pages).set({ sendTo: null, guestDataPurgedAt: now, updatedAt: now }).where(inArray(pages.id, pageIds)),
  ]);
}

export async function purgeExpiredGuestData(db: Db, now: string, files: R2Bucket): Promise<number> {
  const due = await db
    .select({ id: pages.id })
    .from(pages)
    .where(and(eq(pages.status, "archived"), isNull(pages.guestDataPurgedAt), lt(pages.archivedAt, retentionCutoff(now))))
    .limit(PAGES_PER_RUN)
    .all();
  await purgeGuestData(
    db,
    due.map((row) => row.id),
    now,
    files,
  );
  return due.length;
}
