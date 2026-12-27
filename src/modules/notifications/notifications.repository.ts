import { and, asc, eq, exists, gt, isNull, lt, lte, min, notExists, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { contacts, emails, orders, pageEvents, pageMembers, pages, recipients, rsvps, user, wishes } from "../../db/schema";
import { receiptNumber } from "../../domain/billing";
import type { Mail, Mailer } from "../../email/mailer";
import { cardMail, guestDataMail, inviteMail, passwordChangedMail, paymentMail, planPaymentMail, publishedMail, reminderMail } from "../../email/templates";
import { DEFAULT_LOCALE, isLocale, type Locale } from "../../i18n/locales";
import { findInvite } from "../members/members.repository";
import { findDuePayment } from "../planner/planner.repository";
import { guestDataPurgeDate, retentionCutoff } from "../privacy/guest-data.repository";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** 15 minutes, then twice as long each time: about two and a half days in all. */
const MAX_ATTEMPTS = 9;
const RETRY_MS = 15 * MINUTE_MS;
const MAILS_PER_RUN = 20;
const NOTICE_DAYS = 7;
const NOTICES_PER_RUN = 100;
/** The daily job runs at 01:00 in Jakarta; its notices go out at 09:00. */
export const MORNING_MS = 8 * 60 * MINUTE_MS;
const KEEP_DAYS = 90;

const later = (now: string, ms: number) => new Date(Date.parse(now) + ms).toISOString();

/** Emails follow the language the owner uses in the dashboard. Writes nothing while it stays the same. */
export async function rememberLocale(db: Db, userId: string, locale: Locale): Promise<void> {
  await db.update(user).set({ locale }).where(and(eq(user.id, userId), sql`${user.locale} IS NOT ${locale}`));
}

type NewEmail = Pick<typeof emails.$inferInsert, "kind" | "dedupeKey" | "userId" | "pageId" | "orderId">;

/** Puts an email in the queue; the same key is never queued twice. Not awaited here, so it can join a batch. */
export function queueEmail(db: Db, email: NewEmail, now: string) {
  return db
    .insert(emails)
    .values({ ...email, nextAttemptAt: now, createdAt: now })
    .onConflictDoNothing({ target: emails.dedupeKey });
}

const isReminder = (kind: string) => kind === "draft" || kind === "again" || kind === "birthday";

/** Written when it is sent, so it says what is true then. null = no longer worth sending. */
async function write(db: Db, email: typeof emails.$inferSelect, baseUrl: string, now: string): Promise<Mail | null> {
  const to = await db.select().from(user).where(eq(user.id, email.userId)).get();
  if (!to) return null;
  const locale = to.locale && isLocale(to.locale) ? to.locale : DEFAULT_LOCALE;
  if (email.kind === "password") return passwordChangedMail(to, locale, `${baseUrl}/forgot-password`);
  if (email.kind === "plan_payment") {
    const payment = to.emailVerified ? await findDuePayment(db, email.dedupeKey) : undefined;
    return payment ? planPaymentMail(to, locale, payment, `${baseUrl}/app/planner/${payment.plannerId}`) : null;
  }
  // They may have changed their mind since it was queued.
  const contact = isReminder(email.kind) ? await db.select().from(contacts).where(eq(contacts.userId, to.id)).get() : undefined;
  if (isReminder(email.kind) && !(contact?.newsSince && to.emailVerified)) return null;
  const stopUrl = `${baseUrl}/unsubscribe/${contact?.stopToken}`;
  if (email.kind === "birthday") return reminderMail(to, locale, { kind: "birthday", url: `${baseUrl}/app/`, stopUrl });
  if (email.pageId === null) return null;
  const page = await db.select().from(pages).where(eq(pages.id, email.pageId)).get();
  if (!page) return null;
  if (email.kind === "card") {
    // A later time or another address has an email of its own.
    const isDue = page.status === "published" && page.sendTo && page.mailedAt === email.createdAt && to.emailVerified;
    return isDue && page.sendTo ? cardMail(page.sendTo, isLocale(page.locale) ? page.locale : DEFAULT_LOCALE, page.senderName, `${baseUrl}/u/${page.slug}`) : null;
  }
  if (email.kind === "invite") {
    // Taken back, answered or run out by now.
    const invite = await findInvite(db, { id: Number(email.dedupeKey.split(":")[1]) }, now);
    return invite && to.emailVerified ? inviteMail(invite.email, isLocale(page.locale) ? page.locale : DEFAULT_LOCALE, to.name, `${baseUrl}/app/join/${invite.token}`) : null;
  }
  const title = page.title || page.slug;
  const dashboard = `${baseUrl}/app/pages/${page.id}`;
  const pageUrl = page.status === "published" ? `${baseUrl}/u/${page.slug}` : undefined;
  if (email.kind === "published") {
    // The title is the writer's own text: an address nobody confirmed must not receive it.
    return pageUrl && to.emailVerified ? publishedMail(to, locale, title, pageUrl) : null;
  }
  if (email.kind === "draft") return page.status === "draft" ? reminderMail(to, locale, { kind: "draft", title, url: dashboard, stopUrl }) : null;
  if (email.kind === "again") {
    const first = await db.select({ day: min(pageEvents.startsAt) }).from(pageEvents).where(eq(pageEvents.pageId, page.id)).get();
    return first?.day ? reminderMail(to, locale, { kind: "again", title, day: first.day, url: `${baseUrl}/app/pages/new`, stopUrl }) : null;
  }
  if (email.kind === "guest_data") {
    const isWaiting = page.status === "archived" && page.archivedAt && !page.guestDataPurgedAt;
    return isWaiting && page.archivedAt ? guestDataMail(to, locale, title, guestDataPurgeDate(page.archivedAt), `${dashboard}/responses`) : null;
  }
  const order = email.orderId === null ? undefined : await db.select().from(orders).where(eq(orders.id, email.orderId)).get();
  if (!order || order.invoiceNumber === null || !order.paidAt) return null;
  return paymentMail(to, locale, { receipt: receiptNumber(order.publicId), title, totalAmount: order.totalAmount, currency: order.currency, receiptUrl: `${dashboard}/receipts/${order.publicId}`, pageUrl });
}

/** Sends what is due. Each email is claimed first, so two runs at once do not both send it; a failed one waits for a later run. */
export async function sendQueuedEmails(db: Db, mailer: Mailer, baseUrl: string, now: string): Promise<{ sent: number; failed: number }> {
  const summary = { sent: 0, failed: 0 };
  const due = await db
    .select()
    .from(emails)
    .where(and(eq(emails.status, "pending"), lte(emails.nextAttemptAt, now)))
    .orderBy(asc(emails.nextAttemptAt))
    .limit(MAILS_PER_RUN)
    .all();
  for (const email of due) {
    const attempts = email.attempts + 1;
    const [claimed] = await db
      .update(emails)
      .set({ attempts, nextAttemptAt: later(now, RETRY_MS * 2 ** email.attempts) })
      .where(and(eq(emails.id, email.id), eq(emails.status, "pending"), eq(emails.attempts, email.attempts)))
      .returning({ id: emails.id });
    if (!claimed) continue;
    const settle = (status: "sent" | "skipped" | "failed") => db.update(emails).set({ status, settledAt: now }).where(eq(emails.id, email.id));
    try {
      const mail = await write(db, email, baseUrl, now);
      if (mail) await mailer({ ...mail, idempotencyKey: email.dedupeKey });
      await settle(mail ? "sent" : "skipped");
      if (mail) summary.sent += 1;
    } catch (error) {
      summary.failed += 1;
      console.error(`Email ${email.id} (${email.kind}) failed, attempt ${attempts} of ${MAX_ATTEMPTS}`, error);
      if (attempts >= MAX_ATTEMPTS) await settle("failed");
    }
  }
  return summary;
}

/** BR-05: tells owners a week ahead that the guest data of an archived page will go. */
export async function queueGuestDataNotices(db: Db, now: string): Promise<void> {
  const held = [recipients, rsvps, wishes].map((table) => exists(db.select({ one: sql`1` }).from(table).where(eq(table.pageId, pages.id))));
  const key = sql<string>`'guest-data:' || ${pages.id} || ':' || ${pages.archivedAt}`;
  const due = await db
    .select({ pageId: pages.id, userId: pageMembers.userId, dedupeKey: key })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner")))
    .where(
      and(
        eq(pages.status, "archived"),
        isNull(pages.guestDataPurgedAt),
        gt(pages.archivedAt, retentionCutoff(now)),
        lt(pages.archivedAt, retentionCutoff(later(now, NOTICE_DAYS * DAY_MS))),
        or(...held),
        notExists(db.select({ one: sql`1` }).from(emails).where(eq(emails.dedupeKey, key))),
      ),
    )
    .limit(NOTICES_PER_RUN)
    .all();
  for (const notice of due) await queueEmail(db, { kind: "guest_data", ...notice }, later(now, MORNING_MS));
}

export function purgeSettledEmails(db: Db, now: string) {
  return db.delete(emails).where(lt(emails.settledAt, later(now, -KEEP_DAYS * DAY_MS)));
}
