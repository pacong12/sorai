import type { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { brand } from "../config/brand";
import { mailerFromEnv } from "../email/mailer";
import type { Bindings } from "../env";
import { DAILY_CRON, FREQUENT_CRON, MINUTE_CRON } from "../crons";
import worker from "../index";
import { backupDatabase } from "./backup";
import { fileBucket } from "./file-bucket";
import { migrate } from "./migrate";
import { offsiteFrom, sendOffsite } from "./offsite";
import { openDatabase, sqliteD1 } from "./sqlite-d1";
import { sharePictures } from "./share-picture";
import { staticFiles } from "./static-files";

const MINUTE_MS = 60_000;
const FREQUENT_MINUTES = 15;
const DAILY_HOUR_UTC = 18;
const REQUIRED = ["BASE_URL", "BETTER_AUTH_SECRET", "IP_HASH_SALT"] as const;
const OPTIONAL = ["SEARCH_INDEXING", "RESEND_API_KEY", "EMAIL_FROM", "NYECAN_API_KEY", "NYECAN_WEBHOOK_SECRET", "POLAR_ACCESS_TOKEN", "POLAR_WEBHOOK_SECRET", "POLAR_PRODUCT_ID", "POLAR_SANDBOX", "NYECAN_BASE_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "APPLE_CLIENT_ID", "APPLE_CLIENT_SECRET"] as const satisfies readonly (keyof Bindings)[];

type Settings = Record<string, string | undefined>;
type Folders = { data: string; public: string; migrations: string; /** Made by scripts/render-share.ts. */ share?: string };

export function serverBindings(settings: Settings, sqlite: Database, folders: Folders): Bindings {
  for (const name of REQUIRED) if (!settings[name]) throw new Error(`${name} is not set`);
  const optional = Object.fromEntries(OPTIONAL.flatMap((name) => (settings[name] ? [[name, settings[name]]] : [])));
  const drawShare = folders.share ? sharePictures(folders.share) : null;
  return {
    ...optional,
    ...(drawShare ? { SHARE_PICTURE: drawShare } : {}),
    BASE_URL: settings.BASE_URL ?? "",
    BETTER_AUTH_SECRET: settings.BETTER_AUTH_SECRET ?? "",
    IP_HASH_SALT: settings.IP_HASH_SALT ?? "",
    CF_VERSION_METADATA: { id: settings.RELEASE ?? "" },
    DB: sqliteD1(sqlite),
    MEDIA: fileBucket(join(folders.data, "files")),
    ASSETS: staticFiles(folders.public) as unknown as Fetcher,
  };
}

/** The scheduled jobs due in this minute, by the names wrangler.jsonc gives them. */
export const cronsDue = (now: Date): string[] => [
  MINUTE_CRON,
  ...(now.getUTCMinutes() % FREQUENT_MINUTES === 0 ? [FREQUENT_CRON] : []),
  ...(now.getUTCHours() === DAILY_HOUR_UTC && now.getUTCMinutes() === 0 ? [DAILY_CRON] : []),
];

/** The same app as on Cloudflare Workers, as one Bun process with its data in one folder. */
export function createServer(settings: Settings, folders: Folders) {
  mkdirSync(folders.data, { recursive: true });
  const sqlite = openDatabase(join(folders.data, "db.sqlite"));
  const migrated = migrate(sqlite, folders.migrations);
  const env = serverBindings(settings, sqlite, folders);
  const origin = new URL(env.BASE_URL).origin;

  const offsite = offsiteFrom(settings);
  const pending = new Set<Promise<unknown>>();
  const waitUntil = (work: Promise<unknown>) => {
    const settled: Promise<unknown> = work.catch((error: unknown) => console.error("Background work failed", error)).finally(() => pending.delete(settled));
    pending.add(settled);
  };
  const context = { waitUntil, passThroughOnException() {}, props: {} } as unknown as ExecutionContext;

  async function handle(request: Request): Promise<Response> {
    const { pathname, search } = new URL(request.url);
    // Like run_worker_first in wrangler.jsonc: /app/* gets its security headers from the app.
    if ((request.method === "GET" || request.method === "HEAD") && pathname !== "/" && !pathname.startsWith("/app/")) {
      const file = await env.ASSETS?.fetch(request);
      if (file && file.status !== 404) return file;
    }
    // Behind the proxy the request says http://; the app decides on secure cookies by the public address.
    return worker.fetch(new Request(origin + pathname + search, request), env, context);
  }

  /** The copy is made before the first await, so before the jobs that follow. */
  async function backup(now: Date): Promise<string> {
    const copy = backupDatabase(sqlite, join(folders.data, "backups"), now);
    if (!offsite) return "Backup kept on this server only";
    const { files } = await sendOffsite(offsite, folders.data, copy, now);
    return `Backup sent, with ${files} files`;
  }

  /** A backup that fails in silence is noticed on the day it is needed. */
  async function reportBackup(error: unknown): Promise<void> {
    console.error("Backup failed", error);
    const text = `Cadangan malam ini gagal: ${error instanceof Error ? error.message : String(error)}\n\nData di server masih ada. Lihat docs/DEPLOY-VPS.md, bagian Cadangan.`;
    await mailerFromEnv(env)({ to: brand.supportEmail, subject: `Cadangan ${brand.name} gagal`, text, html: `<p>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll("\n", "<br>")}</p>` });
  }

  function runJobs(now: Date): void {
    for (const cron of cronsDue(now)) {
      if (cron === DAILY_CRON) {
        waitUntil(backup(now).then((done) => console.log(done), reportBackup));
      }
      worker.scheduled({ cron, scheduledTime: now.getTime(), noRetry() {} } as ScheduledController, env, context);
    }
  }

  return { handle, runJobs, backup, migrated, minuteMs: MINUTE_MS, close: async () => { await Promise.all(pending); sqlite.close(); } };
}
