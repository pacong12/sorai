import { and, eq, isNotNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, session } from "../../db/schema";
import { forgetCardAddresses } from "../cards/card-mail";
import { queueReminders } from "../contacts/contacts.repository";
import { purgeOldAttempts } from "../auth/auth-throttle";
import { purgeSettledEmails, queueGuestDataNotices } from "../notifications/notifications.repository";
import { clearUnusedAssets } from "../design/design.repository";
import { forgetHours, forgetVisitors } from "../traffic/traffic.repository";
import { purgeExpiredGuestData } from "../privacy/guest-data.repository";

/** Daily cron: archive pages past their interactive period (BR-04), delete guest data 90 days after archiving (BR-05) and warn a week before, drop design pictures unused for a month, expired sessions, stale auth attempts and yesterday's visitor hashes and old hourly counts, and remind those who asked for it. */
export async function runDailyJobs(db: Db, now: string, files: R2Bucket): Promise<void> {
  await db.batch([
    db
      .update(pages)
      .set({ status: "archived", archivedAt: now, updatedAt: now })
      .where(and(eq(pages.status, "published"), isNotNull(pages.expiresAt), lt(pages.expiresAt, now))),
    db.delete(session).where(lt(session.expiresAt, new Date(now))),
    purgeOldAttempts(db, now),
    purgeSettledEmails(db, now),
    forgetCardAddresses(db, now),
    forgetVisitors(db, now),
    forgetHours(db, now),
  ]);
  await purgeExpiredGuestData(db, now, files);
  await clearUnusedAssets(db, now, files);
  await queueGuestDataNotices(db, now);
  await queueReminders(db, now);
}
