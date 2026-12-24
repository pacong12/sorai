import { and, asc, count, eq, isNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { plans, recipients, rsvps } from "../../db/schema";
import type { ParsedRecipient } from "../../domain/recipient-import";
import { generateRecipientCode } from "../../domain/recipient-code";

export type RecipientRow = typeof recipients.$inferSelect;
export type RecipientWithRsvp = RecipientRow & { attendance: string | null; pax: number | null };

export async function listRecipients(db: Db, pageId: number): Promise<RecipientWithRsvp[]> {
  const rows = await db
    .select({ recipient: recipients, attendance: rsvps.attendance, pax: rsvps.pax })
    .from(recipients)
    .leftJoin(rsvps, eq(rsvps.recipientId, recipients.id))
    .where(eq(recipients.pageId, pageId))
    .orderBy(asc(recipients.name));
  return rows.map((row) => ({ ...row.recipient, attendance: row.attendance, pax: row.pax }));
}

/** Inserts all rows atomically; codes are random so a collision only fails the batch, which the caller may retry. */
export async function addRecipients(db: Db, pageId: number, list: ParsedRecipient[], now: string): Promise<void> {
  const [first, ...rest] = list.map((item) =>
    db.insert(recipients).values({ pageId, name: item.name, phone: item.phone, code: generateRecipientCode(), createdAt: now }),
  );
  if (!first) return;
  await db.batch([first, ...rest]);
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

export async function countRecipients(db: Db, pageId: number): Promise<number> {
  const row = await db.select({ n: count() }).from(recipients).where(eq(recipients.pageId, pageId)).get();
  return row?.n ?? 0;
}

/** null = the plan has no recipient limit. */
export async function maxRecipientsFor(db: Db, planId: number): Promise<number | null> {
  const row = await db.select({ max: plans.maxRecipients }).from(plans).where(eq(plans.id, planId)).get();
  return row?.max ?? null;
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
