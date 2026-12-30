import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { fileBucket } from "../src/server/file-bucket";
import { migrate } from "../src/server/migrate";
import { openDatabase, sqliteD1 } from "../src/server/sqlite-d1";
import { createApp, type Clock } from "../src/app";
import type { Mail } from "../src/email/mailer";
import type { Bindings } from "../src/env";

export const BASE_URL = "http://localhost:8787";
/** Generated per run so no credential-shaped literal lives in the repo. */
export const TEST_PASSWORD = crypto.randomUUID();
const MIGRATIONS_DIR = join(import.meta.dir, "..", "drizzle");

export type Harness = Awaited<ReturnType<typeof createHarness>>;

export type PaymentCall = { url: string; init: RequestInit | undefined };

type Storage = { db: D1Database; media: R2Bucket; dispose: () => Promise<void> };

/** Real D1 and R2 (Miniflare, in memory), as on Cloudflare. */
async function cloudflareStorage(): Promise<Storage> {
  const proxy = await getPlatformProxy<Bindings>({ persist: false });
  const db = proxy.env.DB;
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8").split("--> statement-breakpoint");
    for (const statement of statements) if (statement.trim()) await db.prepare(statement).run();
  }
  return { db, media: proxy.env.MEDIA, dispose: () => proxy.dispose() };
}

/** The SQLite file and folder the app uses on its own server. */
async function serverStorage(): Promise<Storage> {
  const folder = mkdtempSync(join(tmpdir(), "app-test-"));
  const sqlite = openDatabase(join(folder, "db.sqlite"));
  migrate(sqlite, MIGRATIONS_DIR);
  return {
    db: sqliteD1(sqlite),
    media: fileBucket(folder),
    dispose: async () => {
      sqlite.close();
      rmSync(folder, { recursive: true });
    },
  };
}

