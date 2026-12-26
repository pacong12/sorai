import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { createHarness, outcome, previewOf, TEST_PASSWORD, type Harness } from "./harness";

let h: Harness;
// Miniflare startup and scrypt password hashing exceed bun's 5 s default on cold runs.
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");

async function publishedWedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung Serbaguna", address: "Jl. Mawar 1" },
  });
  const publish = await h.request(`${editor}/publish`, { cookie, json: {} });
  expect(await outcome(publish)).toBe("ok");
  return { cookie, editor };
}

type RecipientList = { recipients: { id: number; name: string; phone: string | null; link: string; whatsappUrl: string }[] };

async function recipientNamed(cookie: string, editor: string, name: string) {
  const { recipients } = await (await h.request(`${editor}/recipients`, { cookie })).json<RecipientList>();
  const found = recipients.find((recipient) => recipient.name === name);
  if (!found) throw new Error(`no recipient ${name}`);
  return { ...found, path: new URL(found.link).pathname, code: found.link.slice(-8).toUpperCase() };
}

describe("AC-01 accounts", () => {
  test("sign-up signs the user in and lands on the dashboard", async () => {
    const res = await h.request("/api/v1/auth/register", { json: { name: "Baru", email: "baru@example.com", password: TEST_PASSWORD }, ip: "198.51.100.1" });
    expect(res.status).toBe(201);
    const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const session = await h.request("/api/v1/session", { cookie });
    expect(session.status).toBe(200);
    expect((await session.json<{ user: { email: string } }>()).user.email).toBe("baru@example.com");
  });
  test("a duplicate email is refused", async () => {
    await h.signUp("dobel@example.com");
    const res = await h.request("/api/v1/auth/register", { json: { name: "X", email: "DOBEL@example.com", password: TEST_PASSWORD } });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "email_taken" });
  });
  test("the dashboard requires a session", async () => {
    const res = await h.request("/dashboard/p/1/preview");
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/app/login");
    expect((await h.request("/api/v1/pages/1")).status).toBe(401);
  });
  test("the old editor addresses open the same tab in the dashboard", async () => {
    const cookie = await h.signUp("alamat-lama@example.com");
    const location = async (path: string) => (await h.request(path, { cookie })).headers.get("Location");
    expect(await location("/dashboard/p/7")).toBe("/app/pages/7");
    for (const tab of ["recipients", "responses", "checkin"]) expect(await location(`/dashboard/p/7/${tab}`)).toBe(`/app/pages/7/${tab}`);
    expect((await h.request("/dashboard/p/7/lain", { cookie })).status).toBe(404);
  });
  test("the old sign-in addresses open the SPA screens and keep their message", async () => {
    expect((await h.request("/login?msg=ok_password_reset")).headers.get("Location")).toBe("/app/login?msg=ok_password_reset");
    expect((await h.request("/register")).headers.get("Location")).toBe("/app/register");
  });
});

