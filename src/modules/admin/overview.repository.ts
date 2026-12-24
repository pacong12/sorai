import { count, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, recipients, rsvps, user } from "../../db/schema";

export type AdminOverview = { users: number; publishedPages: number; draftPages: number; recipients: number; rsvps: number };

const total = (rows: { n: number }[]) => rows[0]?.n ?? 0;

export async function loadAdminOverview(db: Db): Promise<AdminOverview> {
  const [users, published, drafts, recipientCount, rsvpCount] = await db.batch([
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(pages).where(eq(pages.status, "published")),
    db.select({ n: count() }).from(pages).where(eq(pages.status, "draft")),
    db.select({ n: count() }).from(recipients),
    db.select({ n: count() }).from(rsvps),
  ]);
  return { users: total(users), publishedPages: total(published), draftPages: total(drafts), recipients: total(recipientCount), rsvps: total(rsvpCount) };
}
