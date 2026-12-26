import { join, resolve } from "node:path";
import { createServer } from "./server";

const root = resolve(process.env.APP_ROOT ?? ".");
const app = createServer(process.env, { data: resolve(process.env.DATA_DIR ?? "data"), public: join(root, "public"), migrations: join(root, "drizzle"), share: join(root, "share") });
if (app.migrated.length > 0) console.log(`Migrations applied: ${app.migrated.join(", ")}`);

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const server = Bun.serve({ port: Number(process.env.PORT ?? 3000), maxRequestBodySize: MAX_BODY_BYTES, fetch: app.handle });
console.log(`Listening on port ${server.port}`);

// Woken at the start of every minute; an interval would drift past one.
let timer: ReturnType<typeof setTimeout>;
const tick = () => {
  timer = setTimeout(() => {
    app.runJobs(new Date());
    tick();
  }, app.minuteMs - (Date.now() % app.minuteMs));
};
tick();

async function stop() {
  clearTimeout(timer);
  await server.stop();
  await app.close();
  process.exit(0);
}
process.on("SIGTERM", () => void stop());
process.on("SIGINT", () => void stop());