describe("Sprint 1 auth throttling", () => {
  const T0 = "2027-01-10T03:00:00.000Z";
  const login = (email: string, password: string, ip: string) => h.request("/api/v1/auth/login", { json: { email, password }, ip });
  const attempts = async (scope: string) =>
    (await h.db.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE scope = ?").bind(scope).first<{ n: number }>())?.n ?? 0;

  test("ten failed logins lock the email for 15 minutes, even with the right password", async () => {
    await h.signUp("kunci@example.com");
    for (let i = 1; i <= 10; i++) expect((await login("kunci@example.com", crypto.randomUUID(), `198.51.100.${i}`)).status).toBe(401);
    const locked = await login("KUNCI@example.com", TEST_PASSWORD, "198.51.100.50");
    expect(locked.status).toBe(429);
    expect(await locked.json()).toEqual({ error: "login_locked" });
    h.setNow("2027-01-10T03:16:00.000Z");
    try {
      expect((await login("kunci@example.com", TEST_PASSWORD, "198.51.100.51")).status).toBe(200);
    } finally {
      h.setNow(T0);
    }
  });

  test("thirty failed logins from one IP lock that IP across emails", async () => {
    for (let i = 1; i <= 30; i++) await login(`tidak-ada-${i}@example.com`, crypto.randomUUID(), "198.51.100.200");
    expect((await login("lain@example.com", crypto.randomUUID(), "198.51.100.200")).status).toBe(429);
    expect((await login("lain@example.com", crypto.randomUUID(), "198.51.100.201")).status).toBe(401);
  });

  test("one IP can register five accounts per hour", async () => {
    const register = (n: number) =>
      h.request("/api/v1/auth/register", { json: { name: "Tamu", email: `daftar-${n}@example.com`, password: TEST_PASSWORD }, ip: "203.0.113.9" });
    for (let n = 1; n <= 5; n++) expect((await register(n)).status).toBe(201);
    const locked = await register(6);
    expect(locked.status).toBe(429);
    expect(await locked.json()).toEqual({ error: "register_locked" });
  });

  test("the daily job purges attempts older than the longest window", async () => {
    expect(await attempts("login_ip")).toBeGreaterThan(0);
    await runDailyJobs(createDb(h.db), "2027-01-10T05:00:00.000Z", h.media);
    expect(await attempts("login_ip")).toBe(0);
    expect(await attempts("register_ip")).toBe(0);
  });

  test("the unused Better Auth HTTP endpoints are not exposed", async () => {
    expect((await h.request("/api/auth/sign-up/email", { form: { email: "x@example.com", password: TEST_PASSWORD, name: "X" } })).status).toBe(404);
    expect((await h.request("/api/auth/get-session")).status).toBe(404);
  });
});

describe("F-31 password reset and email verification", () => {
  test("sign-up mails a verification link that confirms the email", async () => {
    const cookie = await h.signUp("verif@example.com");
    const verified = async () => (await (await h.request("/api/v1/session", { cookie })).json<{ user: { emailVerified: boolean } }>()).user.emailVerified;
    expect(await verified()).toBe(false);
    const link = h.mailedLink("verif@example.com", "/verify-email");
    const res = await h.request(link, { cookie });
    expect(res.headers.get("Location")).toBe("/app/?msg=ok_email_verified");
    expect(await verified()).toBe(true);
  });

  test("a forged verification token is refused", async () => {
    expect(msg(await h.request("/verify-email?token=palsu"))).toBe("token_invalid");
  });

  test("an unknown email gets the same answer and no mail", async () => {
    const before = h.outbox.length;
    const res = await h.request("/forgot-password", { form: { email: "tidak-terdaftar@example.com" }, ip: "192.0.2.1" });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Kalau email itu terdaftar");
    expect(h.outbox.length).toBe(before);
  });

  test("a reset link sets a new password once and signs out old sessions", async () => {
    const newPassword = crypto.randomUUID();
    const oldCookie = await h.signUp("lupa@example.com");
    const sent = await h.request("/forgot-password", { form: { email: "LUPA@example.com" }, ip: "192.0.2.2" });
    expect(await sent.text()).toContain("Kalau email itu terdaftar");
    const link = h.mailedLink("lupa@example.com", "/reset-password");
    expect((await h.request(link)).status).toBe(200);
    const token = new URL(link, "http://x").searchParams.get("token") ?? "";
    expect(msg(await h.request("/reset-password", { form: { token, password: newPassword } }))).toBe("ok_password_reset");
    expect((await h.request("/api/v1/session", { cookie: oldCookie })).status).toBe(401);
    expect((await h.request("/api/v1/auth/login", { json: { email: "lupa@example.com", password: TEST_PASSWORD }, ip: "192.0.2.3" })).status).toBe(401);
    expect((await h.request("/api/v1/auth/login", { json: { email: "lupa@example.com", password: newPassword }, ip: "192.0.2.3" })).status).toBe(200);
    expect((await h.request("/reset-password", { form: { token, password: crypto.randomUUID() } })).status).toBe(400);
  });

  test("reset requests are limited to three per email per hour", async () => {
    for (let i = 1; i <= 3; i++) expect((await h.request("/forgot-password", { form: { email: "batas-reset@example.com" }, ip: `192.0.2.${10 + i}` })).status).toBe(200);
    expect((await h.request("/forgot-password", { form: { email: "batas-reset@example.com" }, ip: "192.0.2.20" })).status).toBe(429);
  });

  test("verification resends are limited to three per hour", async () => {
    const cookie = await h.signUp("kirim-ulang@example.com");
    const resend = () => h.request("/api/v1/account/verification", { cookie, method: "POST" });
    for (let i = 1; i <= 3; i++) expect((await resend()).status).toBe(200);
    expect((await resend()).status).toBe(429);
  });
});

describe("security", () => {
  test("POST from another origin is rejected (CSRF)", async () => {
    const form = await h.request("/logout", { form: {}, origin: "https://evil.test" });
    expect(form.status).toBe(403);
    const json = await h.request("/api/v1/auth/register", { json: { name: "X", email: "csrf@example.com", password: TEST_PASSWORD }, origin: "https://evil.test" });
    expect(json.status).toBe(403);
  });
  test("another user's page answers 404", async () => {
    const owner = await h.signUp("pemilik-a@example.com");
    const editor = await h.createPage(owner, "birthday", "ultah-rahasia");
    const stranger = await h.signUp("orang-lain@example.com");
    for (const path of ["", "/recipients", "/recipients.csv", "/responses", "/checkin", "/bill", "/receipts/SRI-X"]) {
      const res = await h.request(`${editor}${path}`, { cookie: stranger });
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: "not_found" });
    }
    expect((await h.request(previewOf(editor), { cookie: stranger })).status).toBe(404);
  });
  test("page changes from another origin are rejected", async () => {
    const cookie = await h.signUp("asal-lain@example.com");
    const editor = await h.createPage(cookie, "birthday", "ultah-asal");
    expect((await h.request(`${editor}/people`, { cookie, json: { role: "celebrant", fullName: "X" }, origin: "https://evil.test" })).status).toBe(403);
    expect((await h.request(`${editor}/people/1`, { cookie, method: "DELETE", origin: "https://evil.test" })).status).toBe(403);
  });
  test("the page API never returns the check-in PIN hash", async () => {
    const cookie = await h.signUp("rahasia-pin@example.com");
    const editor = await h.createPage(cookie, "wedding", "rahasia-pin");
    await h.db.prepare("UPDATE pages SET checkin_pin_hash = 'hash-rahasia' WHERE slug = 'rahasia-pin'").run();
    for (const path of ["", "/checkin", "/recipients", "/bill"]) expect(await (await h.request(`${editor}${path}`, { cookie })).text()).not.toContain("hash-rahasia");
  });
  test("reserved and taken slugs are refused", async () => {
    const cookie = await h.signUp("slug@example.com");
    const create = (slug: string) => h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug } });
    expect((await create("admin")).status).toBe(422);
    await h.createPage(cookie, "wedding", "sudah-ada");
    expect((await create("sudah-ada")).status).toBe(409);
  });
});

