import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { daysOfYear, isDayOfYear } from "../src/domain/birthday";
import type { Mail } from "../src/email/mailer";
import { queueReminders } from "../src/modules/contacts/contacts.repository";
import { sendQueuedEmails } from "../src/modules/notifications/notifications.repository";
import { createHarness, outcome, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const OFF = { wantsNews: false, wantsWhatsapp: false, whatsapp: "", country: "ID", birthday: "" };
const save = (cookie: string, choice: object) => outcome(h.request("/api/v1/account/contact", { method: "PUT", cookie, json: { ...OFF, ...choice } }));
const load = async (cookie: string) => (await h.request("/api/v1/account/contact", { cookie })).json<{ wantsNews: boolean; whatsapp: string | null; birthday: string | null }>();
const verify = (email: string) => h.db.prepare("UPDATE user SET email_verified = 1 WHERE email = ?").bind(email).run();
/** What the daily job and the next mail run send at this moment. */
async function sentAt(now: string): Promise<Mail[]> {
  const sent: Mail[] = [];
  const db = createDb(h.db);
  await queueReminders(db, now);
  await sendQueuedEmails(db, async (mail) => void sent.push(mail), "https://example.test", new Date(Date.parse(now) + 9 * 3_600_000).toISOString());
  return sent;
}

describe("T-089 what customers let us do", () => {
  test("everything is off until they say yes, and a no removes the number", async () => {
    const cookie = await h.signUp("izin@example.com");
    expect(await load(cookie)).toMatchObject({ wantsNews: false, whatsapp: null, birthday: null });
    expect(await save(cookie, { wantsNews: true, wantsWhatsapp: true, whatsapp: "0812 3456 7890", birthday: "02-29" })).toBe("ok");
    expect(await load(cookie)).toMatchObject({ wantsNews: true, whatsapp: "6281234567890", birthday: "02-29" });
    expect(await save(cookie, { wantsWhatsapp: true, whatsapp: "123" })).toBe("phone_invalid");
    for (const birthday of ["02-30", "13-01", "05-", "1990-05-01"]) expect(await save(cookie, { birthday })).toBe("invalid_input");
    expect(await save(cookie, { whatsapp: "0812 3456 7890" })).toBe("ok");
    expect(await load(cookie)).toMatchObject({ wantsNews: false, whatsapp: null, birthday: null });
  });

  test("the box at sign-up counts only when it was ticked", async () => {
    const register = (email: string, extra: object) => h.request("/api/v1/auth/register", { method: "POST", json: { name: "Ann", email, password: crypto.randomUUID(), ...extra } });
    expect((await register("centang@example.com", { wantsNews: true })).status).toBe(201);
    expect((await register("polos@example.com", {})).status).toBe(201);
    const { results } = await h.db.prepare("SELECT u.email FROM contacts c JOIN user u ON u.id = c.user_id WHERE c.news_since IS NOT NULL AND u.email IN ('centang@example.com', 'polos@example.com')").all();
    expect(results).toEqual([{ email: "centang@example.com" }]);
  });

  test("days of the year, with 29 February", () => {
    expect([isDayOfYear("02-29"), isDayOfYear("04-31"), isDayOfYear("00-10")]).toEqual([true, false, false]);
    expect(daysOfYear("2027-02-27", "2027-03-01")).toEqual(["02-27", "02-28", "02-29", "03-01"]);
    expect(daysOfYear("2028-02-28", "2028-02-29")).toEqual(["02-28", "02-29"]);
  });
});

describe("T-089 reminders", () => {
  test("a draft is mentioned once, only to someone who asked and confirmed their email", async () => {
    const people = await Promise.all(["mau", "tidak", "belum"].map(async (name) => ({ email: `draf-${name}@example.com`, cookie: await h.signUp(`draf-${name}@example.com`), name })));
    for (const { cookie, name } of people) await h.createPage(cookie, "wedding", `draf-${name}`);
    for (const { cookie, email, name } of people) {
      if (name !== "tidak") await save(cookie, { wantsNews: true });
      await h.db.prepare("UPDATE user SET email_verified = ? WHERE email = ?").bind(name === "belum" ? 0 : 1, email).run();
    }
    await h.db.prepare("UPDATE pages SET updated_at = '2027-03-01T00:00:00.000Z', title = 'Ani & Budi' WHERE slug LIKE 'draf-%'").run();
    expect(await sentAt("2027-03-02T18:00:00.000Z")).toHaveLength(0);
    const [mail, ...others] = await sentAt("2027-03-03T18:00:00.000Z");
    expect(others).toHaveLength(0);
    expect(mail).toMatchObject({ to: "draf-mau@example.com", subject: expect.stringContaining("Ani & Budi") });
    expect(await sentAt("2027-03-04T18:00:00.000Z")).toHaveLength(0);

    // The link in the email: opening it changes nothing, pressing the button does, also from the server of a mail program.
    const link = /\/unsubscribe\/[\w-]+/.exec(mail?.text ?? "")?.[0] ?? "";
    expect(mail?.headers).toEqual({ "List-Unsubscribe": `<https://example.test${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });
    const cookie = people[0]?.cookie ?? "";
    expect((await h.request(link)).status).toBe(200);
    expect((await load(cookie)).wantsNews).toBe(true);
    expect((await h.request(link, { form: { "List-Unsubscribe": "One-Click" } })).status).toBe(200);
    expect((await load(cookie)).wantsNews).toBe(false);
    expect((await h.request("/unsubscribe/unknown", { form: {} })).status).toBe(200);
  });

  test("a wedding comes back a month before its day in later years, a graduation does not", async () => {
    const cookie = await h.signUp("jadi@example.com");
    await verify("jadi@example.com");
    await save(cookie, { wantsNews: true, birthday: "09-15" });
    for (const [occasion, slug] of [["wedding", "jadi-nikah"], ["graduation", "jadi-wisuda"]] as const) {
      const page = await h.createPage(cookie, occasion, slug);
      await h.request(`${page}/events`, { cookie, json: { title: "Acara", startsAt: "2027-06-12T16:00", timezone: "Asia/Jakarta", venueName: "Aula", address: "Jalan" } });
    }
    await h.db.prepare("UPDATE pages SET status = 'archived', title = slug, updated_at = '2027-06-20T00:00:00.000Z' WHERE slug LIKE 'jadi-%'").run();
    // Before the wedding itself there is nothing to remember.
    expect(await sentAt("2027-05-12T18:00:00.000Z")).toHaveLength(0);
    const mails = await sentAt("2028-05-12T18:00:00.000Z");
    expect(mails.map(({ to, subject }) => [to, subject.includes("12")])).toEqual([["jadi@example.com", true]]);
    expect(mails[0]?.text).toContain("jadi-nikah");
    expect(await sentAt("2028-05-13T18:00:00.000Z")).toHaveLength(0);
    expect(await sentAt("2028-09-14T18:00:00.000Z")).toHaveLength(1);
  });

  test("someone who changed their mind after it was queued gets nothing", async () => {
    const cookie = await h.signUp("batal@example.com");
    await verify("batal@example.com");
    await save(cookie, { wantsNews: true, birthday: "10-20" });
    const db = createDb(h.db);
    await queueReminders(db, "2028-10-19T18:00:00.000Z");
    await save(cookie, { birthday: "10-20" });
    expect(await sentAt("2028-10-19T18:30:00.000Z")).toHaveLength(0);
  });
});

describe("T-089 the contact list", () => {
  test("only a super admin sees it, and only the way of contact that was allowed", async () => {
    const only = await h.signUp("hanya-wa@example.com");
    await save(only, { wantsWhatsapp: true, whatsapp: "+6281234567891" });
    const cookie = await h.signUp("kepala@example.com");
    const as = (role: string) => h.db.prepare("UPDATE user SET platform_role = ? WHERE email = 'kepala@example.com'").bind(role).run();
    await as("support_admin");
    for (const path of ["contacts", "contacts.csv"]) expect((await h.request(`/api/v1/admin/${path}`, { cookie })).status).toBe(403);
    await as("super_admin");
    const { contacts } = await (await h.request("/api/v1/admin/contacts", { cookie })).json<{ contacts: { whatsapp: string | null; email: string | null }[] }>();
    expect(contacts.find(({ whatsapp }) => whatsapp === "6281234567891")).toMatchObject({ email: null });
    expect(await (await h.request("/api/v1/admin/contacts.csv", { cookie })).text()).toContain("6281234567891");
    expect(await h.db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'contact.export'").first<{ n: number }>()).toEqual({ n: 1 });
  });
});
