import { and, asc, eq, isNotNull, like, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, recipients, rsvps } from "../../db/schema";

export type DeskGuest = {
  id: number;
  name: string;
  code: string;
  groupLabel: string | null;
  paxQuota: number | null;
  rsvpPax: number | null;
  checkedInAt: string | null;
  checkedInPax: number | null;
};

const guestColumns = {
  id: recipients.id,
  name: recipients.name,
  code: recipients.code,
  groupLabel: recipients.groupLabel,
  paxQuota: recipients.paxQuota,
  rsvpPax: rsvps.pax,
  checkedInAt: recipients.checkedInAt,
  checkedInPax: recipients.checkedInPax,
};

export async function setCheckinPin(db: Db, pageId: number, pinHash: string | null, now: string): Promise<void> {
  await db.update(pages).set({ checkinPinHash: pinHash, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function findDeskGuest(db: Db, pageId: number, code: string): Promise<DeskGuest | undefined> {
  return db
    .select(guestColumns)
    .from(recipients)
    .leftJoin(rsvps, eq(rsvps.recipientId, recipients.id))
    .where(and(eq(recipients.pageId, pageId), eq(recipients.code, code)))
    .get();
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Name or code search for the desk; at most 20 rows so a short query stays fast. */
export async function searchDeskGuests(db: Db, pageId: number, query: string): Promise<DeskGuest[]> {
  const pattern = `%${escapeLike(query)}%`;
  return db
    .select(guestColumns)
    .from(recipients)
    .leftJoin(rsvps, eq(rsvps.recipientId, recipients.id))
    .where(and(eq(recipients.pageId, pageId), or(sql`${recipients.name} LIKE ${pattern} ESCAPE '\\'`, like(recipients.code, query.toUpperCase()))))
    .orderBy(asc(recipients.name))
    .limit(20)
    .all();
}

export async function listCheckedIn(db: Db, pageId: number): Promise<DeskGuest[]> {
  return db
    .select(guestColumns)
    .from(recipients)
    .leftJoin(rsvps, eq(rsvps.recipientId, recipients.id))
    .where(and(eq(recipients.pageId, pageId), isNotNull(recipients.checkedInAt)))
    .orderBy(asc(recipients.checkedInAt))
    .all();
}

export async function checkInGuest(db: Db, pageId: number, recipientId: number, pax: number, now: string): Promise<void> {
  await db
    .update(recipients)
    .set({ checkedInAt: now, checkedInPax: pax })
    .where(and(eq(recipients.id, recipientId), eq(recipients.pageId, pageId)));
}

export async function undoCheckIn(db: Db, pageId: number, recipientId: number): Promise<void> {
  await db
    .update(recipients)
    .set({ checkedInAt: null, checkedInPax: null })
    .where(and(eq(recipients.id, recipientId), eq(recipients.pageId, pageId)));
}

export type CheckinSummary = { guests: number; arrived: number; arrivedPax: number };

export function summarize(total: number, arrived: DeskGuest[]): CheckinSummary {
  return { guests: total, arrived: arrived.length, arrivedPax: arrived.reduce((sum, guest) => sum + (guest.checkedInPax ?? 0), 0) };
}