describe("AC-02 publishing", () => {
  test("an unpublished page is hidden and an incomplete one cannot publish", async () => {
    const cookie = await h.signUp("draf@example.com");
    const editor = await h.createPage(cookie, "wedding", "masih-draf");
    expect((await h.request("/u/masih-draf")).status).toBe(404);
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("needs_person");
  });
  test("a complete invitation publishes and is publicly readable", async () => {
    await publishedWedding("budi-ani");
    const res = await h.request("/u/budi-ani");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Budi Santoso");
    expect(html).toContain("Sabtu, 13 Februari 2027 · 19.00 – selesai WIB");
    expect(html).toContain('name="robots" content="noindex, nofollow"');
  });
  test("F-04 an existing row can be edited, but not another page's row", async () => {
    const { cookie, editor } = await publishedWedding("nikah-ubah");
    const row = await h.db
      .prepare("SELECT p.id FROM page_people p JOIN pages g ON g.id = p.page_id WHERE g.slug = 'nikah-ubah'")
      .first<{ id: number }>();
    const edited = await h.request(`${editor}/people/${row?.id}`, { method: "PUT", cookie, json: { role: "groom", fullName: "Budi S. Wijaya" } });
    expect(await outcome(edited)).toBe("ok");
    expect(await (await h.request("/u/nikah-ubah")).text()).toContain("Budi S. Wijaya");

    const other = await publishedWedding("nikah-lain");
    const foreign = await h.request(`${other.editor}/people/${row?.id}`, { method: "PUT", cookie: other.cookie, json: { role: "groom", fullName: "Penyusup" } });
    expect(foreign.status).toBe(404);
  });
  test("javascript: map links are refused", async () => {
    const cookie = await h.signUp("peta@example.com");
    const editor = await h.createPage(cookie, "wedding", "peta-jahat");
    const res = await h.request(`${editor}/events`, {
      cookie,
      json: { title: "Akad", startsAt: "2027-02-13T09:00", timezone: "Asia/Jakarta", venueName: "Masjid", address: "Jl. A", mapsUrl: "javascript:alert(1)" },
    });
    expect(await outcome(res)).toBe("maps_url_invalid");
  });
});

