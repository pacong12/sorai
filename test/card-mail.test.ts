import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import type { Mail } from "../src/email/mailer";
import { cardMail } from "../src/email/templates";
import { LOCALE_CODES } from "../src/i18n/locales";
import { CARD_MAILS_PER_DAY, sendOpenedCards } from "../src/modules/cards/card-mail";
import { sendQueuedEmails } from "../src/modules/notifications/notifications.repository";
import { runDailyJobs } from "../src/modules/pages/archive.job";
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

const SITE = "https://wrenletters.online";
/** Midnight in Jakarta; the harness starts at 10:00 there on the day before. */
const OPENS = "2027-01-11T00:00";
const BEFORE = "2027-01-10T16:59:00.000Z";
const AT = "2027-01-10T17:00:00.000Z";
const later = (iso: string, minutes: number) => new Date(Date.parse(iso) + minutes * 60_000).toISOString();

async function card(slug: string, { publish = true, confirmed = true } = {}) {
  const cookie = await h.signUp(`${slug}@example.com`);
  if (confirmed) await h.db.prepare("UPDATE user SET email_verified = 1 WHERE email = ?").bind(`${slug}@example.com`).run();
  const editor = await h.createPage(cookie, "birthday_card", slug);
  const { page } = await (await h.request(editor, { cookie })).json<{ page: { lockVersion: number } }>();
  await h.request(`${editor}/details`, { cookie, method: "PUT", json: { lockVersion: page.lockVersion, title: "Rahasia untuk Rani", senderName: "Dewi", message: "Pesan rahasia", openingText: "", closingText: "" } });
  const doPublish = () => outcome(h.request(`${editor}/publish`, { cookie, json: {} }));
  if (publish) expect(await doPublish()).toBe("ok");
  const open = (json: Record<string, unknown>) => outcome(h.request(`${editor}/opening`, { cookie, method: "PUT", json: { opensAt: OPENS, timezone: "Asia/Jakarta", ...json } }));
  const state = async () => (await h.request(editor, { cookie })).json<{ mailState: string | null; page: { sendTo: string | null } }>();
  return { cookie, editor, open, state, doPublish };
}

const run = async (now: string) => {
  const sent: Mail[] = [];
  await sendOpenedCards(createDb(h.db), async (mail) => void sent.push(mail), SITE, now);
  return sent;
};

