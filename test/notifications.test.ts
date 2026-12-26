import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { guestDataMail, passwordChangedMail, paymentMail, publishedMail } from "../src/email/templates";
import { resendMailer, type Mail } from "../src/email/mailer";
import { LOCALE_CODES } from "../src/i18n/locales";
import { queueEmail, sendQueuedEmails } from "../src/modules/notifications/notifications.repository";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { findOrderByPublicId, recordPaymentEvent } from "../src/modules/payments/payments.repository";
import { createHarness, outcome, TEST_PASSWORD, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const NOW = "2027-01-10T03:00:00.000Z";
const minutesLater = (minutes: number) => new Date(Date.parse(NOW) + minutes * 60_000).toISOString();
const verification = /Konfirmasi email/;
/** What reached this address, apart from the email every sign-up sends. */
const received = (email: string) => h.outbox.filter((mail) => mail.to === email && !verification.test(mail.subject));
const userId = async (email: string) => (await h.db.prepare("SELECT id FROM user WHERE email = ?").bind(email).first<{ id: string }>())?.id ?? "";
const confirmEmail = (email: string) => h.db.prepare("UPDATE user SET email_verified = 1 WHERE email = ?").bind(email).run();
const queued = (key: string) => h.db.prepare("SELECT status, attempts FROM emails WHERE dedupe_key = ?").bind(key).first<{ status: string; attempts: number }>();

async function wedding(slug: string, options?: { isPaid: boolean }) {
  const email = `${slug}@example.com`;
  const cookie = await h.signUp(email);
  // Opening the dashboard records the reader's language, which the emails follow.
  await h.request("/api/v1/session", { cookie });
  const editor = await h.createPage(cookie, "wedding", slug, options);
  const send = (path: string, json: unknown) => outcome(h.request(`${editor}${path}`, { cookie, json }));
  await send("/people", { role: "groom", fullName: "Budi Santoso" });
  await send("/events", { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" });
  return { email, cookie, editor, send, id: Number(editor.split("/").at(-1)) };
}

async function paidOrder(slug: string, pageId: number, email: string) {
  await h.db
    .prepare(
      `INSERT INTO orders (public_id, user_id, page_id, plan_id, items, amount, total_amount, status, provider, provider_ref, checkout_url, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, 3, '[{"code":"invitation","quantity":1,"unitAmount":35000}]', 35000, 35123, 'pending', 'nyecan', ?, 'https://pay.example.test/c', ?, ?, ?)`,
    )
    .bind(`SRI-${slug}`, await userId(email), pageId, `inv_${slug}`, minutesLater(60), NOW, NOW)
    .run();
  const db = createDb(h.db);
  const order = await findOrderByPublicId(db, `SRI-${slug}`);
  const pay = (event: string) => recordPaymentEvent(db, { providerEventId: event, eventType: "invoice.paid", outcome: "fulfilled", orderId: order?.id ?? null, payloadJson: "{}", receivedAt: NOW }, order);
  return { db, pay };
}

const collect = (into: Mail[]) => async (mail: Mail) => {
  into.push(mail);
};

describe("T-055 payment email", () => {
  test("one email with receipt, total and page address, however often the payment is reported", async () => {
    const { id, email } = await wedding("surel-lunas", { isPaid: false });
    const { db, pay } = await paidOrder("surel-lunas", id, email);
    await pay("evt_a");
    await pay("evt_b");
    const sent: Mail[] = [];
    expect(await sendQueuedEmails(db, collect(sent), "https://wrenletters.online", NOW)).toEqual({ sent: 1, failed: 0 });
    await sendQueuedEmails(db, collect(sent), "https://wrenletters.online", minutesLater(60));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: email, idempotencyKey: "payment:SRI-surel-lunas" });
    expect(sent[0]?.subject).toMatch(/^Pembayaran diterima, INV-surel-lunas/);
    expect(sent[0]?.text).toContain("35.123");
    expect(sent[0]?.text).toContain("https://wrenletters.online/u/surel-lunas");
    expect(sent[0]?.text).toContain(`https://wrenletters.online/app/pages/${id}/receipts/SRI-surel-lunas`);
  });

  test("a payment for an unfinished page says that it is still a draft", async () => {
    const email = "surel-draft@example.com";
    const cookie = await h.signUp(email);
    await h.request("/api/v1/session", { cookie });
    const id = Number((await h.createPage(cookie, "wedding", "surel-draft", { isPaid: false })).split("/").at(-1));
    const { db, pay } = await paidOrder("surel-draft", id, email);
    await pay("evt_draft");
    const sent: Mail[] = [];
    await sendQueuedEmails(db, collect(sent), "https://wrenletters.online", NOW);
    expect(sent[0]?.text).toContain("belum terbit");
    expect(sent[0]?.text).not.toContain("/u/surel-draft");
  });

  test("a failed email is tried again later, and given up in the end; the payment stands", async () => {
    const { id, email } = await wedding("surel-gagal", { isPaid: false });
    const { db, pay } = await paidOrder("surel-gagal", id, email);
    await pay("evt_fail");
    const key = "payment:SRI-surel-gagal";
    const broken = async () => {
      throw new Error("Resend is down");
    };
    expect(await sendQueuedEmails(db, broken, "https://wrenletters.online", NOW)).toEqual({ sent: 0, failed: 1 });
    expect(await queued(key)).toEqual({ status: "pending", attempts: 1 });
    // Not due yet.
    expect(await sendQueuedEmails(db, broken, "https://wrenletters.online", minutesLater(5))).toEqual({ sent: 0, failed: 0 });
    for (let day = 1; day <= 8; day += 1) await sendQueuedEmails(db, broken, "https://wrenletters.online", minutesLater(day * 24 * 60 * 4));
    expect(await queued(key)).toEqual({ status: "failed", attempts: 9 });
    expect((await h.db.prepare("SELECT status FROM orders WHERE public_id = 'SRI-surel-gagal'").first<{ status: string }>())?.status).toBe("paid");
  });

  test("two runs at the same time send it once", async () => {
    const { id, email } = await wedding("surel-serentak", { isPaid: false });
    const { db, pay } = await paidOrder("surel-serentak", id, email);
    await pay("evt_same");
    const sent: Mail[] = [];
    await Promise.all([1, 2].map(() => sendQueuedEmails(db, collect(sent), "https://wrenletters.online", NOW)));
    expect(sent.filter((mail) => mail.to === email)).toHaveLength(1);
  });
});

describe("T-055 published email", () => {
  test("goes out the first time only, to a confirmed address", async () => {
    const { email, cookie, editor, send } = await wedding("surel-terbit");
    await confirmEmail(email);
    expect(await send("/publish", {})).toBe("ok");
    expect(received(email).map((mail) => mail.text.includes("http://localhost:8787/u/surel-terbit"))).toEqual([true]);
    expect(await outcome(h.request(`${editor}/unpublish`, { cookie, json: {} }))).toBe("ok");
    expect(await send("/publish", {})).toBe("ok");
    expect(received(email)).toHaveLength(1);
  });

  test("an address nobody confirmed gets none", async () => {
    const { email, send, id } = await wedding("surel-asing");
    expect(await send("/publish", {})).toBe("ok");
    expect(received(email)).toHaveLength(0);
    expect((await queued(`published:${id}`))?.status).toBe("skipped");
  });
});

describe("T-055 password email", () => {
  test("a change in the dashboard and a reset by link are both reported, in the owner's language", async () => {
    const email = "surel-sandi@example.com";
    const cookie = await h.signUp(email);
    expect((await h.request("/api/v1/session", { cookie, headers: { "Accept-Language": "en" } })).status).toBe(200);
    const next = crypto.randomUUID();
    expect(await outcome(h.request("/api/v1/account/password", { cookie, json: { currentPassword: crypto.randomUUID(), newPassword: next } }))).toBe("invalid_credentials");
    expect(received(email)).toHaveLength(0);
    expect(await outcome(h.request("/api/v1/account/password", { cookie, json: { currentPassword: TEST_PASSWORD, newPassword: next } }))).toBe("ok");
    expect(received(email).map((mail) => mail.subject)).toEqual(["Your password was changed | Wrenletters"]);
    expect(received(email)[0]?.text).not.toContain(next);

    h.setNow(minutesLater(1));
    await h.request("/forgot-password", { form: { email }, ip: "192.0.2.50" });
    const token = new URL(h.mailedLink(email, "/reset-password"), "http://x").searchParams.get("token") ?? "";
    await h.request("/reset-password", { form: { token, password: crypto.randomUUID() } });
    h.setNow(NOW);
    expect(received(email).filter((mail) => mail.subject.startsWith("Your password was changed"))).toHaveLength(2);
  });
});

describe("T-055 guest data notice", () => {
  test("goes out once, a week ahead, only while there is guest data to lose", async () => {
    const db = createDb(h.db);
    const full = await wedding("surel-tamu");
    const empty = await wedding("surel-tanpa-tamu");
    expect(await full.send("/publish", {})).toBe("ok");
    expect(await empty.send("/publish", {})).toBe("ok");
    expect(await full.send("/recipients", { name: "Paman Joko" })).toBe("ok");
    await h.db.prepare("UPDATE pages SET status = 'archived', archived_at = ? WHERE id IN (?, ?)").bind(NOW, full.id, empty.id).run();
    const dayAfter = (days: number, hours = 0) => minutesLater((days * 24 + hours) * 60);
    await runDailyJobs(db, dayAfter(82), h.media);
    const sent: Mail[] = [];
    const deliver = (now: string) => sendQueuedEmails(db, collect(sent), "https://wrenletters.online", now);
    await deliver(dayAfter(82, 9));
    expect(sent).toHaveLength(0);
    await runDailyJobs(db, dayAfter(84), h.media);
    await deliver(dayAfter(84, 1));
    // In the middle of the night in Jakarta it still waits.
    expect(sent).toHaveLength(0);
    await deliver(dayAfter(84, 9));
    await runDailyJobs(db, dayAfter(85), h.media);
    await deliver(dayAfter(85, 9));
    expect(sent.map((mail) => mail.to)).toEqual([full.email]);
    expect(sent[0]?.text).toContain("10 April 2027");
  });

  test("is dropped when the owner deleted the data first", async () => {
    const { id, email } = await wedding("surel-terhapus");
    const db = createDb(h.db);
    await queueEmail(db, { kind: "guest_data", dedupeKey: "guest-data:uji", userId: await userId(email), pageId: id }, NOW);
    const sent: Mail[] = [];
    await sendQueuedEmails(db, collect(sent), "https://wrenletters.online", NOW);
    expect(sent).toHaveLength(0);
    expect((await queued("guest-data:uji"))?.status).toBe("skipped");
  });
});

describe("T-055 texts", () => {
  const to = { name: "Ani", email: "ani@example.com" };

  test("every language has its own wording and keeps the inserted values", () => {
    const seen = new Set<string>();
    for (const locale of LOCALE_CODES) {
      const mails = [
        paymentMail(to, locale, { receipt: "INV-7982ADAE", title: "Budi & Ani", totalAmount: 45_123, currency: "IDR", receiptUrl: "https://x/r", pageUrl: "https://x/u/a" }),
        publishedMail(to, locale, "Budi & Ani", "https://x/u/a"),
        passwordChangedMail(to, locale, "https://x/f"),
        guestDataMail(to, locale, "Budi & Ani", "2027-04-10T03:00:00.000Z", "https://x/g"),
      ];
      expect(mails[0]?.subject).toContain("INV-7982ADAE");
      expect(mails[1]?.subject).toContain("Budi & Ani");
      expect(mails[3]?.text).toContain("Budi & Ani");
      for (const mail of mails) {
        expect(mail.text).toContain("Ani");
        expect(mail.html).toContain('<img src="https://x/brand/icon-192.png" alt=""');
        expect(mail.html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
        expect(mail.html).not.toMatch(/undefined|false|Budi & Ani/);
        seen.add(mail.text);
      }
    }
    expect(seen.size).toBe(LOCALE_CODES.length * 4);
  });

  test("a title cannot add markup or another header, and Resend gets the key against doubles", async () => {
    const mail = publishedMail(to, "id", "Budi\r\nBcc: x@example.com <img src=x>", "https://x/u/a");
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.html).not.toContain("<img src=x");
    let headers = new Headers();
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      headers = new Headers(init.headers);
      return new Response("{}");
    }) as unknown as typeof fetch;
    await resendMailer("re_test", "x@wrenletters.online", fakeFetch)({ ...mail, idempotencyKey: "published:1" });
    expect(headers.get("Idempotency-Key")).toBe("published:1");
  });
});
