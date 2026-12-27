import { createApp } from "./app";
import { DAILY_CRON, MINUTE_CRON } from "./crons";
import { createDb } from "./db/client";
import type { Bindings } from "./env";
import { mailerFromEnv } from "./email/mailer";
import { sendOpenedCards } from "./modules/cards/card-mail";
import { runDailyJobs } from "./modules/pages/archive.job";
import { domainsFromEnv } from "./modules/domains/cloudflare-domains";
import { advanceDomains } from "./modules/domains/domains.repository";
import { sendQueuedEmails } from "./modules/notifications/notifications.repository";
import { nyecanFromEnv } from "./modules/payments/nyecan";
import { polarFromEnv } from "./modules/payments/polar";
import { reconcilePendingOrders } from "./modules/payments/reconcile.job";
import { videoStoreFromEnv } from "./modules/videos/video-store";

const app = createApp();

export default {
  fetch: app.fetch,
  scheduled(controller, env, ctx) {
    const db = createDb(env.DB);
    const now = new Date().toISOString();
    if (controller.cron === DAILY_CRON) ctx.waitUntil(runDailyJobs(db, now, env.MEDIA, videoStoreFromEnv(env)));
    else if (controller.cron === MINUTE_CRON) ctx.waitUntil(sendOpenedCards(db, mailerFromEnv(env), env.BASE_URL, now));
    // Payments first, so that their emails go out in the same run.
    else {
      const sendEmails = () => sendQueuedEmails(db, mailerFromEnv(env), env.BASE_URL, now);
      ctx.waitUntil(reconcilePendingOrders(db, { nyecan: nyecanFromEnv(env), polar: polarFromEnv(env) }, now).finally(sendEmails));
      const domains = domainsFromEnv(env, fetch);
      if (domains) ctx.waitUntil(advanceDomains(db, domains, now));
    }
  },
} satisfies ExportedHandler<Bindings>;
