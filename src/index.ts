import { createApp } from "./app";
import { createDb } from "./db/client";
import type { Bindings } from "./env";
import { mailerFromEnv } from "./email/mailer";
import { runDailyJobs } from "./modules/pages/archive.job";
import { sendQueuedEmails } from "./modules/notifications/notifications.repository";
import { nyecanFromEnv } from "./modules/payments/nyecan";
import { reconcilePendingOrders } from "./modules/payments/reconcile.job";

const app = createApp();

// Must match `triggers.crons` in wrangler.jsonc.
const DAILY_CRON = "0 18 * * *";

export default {
  fetch: app.fetch,
  scheduled(controller, env, ctx) {
    const db = createDb(env.DB);
    const now = new Date().toISOString();
    if (controller.cron === DAILY_CRON) ctx.waitUntil(runDailyJobs(db, now));
    // Payments first, so that their emails go out in the same run.
    else {
      const sendEmails = () => sendQueuedEmails(db, mailerFromEnv(env), env.BASE_URL, now);
      ctx.waitUntil(reconcilePendingOrders(db, nyecanFromEnv(env), now).finally(sendEmails));
    }
  },
} satisfies ExportedHandler<Bindings>;
