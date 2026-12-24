import { createApp } from "./app";
import { createDb } from "./db/client";
import type { Bindings } from "./env";
import { runDailyJobs } from "./modules/pages/archive.job";

const app = createApp();

export default {
  fetch: app.fetch,
  scheduled(_controller, env, ctx) {
    ctx.waitUntil(runDailyJobs(createDb(env.DB), new Date().toISOString()));
  },
} satisfies ExportedHandler<Bindings>;
