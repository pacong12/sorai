import { and, eq, isNotNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, session } from "../../db/schema";
import { purgeOldAttempts } from "../auth/auth-throttle";

/** Daily cron: archive pages past their interactive period (BR-04) drop expired sessions and stale auth attempts. */
export async function runDailyJobs(db: Db, now: string): Promise<void> {
  await db.batch([
    db
      .update(pages)
      .set({ status: "archived", archivedAt: now, updatedAt: now })
      .where(and(eq(pages.status, "published"), isNotNull(pages.expiresAt), lt(pages.expiresAt, now))),
    db.delete(session).where(lt(session.expiresAt, new Date(now))),
    purgeOldAttempts(db, now),
  ]);
}
