import type { Currency } from "../../domain/regions";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pageMembers, pages, rsvps, user, wishes } from "../../db/schema";
import type { Attendance } from "../responses/responses.repository";

const SHOWN = 20;
/** Enough of a wish to know what it is about; the whole text is on the page's Responses screen. */
const EXCERPT = 140;

type Common = { id: string; at: string; pageId: number; pageTitle: string; isUnread: boolean };
export type Notice = Common & ({ kind: "payment"; totalAmount: number; currency: Currency } | { kind: "rsvp"; name: string; attendance: Attendance; pax: number } | { kind: "wish"; name: string; excerpt: string });

/**
 * What happened on someone's pages, newest first. Read from the payments, RSVPs and wishes themselves: nothing is
 * copied, so deleting guest data also empties this list.
 */
export async function listNotices(db: Db, userId: string): Promise<{ notices: Notice[]; unread: number }> {
  const page = { pageId: pages.id, title: pages.title, slug: pages.slug };
  const isMember = eq(pageMembers.userId, userId);
  const [reader, payments, answers, greetings] = await Promise.all([
    db.select({ seenAt: user.noticesSeenAt }).from(user).where(eq(user.id, userId)).get(),
    db
      .select({ ...page, id: orders.id, at: orders.paidAt, totalAmount: orders.totalAmount, currency: orders.currency })
      .from(orders)
      .innerJoin(pages, eq(pages.id, orders.pageId))
      .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), isMember))
      .where(and(eq(orders.status, "paid"), isNotNull(orders.paidAt)))
      .orderBy(desc(orders.paidAt))
      .limit(SHOWN)
      .all(),
    db
      .select({ ...page, id: rsvps.id, at: rsvps.updatedAt, name: rsvps.name, attendance: rsvps.attendance, pax: rsvps.pax })
      .from(rsvps)
      .innerJoin(pages, eq(pages.id, rsvps.pageId))
      .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), isMember))
      .orderBy(desc(rsvps.updatedAt))
      .limit(SHOWN)
      .all(),
    db
      .select({ ...page, id: wishes.id, at: wishes.createdAt, name: wishes.name, message: wishes.message })
      .from(wishes)
      .innerJoin(pages, eq(pages.id, wishes.pageId))
      .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), isMember))
      .orderBy(desc(wishes.createdAt))
      .limit(SHOWN)
      .all(),
  ]);
  const seenAt = reader?.seenAt ?? "";
  const common = (kind: string, row: { id: number; at: string; pageId: number; title: string; slug: string }): Common => ({ id: `${kind}-${row.id}`, at: row.at, pageId: row.pageId, pageTitle: row.title || row.slug, isUnread: row.at > seenAt });
  const notices: Notice[] = [
    ...payments.map((row) => ({ ...common("payment", { ...row, at: row.at ?? "" }), kind: "payment" as const, totalAmount: row.totalAmount, currency: row.currency })),
    ...answers.map((row) => ({ ...common("rsvp", row), kind: "rsvp" as const, name: row.name, attendance: row.attendance, pax: row.pax })),
    ...greetings.map((row) => ({ ...common("wish", row), kind: "wish" as const, name: row.name, excerpt: [...row.message].slice(0, EXCERPT).join("") })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, SHOWN);
  return { notices, unread: notices.filter(({ isUnread }) => isUnread).length };
}

/** `until` is the newest notice the reader was shown, so one that arrives meanwhile stays unread. Never moves back. */
export async function markNoticesSeen(db: Db, userId: string, until: string): Promise<void> {
  const reader = await db.select({ seenAt: user.noticesSeenAt }).from(user).where(eq(user.id, userId)).get();
  if ((reader?.seenAt ?? "") < until) await db.update(user).set({ noticesSeenAt: until }).where(eq(user.id, userId));
}
