import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { recipients, rsvps } from "../../db/schema";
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
