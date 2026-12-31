import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { type Sale, yearInBooks, yearsOf } from "../src/domain/finance";
import { areaOf, botName, countryOf, deviceOf, sourceOf } from "../src/domain/traffic";
import { wibDay, wibDayStart } from "../src/domain/wib";
import { LOCALE_CODES } from "../src/i18n/locales";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { createDb } from "../src/db/client";
import { createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

async function account(email: string, role: string) {
  const cookie = await h.signUp(email);
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
  return cookie;
}
const countsOf = async () => {
  const { results } = await h.db.prepare("SELECT kind, name, count FROM traffic_days").all<{ kind: string; name: string; count: number }>();
  return Object.fromEntries(results.map(({ kind, name, count }) => [name ? `${kind}:${name}` : kind, count]));
};

describe("T-105 what a visit counts as", () => {
  test("site pages lose their language, invitations their name, private links are not counted", () => {
    expect(areaOf("/", LOCALE_CODES)).toEqual({ area: "site", page: "/" });
    expect(areaOf("/fr", LOCALE_CODES)).toEqual({ area: "site", page: "/" });
    expect(areaOf("/fr/pricing", LOCALE_CODES)).toEqual({ area: "site", page: "/pricing" });
    expect(areaOf("/ja/catalog/wedding", LOCALE_CODES)).toEqual({ area: "site", page: "/catalog/wedding" });
    expect(areaOf("/id/wedding-planner", LOCALE_CODES)).toEqual({ area: "site", page: "/wedding-planner" });
    expect(areaOf("/id/blog/when-to-send-invitations", LOCALE_CODES)).toEqual({ area: "site", page: "/blog/when-to-send-invitations" });
    expect(areaOf("/about", LOCALE_CODES)).toEqual({ area: "site", page: "/about" });
    expect(areaOf("/u/budi-dan-ani", LOCALE_CODES)).toEqual({ area: "guest" });
    for (const path of ["/sign/abc123", "/c/budi/K0DE", "/photos/budi", "/app/pages", "/reset-password", "/catalog/wedding/x/card.png", "/health"]) expect(areaOf(path, LOCALE_CODES)).toBeNull();
  });

  test("the site someone came from gets its usual name", () => {
    const from = (referer: string, search = "") => sourceOf({ referer, query: new URLSearchParams(search), ownHost: "wrenletters.online" });
    expect(from("")).toBe("Langsung");
    expect(from("https://www.google.co.id/")).toBe("Google");
    expect(from("https://l.threads.net/?u=x")).toBe("Threads");
    expect(from("https://t.co/abc")).toBe("X");
    expect(from("", "ref=producthunt")).toBe("Product Hunt");
    expect(from("https://www.google.com/", "utm_source=Instagram")).toBe("Instagram");
    expect(from("https://www.blog-nikah.id/secret/path?token=1")).toBe("blog-nikah.id");
    expect(from("https://wrenletters.online/pricing")).toBe("Langsung");
    expect(from("https://wrenletters.online/u/budi-ani")).toBe("Undangan dan kartu tamu");
    expect(from("https://notgoogle.example/")).toBe("notgoogle.example");
    expect(from("", "utm_source=<script>")).toBe("Langsung");
  });

  test("programs are told from people", () => {
    expect(botName({ userAgent: IPHONE, secFetchDest: "" })).toBeNull();
    expect(botName({ userAgent: CHROME, secFetchDest: "document" })).toBeNull();
    expect(botName({ userAgent: CHROME, secFetchDest: "" })).toBe("Menyamar sebagai browser");
    expect(botName({ userAgent: "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)", secFetchDest: "" })).toBe("ChatGPT");
    expect(botName({ userAgent: "curl/8.4.0", secFetchDest: "" })).toBe("Bot lain");
    expect(botName({ userAgent: "", secFetchDest: "" })).toBe("Bot lain");
  });

  test("T-124 Meta's link checkers are told by their network, whatever browser they name", () => {
    const from = (ip: string) => botName({ userAgent: IPHONE, secFetchDest: "document", ip });
    for (const ip of ["173.252.64.0", "173.252.127.255", "57.147.255.255", "2a03:2880:f0ff:1::1", "2803:6087::1"]) expect(from(ip)).toBe("Meta (Facebook, Instagram, Threads)");
    for (const ip of ["", "173.252.128.0", "173.252.63.255", "57.148.0.0", "36.68.1.1", "2a03:2890::1", "2404:c0::1"]) expect(from(ip)).toBeNull();
  });

  test("devices and countries", () => {
    expect([IPHONE, CHROME, ANDROID_TABLET].map(deviceOf)).toEqual(["phone", "desktop", "tablet"]);
    expect(["ID", "XX", "T1", "", "id"].map(countryOf)).toEqual(["ID", "", "", "", ""]);
  });

  test("a day begins at midnight in Jakarta", () => {
    expect(wibDay("2026-12-31T17:00:00.000Z")).toBe("2027-01-01");
    expect(wibDay("2026-12-31T16:59:59.000Z")).toBe("2026-12-31");
    expect(wibDayStart("2027-01-01")).toBe("2026-12-31T17:00:00.000Z");
  });
});

describe("T-105 counting", () => {
  const IP = "203.0.113.7";
  test("one person reading three pages is one visitor; bots, frames and prefetches are not", async () => {
    const phone = { "user-agent": IPHONE, "cf-ipcountry": "ID" };
    await h.request("/", { ip: IP, headers: { ...phone, referer: "https://www.threads.net/" } });
    await h.request("/pricing", { ip: IP, headers: { ...phone, referer: "http://localhost:8787/" } });
    await h.request("/id/pricing", { ip: IP, headers: phone });
    await h.request("/pricing", { ip: "198.51.100.4", headers: { "user-agent": CHROME, "sec-fetch-dest": "document", "cf-ipcountry": "JP" } });
    await h.request("/pricing", { ip: IP, headers: { ...phone, "sec-purpose": "prefetch" } });
    await h.request("/", { ip: IP, headers: { ...phone, "sec-fetch-dest": "iframe" } });
    await h.request("/", { ip: IP, headers: { "user-agent": "Mozilla/5.0 (compatible; ClaudeBot/1.0)" } });
    await h.request("/no-such-page", { ip: IP, headers: phone });
    expect(await countsOf()).toEqual({ visitors: 2, views: 4, "page:/": 1, "page:/pricing": 3, "source:Threads": 1, "source:Langsung": 1, "country:ID": 1, "country:JP": 1, "device:phone": 1, "device:desktop": 1, "bot:Claude": 1 });
  });

  test("no address is stored, and who came is forgotten the next day", async () => {
    const { results } = await h.db.prepare("SELECT * FROM traffic_visitors").all<{ day: string; hash: string }>();
    expect(results).toHaveLength(2);
    for (const { hash } of results) expect(hash).toMatch(/^[0-9a-f]{64}$/);
    const db = createDb(h.db);
    await runDailyJobs(db, "2027-01-10T16:00:00.000Z", h.media);
    expect((await h.db.prepare("SELECT * FROM traffic_visitors").all()).results).toHaveLength(2);
    await runDailyJobs(db, "2027-01-10T18:00:00.000Z", h.media);
    expect((await h.db.prepare("SELECT * FROM traffic_visitors").all()).results).toHaveLength(0);
    expect((await countsOf()).visitors).toBe(2);
  });

  test("every admin reads the totals; customers do not", async () => {
    const support = await account("trafik-support@example.com", "support_admin");
    const customer = await account("trafik-pelanggan@example.com", "customer");
    expect((await h.request("/api/v1/admin/traffic", { cookie: customer })).status).toBe(404);
    expect((await h.request("/api/v1/admin/traffic?days=31", { cookie: support })).status).toBe(400);
    const report = await (await h.request("/api/v1/admin/traffic?days=7", { cookie: support })).json<{ since: string; slots: { at: string; visitors: number; views: number }[]; signUps: number; botVisits: number; pages: unknown[] }>();
    expect(report.slots).toHaveLength(7);
    expect(report.slots.at(-1)).toEqual({ at: "2027-01-10", visitors: 2, views: 4 });
    expect(report).toMatchObject({ since: "2027-01-10", visitors: 2, views: 4, botVisits: 1, pages: [{ name: "/pricing", count: 3 }, { name: "/", count: 1 }] });
  });
});

describe("T-107 the last 24 hours", () => {
  test("counts by the hour in Jakarta, leaves out what is older, and drops old hours", async () => {
    const support = await account("trafik-jam@example.com", "support_admin");
    const old = "INSERT INTO traffic_hours (hour, kind, name, count) VALUES (?, 'visitors', '', ?)";
    await h.db.prepare(old).bind("2027-01-09 11", 5).run();
    await h.db.prepare(old).bind("2027-01-09 10", 50).run();
    await h.db.prepare(old).bind("2027-01-07 10", 500).run();
    // The clock of the harness stands at 03:00 UTC, 10:00 in Jakarta.
    const report = await (await h.request("/api/v1/admin/traffic?days=1", { cookie: support })).json<{ visitors: number; views: number; slots: { at: string; visitors: number; views: number }[] }>();
    expect(report.slots).toHaveLength(24);
    expect(report.slots[0]).toEqual({ at: "2027-01-09 11", visitors: 5, views: 0 });
    expect(report.slots.at(-1)).toEqual({ at: "2027-01-10 10", visitors: 2, views: 4 });
    expect(report).toMatchObject({ visitors: 7, views: 4, pages: [{ name: "/pricing", count: 3 }, { name: "/", count: 1 }] });
    await runDailyJobs(createDb(h.db), "2027-01-10T03:00:00.000Z", h.media);
    expect((await h.db.prepare("SELECT hour FROM traffic_hours WHERE count = 500").all()).results).toHaveLength(0);
    expect((await h.db.prepare("SELECT hour FROM traffic_hours WHERE count = 50").all()).results).toHaveLength(1);
  });
});

describe("T-106 the books", () => {
  const sale = (change: Partial<Sale>): Sale => ({ day: "2026-12-26", items: [{ code: "card", quantity: 1, unitAmount: 20_000 }], amount: 20_000, totalAmount: 20_000, currency: "IDR", ...change });
  test("rupiah and dollars stay apart, and the parts add up to the income", () => {
    const sales = [
      sale({ items: [{ code: "invitation", quantity: 1, unitAmount: 50_000 }, { code: "photo", quantity: 4, unitAmount: 2_000 }, { code: "discount", quantity: 1, unitAmount: -5_800 }], amount: 52_200, totalAmount: 52_317 }),
      sale({ day: "2026-11-02" }),
      sale({ day: "2026-11-03", items: [], amount: 99_000, totalAmount: 99_000 }),
      sale({ day: "2025-12-31" }),
      sale({ currency: "USD", items: [{ code: "card", quantity: 1, unitAmount: 299 }], amount: 299, totalAmount: 299 }),
    ];
    const spending = [{ day: "2026-12-01", category: "server", amount: 60_000, currency: "IDR" }, { day: "2026-12-27", category: "refund", amount: 299, currency: "USD" }] as const;
    const rupiah = yearInBooks("2026", "IDR", sales, spending);
    expect(rupiah.months).toHaveLength(12);
    expect(rupiah.months[11]).toEqual({ month: "2026-12", orders: 1, income: 52_317, discount: 5_800, expense: 60_000, profit: -7_683 });
    expect(rupiah.months[10]).toMatchObject({ orders: 2, income: 119_000 });
    expect(rupiah.parts.reduce((total, { amount }) => total + amount, 0)).toBe(52_317 + 119_000);
    expect(rupiah.parts).toContainEqual({ code: "photo", quantity: 4, amount: 8_000 });
    expect(rupiah.parts).toContainEqual({ code: "unique", quantity: 1, amount: 117 });
    expect(rupiah.categories).toEqual([{ category: "server", amount: 60_000 }]);
    expect(yearInBooks("2026", "USD", sales, spending).months[11]).toMatchObject({ income: 299, expense: 299, profit: 0 });
    expect(yearsOf(["2025-12-31", "2026-11-02"], "2027-01-01")).toEqual(["2027", "2026", "2025"]);
  });

  test("only a super admin sees and writes them, and each change is logged", async () => {
    const support = await account("uang-support@example.com", "support_admin");
    const boss = await account("uang-super@example.com", "super_admin");
    const expense = { day: "2027-01-02", category: "server", note: "VPS, Januari", amount: 90_000, currency: "IDR" };
    expect((await h.request("/api/v1/admin/finance", { cookie: support })).status).toBe(403);
    expect((await h.request("/api/v1/admin/finance/book.csv", { cookie: support })).status).toBe(403);
    expect((await h.request("/api/v1/admin/finance/expenses", { cookie: support, json: expense })).status).toBe(403);

    for (const wrong of [{ amount: 0 }, { amount: 1.5 }, { currency: "EUR" }, { day: "2027-02-30" }, { category: "gaji" }]) expect((await h.request("/api/v1/admin/finance/expenses", { cookie: boss, json: { ...expense, ...wrong } })).status).toBe(400);
    expect((await h.request("/api/v1/admin/finance/expenses", { cookie: boss, json: expense })).status).toBe(200);
    type Report = { year: string; expenses: { id: number; note: string }[]; books: { currency: string; months: { month: string; expense: number }[] }[] };
    const report = async () => (await h.request("/api/v1/admin/finance", { cookie: boss })).json<Report>();
    const first = await report();
    expect(first.year).toBe("2027");
    expect(first.books[0]?.months[0]).toMatchObject({ month: "2027-01", expense: 90_000 });
    const id = first.expenses[0]?.id ?? 0;

    const csv = await (await h.request("/api/v1/admin/finance/book.csv?year=2027", { cookie: boss })).text();
    expect(csv).toContain('2027-01-02,Pengeluaran,Server,"VPS, Januari",IDR,0,90000');
    expect((await h.request(`/api/v1/admin/finance/expenses/${id}`, { method: "PUT", cookie: boss, json: { ...expense, amount: 1_250, currency: "USD" } })).status).toBe(200);
    expect((await report()).books[1]?.months[0]).toMatchObject({ expense: 1_250 });
    expect((await h.request(`/api/v1/admin/finance/expenses/${id}`, { method: "DELETE", cookie: boss })).status).toBe(200);
    expect((await h.request(`/api/v1/admin/finance/expenses/${id}`, { method: "DELETE", cookie: boss })).status).toBe(404);
    expect((await report()).expenses).toEqual([]);
    const { results } = await h.db.prepare("SELECT action FROM audit_logs WHERE action LIKE 'expense.%' OR action = 'finance.export' ORDER BY id").all<{ action: string }>();
    expect(results.map(({ action }) => action)).toEqual(["expense.create", "finance.export", "expense.update", "expense.delete"]);
  });
});
