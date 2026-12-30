import { and, asc, desc, eq, gt, isNotNull, isNull, lt, lte, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { emails, orders, pageMembers, pages } from "../../db/schema";
import { waitsUntil } from "../../domain/schedule";
import type { Mailer } from "../../email/mailer";
import { queueEmail, sendQueuedEmails } from "../notifications/notifications.repository";
import type { PageRow } from "../pages/pages.repository";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** The clock furthest ahead of UTC. */
const FURTHEST_ZONE_MS = 14 * HOUR_MS;
const CARDS_PER_RUN = 100;
const KEEP_ADDRESS_DAYS = 30;
/** Strangers receive these emails: few per card, and not without end per account. */
export const MAILS_PER_CARD = 3;
export const CARD_MAILS_PER_DAY = 50;
/** T-133: cards are free now, so an account that never paid gets less. */
export const FREE_CARD_MAILS_PER_DAY = 5;

const before = (now: string, ms: number) => new Date(Date.parse(now) - ms).toISOString();

export type CardMailState = "waiting" | "sent" | "failed";

/** T-097: what became of the email with the card; null when none was asked for. */
export async function cardMailState(db: Db, page: PageRow): Promise<CardMailState | null> {
  if (!page.mailedAt) return page.sendTo ? "waiting" : null;
  const email = await db.select({ status: emails.status }).from(emails).where(and(eq(emails.kind, "card"), eq(emails.pageId, page.id), eq(emails.createdAt, page.mailedAt))).orderBy(desc(emails.id)).get();
  // Settled emails are cleared after a while; the card was sent then.
  if (!email || email.status === "sent") return "sent";
  return email.status === "pending" ? "waiting" : "failed";
}

export const countCardMails = (db: Db, pageId: number) => db.$count(emails, and(eq(emails.kind, "card"), eq(emails.pageId, pageId)));

const hasPaid = async (db: Db, userId: string) => (await db.$count(orders, and(eq(orders.userId, userId), eq(orders.status, "paid")))) > 0;

/** Puts an email in the queue for every card that has opened, once per card and moment. */
export async function queueOpenedCards(db: Db, now: string): Promise<number> {
  const due = await db
    .select({ id: pages.id, opensAt: pages.opensAt, opensZone: pages.opensZone, userId: pageMembers.userId })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner")))
    .where(and(eq(pages.status, "published"), isNotNull(pages.sendTo), isNull(pages.mailedAt), lte(pages.opensAt, before(now, -FURTHEST_ZONE_MS).slice(0, 16))))
    .orderBy(asc(pages.opensAt))
    .limit(CARDS_PER_RUN)
    .all();
  let queued = 0;
  for (const card of due) {
    if (waitsUntil(card, now)) continue;
    const today = await db.$count(emails, and(eq(emails.kind, "card"), eq(emails.userId, card.userId), gt(emails.createdAt, before(now, DAY_MS))));
    if (today >= FREE_CARD_MAILS_PER_DAY && (today >= CARD_MAILS_PER_DAY || !(await hasPaid(db, card.userId)))) continue;
    await db.batch([
      queueEmail(db, { kind: "card", dedupeKey: `card:${card.id}:${now}`, userId: card.userId, pageId: card.id }, now),
      db.update(pages).set({ mailedAt: now }).where(eq(pages.id, card.id)),
    ]);
    queued += 1;
  }
  return queued;
}

/** Every minute, so the email arrives as the card opens. */
export async function sendOpenedCards(db: Db, mailer: Mailer, baseUrl: string, now: string): Promise<void> {
  if ((await queueOpenedCards(db, now)) > 0) await sendQueuedEmails(db, mailer, baseUrl, now);
}

/** The address of someone without an account is not kept once it has done its work. */
export const forgetCardAddresses = (db: Db, now: string) =>
  db.update(pages).set({ sendTo: sql`NULL` }).where(and(isNotNull(pages.sendTo), lt(pages.mailedAt, before(now, KEEP_ADDRESS_DAYS * DAY_MS))));