describe("T-097 the card is emailed when it opens", () => {
  test("once, at that minute, with nothing of the card but the sender's name", async () => {
    const { open, state } = await card("surat-rani");
    expect(await open({ sendTo: " Rani@Example.com " })).toBe("ok");
    expect((await state()).mailState).toBe("waiting");
    expect(await run(BEFORE)).toEqual([]);
    const [mail, ...more] = await run(AT);
    expect(more).toEqual([]);
    expect(mail?.to).toBe("rani@example.com");
    expect(mail?.subject).toContain("Dewi");
    expect(mail?.text).toContain(`${SITE}/u/surat-rani`);
    expect(`${mail?.subject}${mail?.text}${mail?.html}`).not.toContain("ahasia");
    expect(mail?.text).not.toContain("surat-rani@example.com");
    expect(await run(later(AT, 1))).toEqual([]);
    expect((await state()).mailState).toBe("sent");
  });

  test("a card that is not published yet is sent once it is", async () => {
    const { open, doPublish } = await card("surat-draf", { publish: false });
    expect(await open({ sendTo: "draf@example.net" })).toBe("ok");
    expect(await run(AT)).toEqual([]);
    expect(await doPublish()).toBe("ok");
    expect((await run(later(AT, 5))).map((mail) => mail.to)).toEqual(["draf@example.net"]);
  });

  test("an address is optional, must be one, and goes with the time", async () => {
    const { open, state } = await card("surat-alamat");
    expect(await open({ sendTo: "bukan alamat" })).toBe("invalid_input");
    expect(await open({ sendTo: "" })).toBe("ok");
    expect((await state()).mailState).toBeNull();
    expect(await open({ sendTo: "satu@example.net" })).toBe("ok");
    expect(await open({ opensAt: null, sendTo: "satu@example.net" })).toBe("ok");
    expect((await state()).page.sendTo).toBeNull();
  });

  test("only for an owner who confirmed their own email", async () => {
    const { open } = await card("surat-baru", { confirmed: false });
    expect(await open({ sendTo: "orang@example.net" })).toBe("confirm_email_first");
    expect(await open({})).toBe("ok");
  });

  test("a new time stops an email that is still waiting, and a card is not sent without end", async () => {
    const { open } = await card("surat-ulang");
    expect(await open({ sendTo: "ulang@example.net" })).toBe("ok");
    const db = createDb(h.db);
    const fail = async () => {
      throw new Error("down");
    };
    await sendOpenedCards(db, fail, SITE, AT);
    expect(await open({ opensAt: "2027-01-12T00:00", sendTo: "ulang@example.net" })).toBe("ok");
    const sent: Mail[] = [];
    await sendQueuedEmails(db, async (mail) => void sent.push(mail), SITE, later(AT, 20));
    expect(sent.filter((mail) => mail.to === "ulang@example.net")).toEqual([]);
    expect(await run(later(AT, 24 * 60))).toHaveLength(1);
    expect(await open({ opensAt: "2027-01-13T00:00", sendTo: "ulang@example.net" })).toBe("ok");
    expect(await run(later(AT, 48 * 60))).toHaveLength(1);
    expect(await open({ opensAt: "2027-01-14T00:00", sendTo: "ulang@example.net" })).toBe("card_mail_limit");
  });

  test("an account that sent many today waits until tomorrow", async () => {
    const { open } = await card("surat-banyak");
    expect(await open({ sendTo: "banyak@example.net" })).toBe("ok");
    const owner = await h.db.prepare("SELECT id FROM user WHERE email = 'surat-banyak@example.com'").first<{ id: string }>();
    await h.db.prepare("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?) INSERT INTO emails (kind, dedupe_key, user_id, status, next_attempt_at, settled_at, created_at) SELECT 'card', 'x:' || i, ?, 'sent', ?, ?, ? FROM n").bind(CARD_MAILS_PER_DAY, owner?.id ?? "", AT, AT, AT).run();
    expect(await run(later(AT, 1))).toEqual([]);
    expect(await run(later(AT, 25 * 60))).toHaveLength(1);
  });

  test("the address is forgotten after 30 days", async () => {
    const { open } = await card("surat-lupa");
    // The daily run also ends the owner's session, so the row is read directly.
    const address = async () => (await h.db.prepare("SELECT send_to AS sendTo FROM pages WHERE slug = 'surat-lupa'").first<{ sendTo: string | null }>())?.sendTo;
    expect(await open({ sendTo: "lupa@example.net" })).toBe("ok");
    expect(await run(AT)).toHaveLength(1);
    await runDailyJobs(createDb(h.db), later(AT, 29 * 24 * 60), h.media);
    expect(await address()).toBe("lupa@example.net");
    await runDailyJobs(createDb(h.db), later(AT, 31 * 24 * 60), h.media);
    expect(await address()).toBeNull();
  });

  test("a name that reads like a link is left out, in every language", () => {
    for (const locale of LOCALE_CODES) {
      expect(cardMail("a@example.net", locale, "Dewi & Budi", `${SITE}/u/x`).subject).toContain("Dewi & Budi");
      for (const name of ["win-now.com", "https://x", "a@b", "x".repeat(80), ""]) {
        const mail = cardMail("a@example.net", locale, name, `${SITE}/u/x`);
        if (name) expect(`${mail.subject}${mail.text}`).not.toContain(name);
        expect(mail.subject.length).toBeGreaterThan(5);
      }
    }
  });
});