describe("AC-03 / AC-04 recipients and RSVP", () => {
  test("pasted lines create personal links and RSVP is one row per recipient", async () => {
    const { cookie, editor } = await publishedWedding("nikah-rsvp");
    const imported = await h.request(`${editor}/recipients/import`, { cookie, json: { lines: "Pak Joko, 0812-3456-7890\nBu Siti" } });
    expect(await imported.json()).toEqual({ added: 2, completed: 0, skipped: 0, rejected: [] });
    const { path, code, phone, whatsappUrl } = await recipientNamed(cookie, editor, "Pak Joko");
    expect(phone).toBe("6281234567890");
    expect(whatsappUrl).toStartWith("https://wa.me/6281234567890?text=Kepada%20Yth.%20Pak%20Joko");

    const page = await (await h.request(path)).text();
    expect(page).toContain("Kepada Yth.");

    await h.request("/u/nikah-rsvp/rsvp", { form: { to: code, attendance: "yes", pax: "2" } });
    await h.request("/u/nikah-rsvp/rsvp", { form: { to: code, attendance: "no", pax: "1" } });
    const rows = await h.db.prepare("SELECT attendance, pax FROM rsvps WHERE recipient_id IS NOT NULL").all();
    expect(rows.results).toEqual([{ attendance: "no", pax: 0 }]);

    const overQuota = await h.request("/u/nikah-rsvp/rsvp", { form: { to: code, attendance: "yes", pax: "5" } });
    expect(msg(overQuota)).toBe("pax_over_quota");
  });
  test("unreadable pasted lines are returned with their line number", async () => {
    const { cookie, editor } = await publishedWedding("nikah-sebagian");
    const res = await h.request(`${editor}/recipients/import`, { cookie, json: { lines: "Ani\nBudi, 12" } });
    expect(await res.json()).toMatchObject({ added: 1, rejected: [{ line: 2, text: "Budi, 12" }] });
    expect(await outcome(h.request(`${editor}/recipients/import`, { cookie, json: { lines: "Budi, 12" } }))).toBe("import_empty");
  });
  test("PRD §7 a published page takes 300 recipients, all or nothing, until the larger list is paid", async () => {
    const { cookie, editor } = await publishedWedding("nikah-batas");
    await h.db.prepare("UPDATE pages SET granted_items = json_remove(granted_items, '$.recipients') WHERE slug = 'nikah-batas'").run();
    const lines = Array.from({ length: 301 }, (_, i) => `Tamu ${i + 1}`);
    const add = (count: number) => outcome(h.request(`${editor}/recipients/import`, { cookie, json: { lines: lines.slice(0, count).join("\n") } }));
    expect(await add(301)).toBe("recipient_limit");
    const stored = await h.db
      .prepare("SELECT COUNT(*) AS n FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'nikah-batas'")
      .first<{ n: number }>();
    expect(stored?.n).toBe(0);
    expect(await add(300)).toBe("ok");
    const one = () => outcome(h.request(`${editor}/recipients`, { cookie, json: { name: "Tamu 301" } }));
    expect(await one()).toBe("recipient_limit");
    await h.request(`${editor}/unpublish`, { cookie, json: {} });
    expect(await one()).toBe("ok");
    const { bill } = await (await h.request(editor, { cookie })).json<{ bill: { lines: unknown[] } }>();
    expect(bill.lines).toEqual([{ code: "recipients", quantity: 1, unitAmount: 15_000 }]);
  });

  test("cards do not accept RSVP", async () => {
    const cookie = await h.signUp("kartu@example.com");
    const editor = await h.createPage(cookie, "eid_fitr", "lebaran-budi");
    await h.request(`${editor}/details`, {
      method: "PUT",
      cookie,
      json: { lockVersion: 0, title: "Selamat Idulfitri", senderName: "Keluarga Budi", message: "Mohon maaf lahir dan batin", openingText: "", closingText: "", allowWishes: true },
    });
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    expect((await h.request("/u/lebaran-budi/rsvp", { form: { name: "A", attendance: "yes", pax: "1" } })).status).toBe(404);
  });
  test("a stale lock version is a conflict", async () => {
    const cookie = await h.signUp("konflik@example.com");
    const editor = await h.createPage(cookie, "birthday", "ultah-konflik");
    const form = { lockVersion: 0, title: "A", senderName: "", openingText: "", closingText: "", allowWishes: true };
    expect(await outcome(h.request(`${editor}/details`, { method: "PUT", cookie, json: form }))).toBe("ok");
    expect(await outcome(h.request(`${editor}/details`, { method: "PUT", cookie, json: form }))).toBe("conflict");
  });
});

