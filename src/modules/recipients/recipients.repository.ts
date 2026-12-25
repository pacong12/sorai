import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pageEvents, pagePeople, recipientEvents, recipients, rsvps } from "../../db/schema";
import type { ListedRecipient, ParsedRecipient } from "../../domain/recipient-import";
import { generateRecipientCode } from "../../domain/recipient-code";

export type RecipientRow = typeof recipients.$inferSelect;
export type RecipientWithRsvp = RecipientRow & { attendance: string | null; pax: number | null; foodNote: string | null; eventIds: number[] };

export type PersonName = Pick<typeof pagePeople.$inferSelect, "role" | "fullName">;

/** The names that sign the message to a guest, in the order of the page. */
export function listPersonNames(db: Db, pageId: number): Promise<PersonName[]> {
  return db.select({ role: pagePeople.role, fullName: pagePeople.fullName }).from(pagePeople).where(eq(pagePeople.pageId, pageId)).orderBy(asc(pagePeople.sortOrder), asc(pagePeople.id));
}

export async function listRecipients(db: Db, pageId: number): Promise<RecipientWithRsvp[]> {
  const [rows, invitations] = await db.batch([
    db
      .select({ recipient: recipients, attendance: rsvps.attendance, pax: rsvps.pax, foodNote: rsvps.foodNote })
      .from(recipients)
      .leftJoin(rsvps, eq(rsvps.recipientId, recipients.id))
      .where(eq(recipients.pageId, pageId))
      .orderBy(asc(recipients.name)),
    db
      .select({ recipientId: recipientEvents.recipientId, eventId: recipientEvents.eventId })
      .from(recipientEvents)
      .innerJoin(pageEvents, eq(pageEvents.id, recipientEvents.eventId))
      .where(eq(pageEvents.pageId, pageId))
      .orderBy(asc(recipientEvents.eventId)),
  ]);
  const eventIds = new Map<number, number[]>();
  for (const { recipientId, eventId } of invitations) eventIds.set(recipientId, [...(eventIds.get(recipientId) ?? []), eventId]);
  return rows.map(({ recipient, ...rsvp }) => ({ ...recipient, ...rsvp, eventIds: eventIds.get(recipient.id) ?? [] }));
}

/** Inserts all rows atomically; codes are random so a collision only fails the batch, which the caller may retry. */
export async function addRecipients(db: Db, pageId: number, list: ParsedRecipient[], eventIds: readonly number[], now: string): Promise<void> {
  const rows = list.map((item) => ({ pageId, name: item.name, phone: item.phone, code: generateRecipientCode(), createdAt: now }));
  const [first, ...rest] = rows.map((row) => db.insert(recipients).values(row));
  if (!first) return;
  if (eventIds.length === 0) {
    await db.batch([first, ...rest]);
    return;
  }
  // The codes travel as one JSON parameter: D1 allows 100 bound values per statement.
  const codes = JSON.stringify(rows.map((row) => row.code));
  const invite = db.insert(recipientEvents).select(
    db
      .select({ recipientId: recipients.id, eventId: pageEvents.id })
      .from(recipients)
      .innerJoin(pageEvents, eq(pageEvents.pageId, recipients.pageId))
      .where(and(eq(recipients.pageId, pageId), sql`${recipients.code} IN (SELECT value FROM json_each(${codes}))`, inArray(pageEvents.id, [...eventIds]))),
  );
  await db.batch([first, ...rest, invite]);
}

/** true when every id is a private event of this page. */
export async function arePrivateEvents(db: Db, pageId: number, eventIds: readonly number[]): Promise<boolean> {
  if (eventIds.length === 0) return true;
  const row = await db
    .select({ n: count() })
    .from(pageEvents)
    .where(and(eq(pageEvents.pageId, pageId), eq(pageEvents.isPrivate, true), inArray(pageEvents.id, [...eventIds])))
    .get();
  return row?.n === new Set(eventIds).size;
}

export type RecipientValues = { name: string; phone: string | null; eventIds: readonly number[] };

/** The code stays, so links that were already sent keep working under the new name. */
export async function updateRecipient(db: Db, recipientId: number, { name, phone, eventIds }: RecipientValues): Promise<void> {
  const update = db.update(recipients).set({ name, phone }).where(eq(recipients.id, recipientId));
  const clear = db.delete(recipientEvents).where(eq(recipientEvents.recipientId, recipientId));
  if (eventIds.length === 0) await db.batch([update, clear]);
  else await db.batch([update, clear, db.insert(recipientEvents).values([...new Set(eventIds)].map((eventId) => ({ recipientId, eventId })))]);
}

export async function invitedEventIds(db: Db, recipientId: number): Promise<number[]> {
  const rows = await db.select({ eventId: recipientEvents.eventId }).from(recipientEvents).where(eq(recipientEvents.recipientId, recipientId));
  return rows.map((row) => row.eventId);
}

export async function deleteRecipient(db: Db, pageId: number, recipientId: number): Promise<void> {
  await db.delete(recipients).where(and(eq(recipients.id, recipientId), eq(recipients.pageId, pageId)));
}

export async function findRecipientByCode(db: Db, pageId: number, code: string): Promise<RecipientRow | undefined> {
  return db
    .select()
    .from(recipients)
    .where(and(eq(recipients.pageId, pageId), eq(recipients.code, code)))
    .get();
}

export function listNamesAndPhones(db: Db, pageId: number): Promise<ListedRecipient[]> {
  return db.select({ id: recipients.id, name: recipients.name, phone: recipients.phone }).from(recipients).where(eq(recipients.pageId, pageId));
}

export async function addPhones(db: Db, pageId: number, numbers: readonly { id: number; phone: string }[]): Promise<void> {
  const [first, ...rest] = numbers.map(({ id, phone }) => db.update(recipients).set({ phone }).where(and(eq(recipients.id, id), eq(recipients.pageId, pageId))));
  if (first) await db.batch([first, ...rest]);
}

export async function countRecipients(db: Db, pageId: number): Promise<number> {
  const row = await db.select({ n: count() }).from(recipients).where(eq(recipients.pageId, pageId)).get();
  return row?.n ?? 0;
}

export async function findRecipient(db: Db, pageId: number, recipientId: number): Promise<RecipientRow | undefined> {
  return db
    .select()
    .from(recipients)
    .where(and(eq(recipients.id, recipientId), eq(recipients.pageId, pageId)))
    .get();
}

/** F-27: the latest time the owner opened WhatsApp for this recipient. */
export async function markSent(db: Db, recipientId: number, now: string): Promise<void> {
  await db.update(recipients).set({ sentAt: now }).where(eq(recipients.id, recipientId));
}

/** F-27: the first time the personal link was opened; later visits keep it. */
export async function markOpened(db: Db, recipientId: number, now: string): Promise<void> {
  await db
    .update(recipients)
    .set({ openedAt: now })
    .where(and(eq(recipients.id, recipientId), isNull(recipients.openedAt)));
}
