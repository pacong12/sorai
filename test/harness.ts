import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { createApp, type Clock } from "../src/app";
import type { Mail } from "../src/email/mailer";
import type { Bindings } from "../src/env";

export const BASE_URL = "http://localhost:8787";
/** Generated per run so no credential-shaped literal lives in the repo. */
export const TEST_PASSWORD = crypto.randomUUID();
const MIGRATIONS_DIR = join(import.meta.dir, "..", "drizzle");

export type Harness = Awaited<ReturnType<typeof createHarness>>;

/** Real D1 (Miniflare, in-memory) with all migrations applied; one per test file. */
export async function createHarness() {
  const proxy = await getPlatformProxy<Bindings>({ persist: false });
  const db = proxy.env.DB;
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8").split("--> statement-breakpoint");
    for (const statement of statements) if (statement.trim()) await db.prepare(statement).run();
  }
  const env: Bindings = { DB: db, BASE_URL, BETTER_AUTH_SECRET: "test-secret-".padEnd(48, "x"), IP_HASH_SALT: "salt" };
  let now = "2027-01-10T03:00:00.000Z";
  const clock: Clock = () => now;
  const outbox: Mail[] = [];
  const app = createApp(clock, async (mail) => {
    outbox.push(mail);
  });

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

  async function request(path: string, init: { method?: string; form?: Record<string, string>; cookie?: string; origin?: string | null; ip?: string } = {}) {
    const headers = new Headers();
    if (init.cookie) headers.set("Cookie", init.cookie);
    if (init.ip) headers.set("cf-connecting-ip", init.ip);
    const method = init.method ?? (init.form ? "POST" : "GET");
    if (method === "POST" && init.origin !== null) headers.set("Origin", init.origin ?? BASE_URL);
    const body = init.form ? new URLSearchParams(init.form) : undefined;
    if (body) headers.set("Content-Type", "application/x-www-form-urlencoded");
    return app.request(`${BASE_URL}${path}`, { method, headers, ...(body ? { body } : {}) }, env);
  }

  let signUps = 0;
  async function signUp(email: string): Promise<string> {
    signUps += 1;
    const ip = `10.0.${signUps >> 8}.${signUps & 255}`;
    const res = await request("/register", { form: { name: "Pemilik", email, password: TEST_PASSWORD }, ip });
    if (res.status !== 303) throw new Error(`sign-up failed: ${res.status}`);
    return res.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");
  }

  async function createPage(cookie: string, occasion: string, slug: string): Promise<string> {
    const res = await request("/dashboard/new", { cookie, form: { occasion, slug } });
    const location = res.headers.get("Location");
    if (res.status !== 303 || !location) throw new Error(`create page failed: ${res.status}`);
    return location;
  }

  return {
    request,
    signUp,
    createPage,
    outbox,
    mailedLink,
    db,
    setNow: (value: string) => {
      now = value;
    },
    dispose: () => proxy.dispose(),
  };
}