describe("AC-05 wishes", () => {
  test("are escaped, hideable and rate limited per IP", async () => {
    const { cookie, editor } = await publishedWedding("nikah-ucapan");
    await h.request("/u/nikah-ucapan/wishes", { ip: "1.1.1.1", form: { name: "<script>x</script>", message: "Selamat!" } });
    const html = await (await h.request("/u/nikah-ucapan")).text();
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;x&lt;/script&gt;");

    for (let i = 0; i < 4; i++) await h.request("/u/nikah-ucapan/wishes", { ip: "2.2.2.2", form: { name: "A", message: `m${i}` } });
    await h.request("/u/nikah-ucapan/wishes", { ip: "2.2.2.2", form: { name: "A", message: "m4" } });
    const sixth = await h.request("/u/nikah-ucapan/wishes", { ip: "2.2.2.2", form: { name: "A", message: "m5" } });
    expect(msg(sixth)).toBe("rate_limited");

    const wish = await h.db.prepare("SELECT id FROM wishes WHERE message = 'Selamat!'").first<{ id: number }>();
    await h.request(`${editor}/wishes/${wish?.id}`, { method: "PUT", cookie, json: { isHidden: true } });
    expect(await (await h.request("/u/nikah-ucapan")).text()).not.toContain("Selamat!");
  });
});

describe("BR-04 archived pages", () => {
  test("stay readable but stop collecting responses", async () => {
    await publishedWedding("nikah-arsip");
    await runDailyJobs(createDb(h.db), "2028-03-01T00:00:00.000Z", h.media);
    const res = await h.request("/u/nikah-arsip");
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain("Konfirmasi kehadiran");
    expect(msg(await h.request("/u/nikah-arsip/rsvp", { form: { name: "A", attendance: "yes", pax: "1" } }))).toBe("closed");
  });
});
