import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pageMembers, pages, reviews, user } from "../../db/schema";
import { isOccasion, type Occasion } from "../../domain/occasions";
import { auditInsert } from "../admin/admin.repository";

const SHOWN_ON_SITE = 6;

export const findReview = (db: Db, userId: string) => db.select().from(reviews).where(eq(reviews.userId, userId)).get();

/** The occasion of the newest page they brought out; null for someone who never did, and so has nothing to tell. */
export async function reviewableOccasion(db: Db, userId: string): Promise<Occasion | null> {
  const page = await db
    .select({ occasion: pages.occasion })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.userId, userId), eq(pageMembers.role, "owner")))
    .where(and(isNotNull(pages.publishedAt), inArray(pages.status, ["published", "archived"])))
    .orderBy(desc(pages.publishedAt))
    .get();
  return page && isOccasion(page.occasion) ? page.occasion : null;
}

type ReviewValues = { name: string; text: string; locale: string; occasion: Occasion };

/** Changed words are new words: they wait to be read again. */
export async function saveReview(db: Db, userId: string, values: ReviewValues, now: string): Promise<void> {
  const changes = { ...values, isShown: false, updatedAt: now };
  await db.insert(reviews).values({ userId, ...changes, createdAt: now }).onConflictDoUpdate({ target: reviews.userId, set: changes });
}

export async function deleteReview(db: Db, userId: string): Promise<void> {
  await db.delete(reviews).where(eq(reviews.userId, userId));
}

export type SiteReview = { name: string; text: string; locale: string; occasion: Occasion };

/** The reader's own language first, then English, then the newest. */
export async function listShownReviews(db: Db, locale: string): Promise<SiteReview[]> {
  const rows = await db
    .select({ name: reviews.name, text: reviews.text, locale: reviews.locale, occasion: reviews.occasion })
    .from(reviews)
    .where(eq(reviews.isShown, true))
    .orderBy(sql`CASE ${reviews.locale} WHEN ${locale} THEN 0 WHEN 'en' THEN 1 ELSE 2 END`, desc(reviews.updatedAt), desc(reviews.id))
    .limit(SHOWN_ON_SITE)
    .all();
  return rows.flatMap(({ occasion, ...row }) => (isOccasion(occasion) ? [{ ...row, occasion }] : []));
}

export const listReviews = (db: Db) =>
  db
    .select({ id: reviews.id, name: reviews.name, text: reviews.text, locale: reviews.locale, occasion: reviews.occasion, isShown: reviews.isShown, updatedAt: reviews.updatedAt, email: user.email })
    .from(reviews)
    .innerJoin(user, eq(user.id, reviews.userId))
    .orderBy(desc(reviews.updatedAt))
    .all();

/** `updatedAt` is the version that was read: words changed since then are not shown by accident. */
export async function showReview(db: Db, id: number, { isShown, updatedAt }: { isShown: boolean; updatedAt: string }, actorUserId: string, now: string): Promise<boolean> {
  const [changed] = await db
    .update(reviews)
    .set({ isShown })
    .where(and(eq(reviews.id, id), eq(reviews.updatedAt, updatedAt)))
    .returning({ id: reviews.id });
  if (!changed) return false;
  await auditInsert(db, { actorUserId, action: isShown ? "review.show" : "review.hide", entityType: "review", entityId: String(id) }, now);
  return true;
}
