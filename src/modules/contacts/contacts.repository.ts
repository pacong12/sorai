import { and, asc, desc, eq, gt, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { contacts, emails, orders, pageEvents, pageMembers, pages, user } from "../../db/schema";
import { daysOfYear } from "../../domain/birthday";
import type { Occasion } from "../../domain/occasions";
import { MORNING_MS, queueEmail } from "../notifications/notifications.repository";

const DAY_MS = 86_400_000;
const JAKARTA_MS = 7 * 3_600_000;
const DRAFT_AFTER_DAYS = 2;
/** An older draft was left on purpose. */
const DRAFT_UNTIL_DAYS = 14;
const AGAIN_DAYS = 30;
/** A run that was missed is made up for within this many days. */
const CATCH_UP_DAYS = 2;
const QUEUED_PER_RUN = 100;
/** Occasions that come back every year. */
const YEARLY: Occasion[] = ["wedding", "anniversary", "birthday"];

export type ContactRow = typeof contacts.$inferSelect;
export type ContactChoice = { wantsNews: boolean; /** Digits for wa.me; null = no messages, and then we do not keep the number. */ whatsapp: string | null; birthday: string | null };

export const findContact = (db: Db, userId: string): Promise<ContactRow | undefined> => db.select().from(contacts).where(eq(contacts.userId, userId)).get();

/** Keeps the day someone first said yes; a no removes it together with what it allowed. */
export async function saveContact(db: Db, userId: string, { wantsNews, whatsapp, birthday }: ContactChoice, now: string): Promise<void> {
  const before = await findContact(db, userId);
  const values = {
    newsSince: wantsNews ? (before?.newsSince ?? now) : null,
    whatsapp,
    whatsappSince: whatsapp ? (before?.whatsappSince ?? now) : null,
    birthday,
    updatedAt: now,
  };
  await db
    .insert(contacts)
    .values({ userId, stopToken: crypto.randomUUID(), ...values })
    .onConflictDoUpdate({ target: contacts.userId, set: values });
}

/** From the link in an email, so without signing in. */
export async function stopNews(db: Db, stopToken: string, now: string): Promise<void> {
  await db.update(contacts).set({ newsSince: null, updatedAt: now }).where(eq(contacts.stopToken, stopToken));
}

/** Everyone who said yes to email or WhatsApp, and only by the way they said yes to. */
export async function listContacts(db: Db) {
  const pagesOf = sql<number>`(SELECT COUNT(*) FROM ${pageMembers} WHERE ${pageMembers.userId} = ${user.id} AND ${pageMembers.role} = 'owner')`;
  const paidOf = sql<number>`(SELECT COUNT(*) FROM ${orders} WHERE ${orders.userId} = ${user.id} AND ${orders.status} = 'paid')`;
  const rows = await db
    .select({ userId: user.id, name: user.name, email: user.email, locale: user.locale, newsSince: contacts.newsSince, whatsapp: contacts.whatsapp, whatsappSince: contacts.whatsappSince, birthday: contacts.birthday, pages: pagesOf, paid: paidOf })
    .from(contacts)
    .innerJoin(user, eq(user.id, contacts.userId))
    .where(and(eq(user.platformRole, "customer"), or(isNotNull(contacts.newsSince), isNotNull(contacts.whatsapp))))
    .orderBy(desc(contacts.updatedAt))
    .all();
  return rows.map(({ email, ...row }) => ({ ...row, email: row.newsSince ? email : null }));
}
export type Contact = Awaited<ReturnType<typeof listContacts>>[number];

/** T-089: reminders for people who asked for them, at most once for each thing. Runs once a day. */
export async function queueReminders(db: Db, now: string): Promise<void> {
  const at = (days: number) => new Date(Date.parse(now) + days * DAY_MS).toISOString();
  const jakartaDay = (days: number) => new Date(Date.parse(now) + JAKARTA_MS + days * DAY_MS).toISOString().slice(0, 10);
  const morning = new Date(Date.parse(now) + MORNING_MS).toISOString();
  const wantsNews = and(isNotNull(contacts.newsSince), eq(user.emailVerified, true), eq(user.platformRole, "customer"));
  const notQueued = (key: ReturnType<typeof sql<string>>) => sql`NOT EXISTS (SELECT 1 FROM ${emails} WHERE ${emails.dedupeKey} = ${key})`;
  const owned = () =>
    db
      .select({ pageId: pages.id, userId: user.id })
      .from(pages)
      .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner")))
      .innerJoin(user, eq(user.id, pageMembers.userId))
      .innerJoin(contacts, eq(contacts.userId, user.id))
      .$dynamic();

  const draftKey = sql<string>`'draft:' || ${pages.id}`;
  const drafts = await owned()
    .where(and(wantsNews, eq(pages.status, "draft"), lt(pages.updatedAt, at(-DRAFT_AFTER_DAYS)), gt(pages.updatedAt, at(-DRAFT_UNTIL_DAYS)), notQueued(draftKey)))
    .orderBy(asc(pages.updatedAt))
    .limit(QUEUED_PER_RUN)
    .all();
  for (const draft of drafts) await queueEmail(db, { kind: "draft", dedupeKey: `draft:${draft.pageId}`, ...draft }, morning);

  const next = jakartaDay(AGAIN_DAYS);
  const againKey = sql<string>`'again:' || ${pages.id} || ':' || ${next.slice(0, 4)}`;
  const firstDay = sql<string>`(SELECT MIN(${pageEvents.startsAt}) FROM ${pageEvents} WHERE ${pageEvents.pageId} = ${pages.id})`;
  const again = await owned()
    .where(
      and(
        wantsNews,
        inArray(pages.occasion, YEARLY),
        inArray(pages.status, ["published", "archived"]),
        inArray(sql`substr(${firstDay}, 6, 5)`, daysOfYear(jakartaDay(AGAIN_DAYS - CATCH_UP_DAYS), next)),
        // The celebration itself is not its own anniversary.
        lt(firstDay, jakartaDay(0)),
        notQueued(againKey),
      ),
    )
    .limit(QUEUED_PER_RUN)
    .all();
  for (const page of again) await queueEmail(db, { kind: "again", dedupeKey: `again:${page.pageId}:${next.slice(0, 4)}`, ...page }, morning);

  const today = jakartaDay(0);
  const birthdayKey = sql<string>`'birthday:' || ${user.id} || ':' || ${today.slice(0, 4)}`;
  const greeted = await db
    .select({ userId: user.id })
    .from(contacts)
    .innerJoin(user, eq(user.id, contacts.userId))
    .where(and(wantsNews, inArray(contacts.birthday, daysOfYear(today, today)), notQueued(birthdayKey)))
    .limit(QUEUED_PER_RUN)
    .all();
  for (const { userId } of greeted) await queueEmail(db, { kind: "birthday", dedupeKey: `birthday:${userId}:${today.slice(0, 4)}`, userId }, morning);
}
