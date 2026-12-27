import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DAILY_CRON, FREQUENT_CRON, MINUTE_CRON } from "../src/crons";
import { backupDatabase } from "../src/server/backup";
import { fileBucket } from "../src/server/file-bucket";
import { migrate } from "../src/server/migrate";
import { createServer, cronsDue } from "../src/server/server";
import { openDatabase, sqliteD1 } from "../src/server/sqlite-d1";
import { staticFiles } from "../src/server/static-files";

const ROOT = join(import.meta.dir, "..");
const BASE_URL = "https://example.test";
const settings = { BASE_URL, BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(), IP_HASH_SALT: crypto.randomUUID(), RELEASE: "r1" };
let folder: string;
let app: ReturnType<typeof createServer>;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "server-test-"));
  app = createServer(settings, { data: folder, public: join(ROOT, "public"), migrations: join(ROOT, "drizzle") });
});
afterAll(async () => {
  await app.close();
  rmSync(folder, { recursive: true });
});
// The proxy talks plain http to the container.
const request = (path: string, init?: RequestInit) => app.handle(new Request(`http://127.0.0.1:3000${path}`, init));

describe("T-060 the app on its own server", () => {
  test("serves pages, and files with the cache rules of public/_headers", async () => {
    expect(await (await request("/")).text()).toContain(`<link rel="canonical" href="${BASE_URL}/"`);
    const icon = await request("/favicon.svg");
    expect(icon.headers.get("content-type")).toContain("image/svg+xml");
    expect(icon.headers.get("cache-control")).toBe("public, max-age=86400");
    expect((await request("/favicon.svg", { headers: { "if-none-match": icon.headers.get("etag") ?? "" } })).status).toBe(304);
  });

  test("only files inside the public folder, and none of its hidden ones", async () => {
    for (const path of ["/_headers", "/..%2fpackage.json", "/%2e%2e/package.json", "/brand/..%2f..%2fwrangler.jsonc", "/.env", "/%zz", "/brand"]) expect((await request(path)).status).toBe(404);
    expect((await request("//evil.example/x")).status).toBe(404);
  });

  test("an account works, and its cookies are only sent over https although the proxy speaks http", async () => {
    const password = crypto.randomUUID();
    const res = await request("/api/v1/auth/register", { method: "POST", headers: { origin: BASE_URL, "content-type": "application/json" }, body: JSON.stringify({ name: "Ann", email: "ann@example.com", password }) });
    expect(res.status).toBe(201);
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((cookie) => cookie.includes("session_token") && cookie.includes("Secure"))).toBe(true);
    const cookie = cookies.map((each) => each.split(";")[0]).join("; ");
    expect((await request("/api/v1/session", { headers: { cookie } })).status).toBe(200);
  });

  test("the domain of a customer never opens the site itself, and nobody can claim to come from one", async () => {
    const away = await request("/app/login", { headers: { host: "www.rinadito.com" } });
    expect([away.status, away.headers.get("location")]).toEqual([302, `${BASE_URL}/app/login`]);
    expect((await request("/", { headers: { host: "example.test", "x-page-host": "www.rinadito.com" } })).status).toBe(200);
    expect((await request("/", { headers: { host: "www.example.test" } })).status).toBe(200);
  });

  test("another site cannot post forms", async () => {
    expect((await request("/forgot-password", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded" }, body: "email=a%40example.com" })).status).toBe(403);
  });

  test("refuses to start without its secrets", () => {
    const other = join(folder, "other");
    expect(() => createServer({ ...settings, BETTER_AUTH_SECRET: "" }, { data: other, public: join(ROOT, "public"), migrations: join(ROOT, "drizzle") })).toThrow("BETTER_AUTH_SECRET");
  });

  test("the schedule is the one in wrangler.jsonc", async () => {
    const config = await Bun.file(join(ROOT, "wrangler.jsonc")).text();
    expect(config).toContain(`"crons": ["${DAILY_CRON}", "${FREQUENT_CRON}", "${MINUTE_CRON}"]`);
    expect(cronsDue(new Date("2027-01-10T18:00:20Z"))).toEqual([MINUTE_CRON, FREQUENT_CRON, DAILY_CRON]);
    expect(cronsDue(new Date("2027-01-10T09:45:00Z"))).toEqual([MINUTE_CRON, FREQUENT_CRON]);
    expect(cronsDue(new Date("2027-01-10T18:07:00Z"))).toEqual([MINUTE_CRON]);
  });

  test("the daily run leaves a readable backup and keeps two weeks", () => {
    const backups = join(folder, "backups");
    mkdirSync(backups, { recursive: true });
    for (let day = 10; day < 30; day += 1) writeFileSync(join(backups, `db-2026-11-${day}.sqlite`), "");
    writeFileSync(join(backups, "notes.txt"), "");
    app.runJobs(new Date("2027-01-10T18:00:00Z"));
    const names = readdirSync(backups);
    expect(names.filter((name) => name.startsWith("db-")).length).toBe(14);
    expect(names).toContain("notes.txt");
    const copy = openDatabase(join(backups, "db-2027-01-10.sqlite"));
    expect(copy.query("SELECT email FROM user").all()).toEqual([{ email: "ann@example.com" }]);
    // A second run on the same day replaces the first.
    expect(existsSync(backupDatabase(copy, join(folder, "twice"), new Date("2027-01-10")))).toBe(true);
    expect(existsSync(backupDatabase(copy, join(folder, "twice"), new Date("2027-01-10")))).toBe(true);
    copy.close();
  });
});

describe("T-060 storage", () => {
  test("a failing batch changes nothing, and foreign keys hold", async () => {
    const sqlite = openDatabase(":memory:");
    const db = sqliteD1(sqlite);
    await db.batch([db.prepare("CREATE TABLE a (id INTEGER PRIMARY KEY)"), db.prepare("CREATE TABLE b (a_id INTEGER REFERENCES a(id))")]);
    expect(db.batch([db.prepare("INSERT INTO a VALUES (?)").bind(1), db.prepare("INSERT INTO a VALUES (?)").bind(1)])).rejects.toThrow("UNIQUE constraint failed: a.id");
    expect(await db.prepare("SELECT count(*) AS n FROM a").first<number>("n")).toBe(0);
    expect(db.prepare("INSERT INTO b VALUES (9)").run()).rejects.toThrow("FOREIGN KEY");
    expect(() => db.prepare("SELECT ?").bind(undefined)).toThrow("undefined");
    expect((await db.prepare("INSERT INTO a VALUES (5), (6)").run()).meta.changes).toBe(2);
    expect((await db.prepare("SELECT * FROM a").run()).meta.changes).toBe(0);
  });

  test("migrations run once, and a broken one leaves no trace", () => {
    const files = join(folder, "migrations");
    mkdirSync(files);
    writeFileSync(join(files, "0000_a.sql"), "CREATE TABLE a (id INTEGER);--> statement-breakpoint\nINSERT INTO a VALUES (1);");
    const sqlite = openDatabase(":memory:");
    expect(migrate(sqlite, files)).toEqual(["0000_a.sql"]);
    expect(migrate(sqlite, files)).toEqual([]);
    writeFileSync(join(files, "0001_b.sql"), "CREATE TABLE b (id INTEGER);--> statement-breakpoint\nINSERT INTO nowhere VALUES (1);");
    expect(() => migrate(sqlite, files)).toThrow("nowhere");
    expect(sqlite.query("SELECT name FROM sqlite_master WHERE name = 'b'").all()).toEqual([]);
  });

  test("files come back as they were stored, and a key cannot leave the folder", async () => {
    const bucket = fileBucket(join(folder, "files"));
    const key = `media/${crypto.randomUUID()}`;
    await bucket.put(key, new Uint8Array([1, 2, 3]));
    expect(new Uint8Array((await (await bucket.get(key))?.arrayBuffer()) ?? new ArrayBuffer(0))).toEqual(new Uint8Array([1, 2, 3]));
    await bucket.delete([key, `media/${crypto.randomUUID()}`]);
    expect(await bucket.get(key)).toBeNull();
    expect(bucket.get("../db.sqlite")).rejects.toThrow("Unexpected storage key");
  });

  test("a path rule in _headers covers what is under it and nothing else", async () => {
    const files = staticFiles(join(ROOT, "public"));
    expect((await files.fetch(`${BASE_URL}/brand/logo.svg`)).headers.get("cache-control")).toBe("public, max-age=86400");
    expect((await files.fetch(`${BASE_URL}/site.webmanifest`)).headers.get("cache-control")).toContain("must-revalidate");
  });
});