/** All migrations applied; one per test file. TEST_STORAGE=server runs the same tests on the storage of our own server. */
export async function createHarness() {
  const { db, media, dispose } = await (process.env.TEST_STORAGE === "server" ? serverStorage() : cloudflareStorage());
  const assets: Fetcher = {
    fetch: async (input: RequestInfo | URL) => {
      const path = new URL(input instanceof Request ? input.url : input.toString()).pathname;
      return new Response(`asset:${path}`, { headers: { "Content-Type": path.endsWith("/") ? "text/html" : "text/javascript" } });
    },
    connect: () => {
      throw new Error("not used");
    },
  };
  const env: Bindings = { DB: db, MEDIA: media, BASE_URL, BETTER_AUTH_SECRET: "test-secret-".padEnd(48, "x"), IP_HASH_SALT: "salt", ASSETS: assets, GOOGLE_CLIENT_ID: "test-google-client", GOOGLE_CLIENT_SECRET: crypto.randomUUID(), NYECAN_API_KEY: crypto.randomUUID(), NYECAN_WEBHOOK_SECRET: crypto.randomUUID(), VIDEO_R2_ACCESS_KEY_ID: "test-video-key", VIDEO_R2_SECRET_ACCESS_KEY: crypto.randomUUID(), VIDEO_R2_ENDPOINT: "https://videos.test", VIDEO_R2_BUCKET: "bucket", PEXELS_API_KEY: "test-stock-key", CUSTOM_DOMAIN_TOKEN: "test-domain-token", CUSTOM_DOMAIN_ZONE: "zone1", CUSTOM_DOMAIN_TARGET: "pages.example.net" };
  let now = "2027-01-10T03:00:00.000Z";
  const clock: Clock = () => now;
  const outbox: Mail[] = [];
  const paymentCalls: PaymentCall[] = [];
  let paymentResponder: (call: PaymentCall) => Response = () => new Response("not mocked", { status: 500 });
  const paymentFetch = async (url: string, init?: RequestInit) => {
    const call = { url, init };
    paymentCalls.push(call);
    return paymentResponder(call);
  };
  /** The video bucket by path; what a browser uploads is put here by hand. */
  const videoFiles = new Map<string, Uint8Array>();
  const videoStorage = async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (!searchParams.get("X-Amz-Signature")) return new Response(null, { status: 403 });
    if (init?.method === "DELETE") return new Response(null, { status: videoFiles.delete(pathname) ? 204 : 404 });
    const file = videoFiles.get(pathname);
    return file ? new Response(file.slice(0, 64), { status: 206, headers: { "content-range": `bytes 0-63/${file.byteLength}` } }) : new Response(null, { status: 404 });
  };
  /** Pexels and Cloudflare. */
  const outsideCalls: PaymentCall[] = [];
  let outsideResponder: (call: PaymentCall) => Response = () => new Response("not mocked", { status: 500 });
  const outsideFetch = async (url: string, init?: RequestInit) => {
    const call = { url, init };
    outsideCalls.push(call);
    return outsideResponder(call);
  };
  const app = createApp(
    clock,
    async (mail) => {
      outbox.push(mail);
    },
    paymentFetch,
    videoStorage,
    outsideFetch,
  );

  /** Path and query of the newest link to `path` mailed to `to`. */
  function mailedLink(to: string, path: string): string {
    const prefix = `${BASE_URL}${path}?`;
    for (const mail of [...outbox].reverse()) {
      if (mail.to !== to) continue;
      const line = mail.text.split("\n").find((text) => text.startsWith(prefix));
      if (line) return line.slice(BASE_URL.length);
    }
    throw new Error(`no ${path} link mailed to ${to}`);
  }

  type RequestOptions = { method?: string; form?: Record<string, string>; multipart?: FormData; json?: unknown; raw?: string; headers?: Record<string, string>; cookie?: string; origin?: string | null; ip?: string };

  function encodeBody(init: RequestOptions, headers: Headers): string | URLSearchParams | FormData | undefined {
    if (init.multipart) return init.multipart;
    if (init.raw !== undefined) return init.raw;
    if (init.form) {
      headers.set("Content-Type", "application/x-www-form-urlencoded");
      return new URLSearchParams(init.form);
    }
    if (init.json === undefined) return undefined;
    headers.set("Content-Type", "application/json");
    return JSON.stringify(init.json);
  }

  async function request(path: string, init: RequestOptions = {}) {
    const headers = new Headers();
    if (init.cookie) headers.set("Cookie", init.cookie);
    if (init.ip) headers.set("cf-connecting-ip", init.ip);
    for (const [name, value] of Object.entries(init.headers ?? {})) headers.set(name, value);
    // Most tests read the Indonesian texts; a test about languages sends its own header (empty = a visitor without one).
    if (!headers.has("accept-language")) headers.set("accept-language", "id");
    const body = encodeBody(init, headers);
    const method = init.method ?? (body === undefined ? "GET" : "POST");
    if (method !== "GET" && method !== "HEAD" && init.origin !== null) headers.set("Origin", init.origin ?? BASE_URL);
    return app.request(`${BASE_URL}${path}`, { method, headers, ...(body ? { body } : {}) }, env);
  }

  /** Like request, but goes on to where "/pricing?lang=fr" leads, with the language it set, as a browser would. */
  async function visit(path: string, init: RequestOptions = {}) {
    const res = await request(path, init);
    if (res.status !== 301) return res;
    const cookie = [init.cookie, ...res.headers.getSetCookie().map((each) => each.split(";")[0])].filter(Boolean).join("; ");
    return request(res.headers.get("location") ?? "/", { ...init, cookie });
  }

  let signUps = 0;
  async function signUp(email: string): Promise<string> {
    signUps += 1;
    const ip = `10.0.${signUps >> 8}.${signUps & 255}`;
    const res = await request("/api/v1/auth/register", { json: { name: "Pemilik", email, password: TEST_PASSWORD }, ip });
    if (res.status !== 201) throw new Error(`sign-up failed: ${res.status}`);
    return res.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");
  }

  /** Returns the page's API address; its editor, recipients and other tabs hang below it. Everything on it counts as paid, unless the test is about paying. */
  async function createPage(cookie: string, occasion: string, slug: string, { isPaid = true } = {}): Promise<string> {
    const res = await request("/api/v1/pages", { cookie, json: { occasion, slug } });
    if (res.status !== 201) throw new Error(`create page failed: ${res.status}`);
    const { id } = await res.json<{ id: number }>();
    if (isPaid) await db.prepare("UPDATE pages SET granted_items = json_object(kind, 1, 'photo', 200, 'music', 1, 'theme', 1, 'recipients', 1, 'checkin', 1, 'album', 1, 'unbranded', 1) WHERE id = ?").bind(id).run();
    return `/api/v1/pages/${id}`;
  }

  return {
    request,
    visit,
    signUp,
    createPage,
    outbox,
    mailedLink,
    db,
    media,
    env,
    paymentCalls,
    outsideCalls,
    outsideFetch,
    respondOutside: (responder: (call: PaymentCall) => Response) => {
      outsideResponder = responder;
    },
    videoFiles,
    videoStorage,
    respondToPayments: (responder: (call: PaymentCall) => Response) => {
      paymentResponder = responder;
    },
    setNow: (value: string) => {
      now = value;
    },
    dispose,
  };
}

/** "ok" for a successful API call, otherwise its error code. */
export async function outcome(response: Response | Promise<Response>): Promise<string> {
  const res = await response;
  if (res.ok) return "ok";
  return (await res.json<{ error: string }>()).error;
}

/** The server-rendered preview of a page returned by createPage(). */
export const previewOf = (page: string): string => `${page.replace("/api/v1/pages/", "/dashboard/p/")}/preview`;
