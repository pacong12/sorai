import { createApp } from "./app";
import { createDb } from "./db/client";
import type { Bindings } from "./env";
import { runDailyJobs } from "./modules/pages/archive.job";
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
    else ctx.waitUntil(reconcilePendingOrders(db, nyecanFromEnv(env), now));
  },
} satisfies ExportedHandler<Bindings>;
