import { and, eq, inArray, isNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, recipients, rsvps, wishes } from "../../db/schema";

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

/** Deletes every recipient, RSVP and wish of the pages in one batch, and stamps when it happened. */
export async function purgeGuestData(db: Db, pageIds: number[], now: string): Promise<void> {
  if (pageIds.length === 0) return;
  await db.batch([
    db.delete(wishes).where(inArray(wishes.pageId, pageIds)),
    db.delete(rsvps).where(inArray(rsvps.pageId, pageIds)),
    db.delete(recipients).where(inArray(recipients.pageId, pageIds)),
    db.update(pages).set({ guestDataPurgedAt: now, updatedAt: now }).where(inArray(pages.id, pageIds)),
  ]);
}

export async function purgeExpiredGuestData(db: Db, now: string): Promise<number> {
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
  );
  return due.length;
}
