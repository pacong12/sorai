import { and, eq, isNotNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, session } from "../../db/schema";
import { forgetCardAddresses } from "../cards/card-mail";
import { queueReminders } from "../contacts/contacts.repository";
import { purgeOldAttempts } from "../auth/auth-throttle";
import { queuePaymentNotices } from "../planner/planner.repository";
import { MORNING_MS, purgeSettledEmails, queueGuestDataNotices } from "../notifications/notifications.repository";
import { clearUnusedAssets } from "../design/design.repository";
import { forgetHours, forgetVisitors } from "../traffic/traffic.repository";
import { purgeExpiredGuestData } from "../privacy/guest-data.repository";
import { forgetInvites } from "../members/members.repository";
import type { VideoStore } from "../videos/video-store";
import { clearVideos } from "../videos/videos.repository";

/** Daily cron: archive pages past their interactive period (BR-04), delete guest data 90 days after archiving (BR-05) and warn a week before, drop design pictures unused for a month and videos nobody will see, expired sessions, stale auth attempts and yesterday's visitor hashes and old hourly counts, remind those who asked for it, and announce the payments of wedding plans that come up. */
export async function runDailyJobs(db: Db, now: string, files: R2Bucket, videos: VideoStore | null = null): Promise<void> {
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
    forgetInvites(db, now),
  ]);
  await purgeExpiredGuestData(db, now, files);
  await clearUnusedAssets(db, now, files);
  if (videos) await clearVideos(db, videos, now);
  await queueGuestDataNotices(db, now);
  await queueReminders(db, now);
  const sendAt = new Date(Date.parse(now) + MORNING_MS).toISOString();
  await queuePaymentNotices(db, sendAt.slice(0, 10), sendAt, now);
}
