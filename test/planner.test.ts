import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { COMMON_TASKS, CUSTOM_TASKS, isDay, MAX_HELPERS, MAX_PLANNERS, PLAN_CATEGORIES, PLAN_CUSTOMS, planTotals, scheduleTasks } from "../src/domain/planner";
import { LOCALE_CODES } from "../src/i18n/locales";
import { customsFor, planTaskNames } from "../src/i18n/plan-tasks";
import { fillIn, plannerTexts } from "../src/i18n/planner-texts";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { sendQueuedEmails } from "../src/modules/notifications/notifications.repository";
import { checklistGroups } from "../src/views/marketing/planner-page";
import { BASE_URL, createHarness, outcome, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const TODAY = "2027-01-10";
const PLANS = "/api/v1/planners";
type Plan = {
  planner: { id: number; title: string; eventOn: string; budget: number; pageId: number | null; joinToken: string | null };
  isOwner: boolean;
  seesMoney: boolean;
  tasks: { id: number; title: string; dueOn: string; doneOn: string; source: string }[];
  vendors: { id: number; name: string; phone: string; price: number; note: string }[];
  envelopes: { category: string; amount: number }[];
  payments: { id: number; label: string; amount: number; dueOn: string; paidOn: string }[];
  helpers: { userId: string; seesMoney: boolean }[];
  guests: { yes: number; unanswered: number; attendingPax: number } | null;
  weddings: { id: number }[];
};

const fresh = { title: "Rani & Dito", eventOn: "2027-09-10", currency: "IDR", customs: ["muslim"] };
const read = async (base: string, cookie: string) => (await h.request(base, { cookie })).json<Plan>();
const settings = { title: fresh.title, eventOn: fresh.eventOn, currency: "IDR", budget: 100_000_000, pageId: null as number | null, remind: true };
const hall = { category: "venue", name: "Gedung Melati", phone: "+62 812-0000", state: "booked", price: 40_000_000, note: "Termasuk listrik" };

async function plan(email: string, change: Partial<typeof fresh> = {}) {
  const cookie = await h.signUp(email);
  const res = await h.request(PLANS, { cookie, json: { ...fresh, ...change } });
  expect(res.status).toBe(201);
  const { id } = await res.json<{ id: number }>();
  return { cookie, id, base: `${PLANS}/${id}` };
}

/** Someone who joined through the link of the plan. */
async function helper(owner: { cookie: string; base: string }, email: string) {
  await h.request(`${owner.base}/link`, { cookie: owner.cookie, json: {} });
  const { joinToken } = (await read(owner.base, owner.cookie)).planner;
  const cookie = await h.signUp(email);
  expect(await outcome(h.request(`${PLANS}/join/${joinToken}`, { cookie, json: {} }))).toBe("ok");
  return { cookie, joinToken };
}

describe("T-122 the days of the tasks", () => {
  const due = (eventOn: string, today = TODAY) => new Map(scheduleTasks([], eventOn, today).map(({ key, dueOn }) => [key, dueOn]));

  test("with more than a year to go every task keeps its usual distance", () => {
    const days = due("2028-06-30");
    expect(days.get("venue")).toBe("2027-08-05");
    expect(days.get("rest")).toBe("2028-06-29");
    expect(days.get("thank_you")).toBe("2028-07-14");
  });

  test("with less time they move closer together, in the same order, and none is late on the first days", () => {
    for (const eventOn of ["2027-04-10", "2027-02-01", "2027-01-20", "2027-01-11", TODAY]) {
      const tasks = scheduleTasks(["muslim", "javanese"], eventOn, TODAY).map(({ dueOn }) => dueOn);
      expect(tasks).toEqual([...tasks].sort());
      expect(tasks.every((day) => isDay(day) && day >= TODAY)).toBe(true);
    }
    expect(due("2027-04-10").get("vision")).toBe("2027-01-17");
  });

  test("without a date there is an order but no day", () => {
    const tasks = scheduleTasks([], "", TODAY);
    expect(tasks[0]).toEqual({ key: "vision", dueOn: "" });
    expect(tasks).toHaveLength(Object.keys(COMMON_TASKS).length);
  });

  test("only real days are days", () => {
    expect(["2027-02-29", "2027-2-1", "tomorrow", ""].map(isDay)).toEqual([false, false, false, false]);
    expect(isDay("2028-02-29")).toBe(true);
  });
});

test("T-122 what is left counts what was booked, or paid when that is more", () => {
  const base = { budget: 100, envelopes: [{ amount: 60 }, { amount: 20 }], payments: [{ amount: 15, paidOn: TODAY }, { amount: 25, paidOn: "" }] };
  expect(planTotals({ ...base, vendors: [{ state: "booked", price: 40 }, { state: "candidate", price: 500 }] })).toEqual({ planned: 80, booked: 40, paid: 15, left: 60 });
  expect(planTotals({ ...base, vendors: [] }).left).toBe(85);
});

describe("T-122 texts", () => {
  test("every language names every task, category and custom, and keeps the placeholders", () => {
    const english = plannerTexts("en");
    const tasks = Object.keys(planTaskNames("en"));
    for (const locale of LOCALE_CODES) {
      const t = plannerTexts(locale);
      const names = planTaskNames(locale);
      expect(Object.keys(names)).toEqual(tasks);
      for (const [key, name] of Object.entries(names)) expect(name.trim(), `${locale} ${key}`).not.toBe(key);
      expect(PLAN_CATEGORIES.every((category) => t.categories[category] && t.categories[category] !== category)).toBe(true);
      expect(PLAN_CUSTOMS.every((custom) => t.customNames[custom] && t.customNames[custom] !== custom)).toBe(true);
      for (const [key, text] of Object.entries(english)) {
        if (typeof text !== "string") continue;
        const marks = (value: unknown) => String(value).match(/\{[nt]\}/g)?.sort() ?? [];
        expect(marks(t[key as "planner"]), `${locale} ${key}`).toEqual(marks(text));
      }
    }
    expect(fillIn("{n} of {t}", 3, 9)).toBe("3 of 9");
  });

  test("regional customs are offered where people know them", () => {
    expect(customsFor("id")).toContain("minang");
    expect(customsFor("fr")).toEqual(["muslim", "christian", "hindu", "chinese"]);
  });
});

describe("T-122 a plan", () => {
  test("starts with the tasks of the language and customs, and belongs to its maker", async () => {
    const { cookie, base, id } = await plan("plan-new@example.com");
    const made = await read(base, cookie);
    expect(made).toMatchObject({ isOwner: true, seesMoney: true, guests: null, vendors: [], payments: [], helpers: [] });
    expect(made.tasks).toHaveLength(Object.keys(COMMON_TASKS).length + Object.keys(CUSTOM_TASKS.muslim).length);
    expect(made.tasks.map(({ title }) => title)).toContain(planTaskNames("id").muslim_mahr);
    const { planners } = await (await h.request(PLANS, { cookie })).json<{ planners: unknown[] }>();
    expect(planners).toEqual([{ id, title: fresh.title, eventOn: fresh.eventOn, isOwner: true, tasks: made.tasks.length, done: 0 }]);

    const stranger = await h.signUp("plan-stranger@example.com");
    for (const [path, init] of [["", {}], ["", { method: "PUT", json: settings }], ["", { method: "DELETE" }], ["/tasks", { json: { title: "x", note: "", dueOn: "" } }], ["/link", { json: {} }], ["/helpers/me", { method: "DELETE" }]] as const)
      expect((await h.request(`${base}${path}`, { cookie: stranger, ...init })).status).toBe(404);
    expect(await (await h.request(PLANS, { cookie: stranger })).json<unknown>()).toEqual({ planners: [] });
    expect((await h.request(base)).status).toBe(401);
  });

  test("refuses what cannot be right", async () => {
    const { cookie, base } = await plan("plan-bad@example.com");
    for (const change of [{ title: " " }, { eventOn: "2027-02-30" }, { currency: "XXQ" }, { customs: ["martian"] }]) expect(await outcome(h.request(PLANS, { cookie, json: { ...fresh, ...change } }))).toBe("invalid_input");
    for (const change of [{ price: -1 }, { price: 1.5 }, { category: "zoo" }, { phone: "javascript:alert(1)" }]) expect(await outcome(h.request(`${base}/vendors`, { cookie, json: { ...hall, ...change } }))).toBe("invalid_input");
    expect(await outcome(h.request(`${base}/tasks/1`, { cookie, method: "PUT", json: {} }))).toBe("invalid_input");
  });

  test("a new date takes open tasks along; done ones and those without a day stay", async () => {
    const { cookie, base } = await plan("plan-move@example.com", { customs: [] });
    await h.request(`${base}/tasks`, { cookie, json: { title: "Cari kucing", note: "", dueOn: "" } });
    const before = (await read(base, cookie)).tasks;
    const [first] = before;
    expect(await outcome(h.request(`${base}/tasks/${first?.id}`, { cookie, method: "PUT", json: { isDone: true } }))).toBe("ok");
    expect(await outcome(h.request(base, { cookie, method: "PUT", json: { ...settings, eventOn: "2027-09-20" } }))).toBe("ok");
    const after = new Map((await read(base, cookie)).tasks.map((task) => [task.id, task]));
    expect(after.get(first?.id ?? 0)).toMatchObject({ dueOn: first?.dueOn, doneOn: TODAY });
    for (const { id, dueOn, title } of before.slice(1)) {
      const moved = after.get(id)?.dueOn ?? "missing";
      expect(moved, title).toBe(dueOn && new Date(Date.parse(dueOn) + 10 * 86_400_000).toISOString().slice(0, 10));
    }
  });

  test("a date set later gives our tasks a day and leaves theirs alone", async () => {
    const { cookie, base } = await plan("plan-later@example.com", { eventOn: "", customs: ["christian"] });
    await h.request(`${base}/tasks`, { cookie, json: { title: "Tugas sendiri", note: "", dueOn: "" } });
    expect((await read(base, cookie)).tasks.every(({ dueOn }) => dueOn === "")).toBe(true);
    await h.request(base, { cookie, method: "PUT", json: settings });
    for (const { source, dueOn } of (await read(base, cookie)).tasks) expect(dueOn !== "").toBe(source !== "");
  });

  test("a custom adds its tasks once", async () => {
    const { cookie, base } = await plan("plan-custom@example.com", { customs: [] });
    const total = async () => (await read(base, cookie)).tasks.length;
    const before = await total();
    for (let turn = 0; turn < 2; turn += 1) expect(await outcome(h.request(`${base}/customs`, { cookie, json: { custom: "batak" } }))).toBe("ok");
    expect(await total()).toBe(before + 4);
  });

  test("an account keeps a limited number of plans", async () => {
    const { cookie } = await plan("plan-many@example.com", { customs: [] });
    for (let made = 1; made < MAX_PLANNERS; made += 1) expect(await outcome(h.request(PLANS, { cookie, json: { ...fresh, customs: [] } }))).toBe("ok");
    expect(await outcome(h.request(PLANS, { cookie, json: fresh }))).toBe("plan_full");
  });

  test("is gone with everything in it once deleted", async () => {
    const { cookie, base, id } = await plan("plan-gone@example.com");
    await h.request(`${base}/vendors`, { cookie, json: hall });
    expect(await outcome(h.request(base, { cookie, method: "DELETE" }))).toBe("ok");
    expect((await h.request(base, { cookie })).status).toBe(404);
    for (const table of ["planner_tasks", "planner_vendors"]) expect(await h.db.prepare(`SELECT count(*) AS n FROM ${table} WHERE planner_id = ?`).bind(id).first<{ n: number }>()).toEqual({ n: 0 });
  });
});

describe("T-122 planning together", () => {
  test("who joins works on tasks; amounts, notes and settings stay with the owner", async () => {
    const owner = await plan("plan-owner@example.com");
    await h.request(owner.base, { cookie: owner.cookie, method: "PUT", json: settings });
    await h.request(`${owner.base}/vendors`, { cookie: owner.cookie, json: hall });
    await h.request(`${owner.base}/envelopes/venue`, { cookie: owner.cookie, method: "PUT", json: { amount: 50_000_000 } });
    const vendorId = (await read(owner.base, owner.cookie)).vendors[0]?.id;
    await h.request(`${owner.base}/payments`, { cookie: owner.cookie, json: { vendorId, label: "DP", amount: 12_345_678, dueOn: "2027-02-01", paidOn: "" } });

    const { cookie, joinToken } = await helper(owner, "plan-helper@example.com");
    const res = await h.request(owner.base, { cookie });
    const text = await res.clone().text();
    for (const secret of ["40000000", "50000000", "100000000", "12345678", "Termasuk listrik", joinToken ?? "missing"]) expect(text).not.toContain(secret);
    expect(await res.json<Plan>()).toMatchObject({ isOwner: false, seesMoney: false, vendors: [{ name: hall.name, phone: hall.phone, price: 0 }], payments: [], envelopes: [], helpers: [] });

    expect(await outcome(h.request(`${owner.base}/tasks`, { cookie, json: { title: "Dari keluarga", note: "", dueOn: "" } }))).toBe("ok");
    for (const [path, init] of [["", { method: "PUT", json: settings }], ["", { method: "DELETE" }], ["/link", { json: {} }], ["/vendors", { json: hall }], [`/vendors/${vendorId}`, { method: "DELETE" }], ["/payments", { json: { vendorId, label: "x", amount: 1, dueOn: "", paidOn: "" } }], ["/envelopes/venue", { method: "PUT", json: { amount: 1 } }]] as const)
      expect(await outcome(h.request(`${owner.base}${path}`, { cookie, ...init })), path).not.toBe("ok");

    const userId = (await read(owner.base, owner.cookie)).helpers[0]?.userId ?? "";
    expect(await outcome(h.request(`${owner.base}/helpers/${userId}`, { cookie, method: "PUT", json: { seesMoney: true } }))).not.toBe("ok");
    expect(await outcome(h.request(`${owner.base}/helpers/${userId}`, { cookie: owner.cookie, method: "PUT", json: { seesMoney: true } }))).toBe("ok");
    expect(await read(owner.base, cookie)).toMatchObject({ seesMoney: true, planner: { budget: settings.budget, joinToken: null }, vendors: [{ price: hall.price }], payments: [{ amount: 12_345_678 }] });
    expect(await outcome(h.request(`${owner.base}/vendors`, { cookie, json: { ...hall, name: "Kedua" } }))).toBe("ok");

    expect(await outcome(h.request(`${owner.base}/helpers/me`, { cookie, method: "DELETE" }))).toBe("ok");
    expect((await h.request(owner.base, { cookie })).status).toBe(404);
  });

  test("the link works until it is replaced or turned off, and shows little", async () => {
    const owner = await plan("plan-link@example.com");
    const { joinToken } = await helper(owner, "plan-link-1@example.com");
    const guest = await h.signUp("plan-link-2@example.com");
    expect(await (await h.request(`${PLANS}/join/${joinToken}`, { cookie: guest })).json<unknown>()).toEqual({ title: fresh.title, invitedBy: "Pemilik" });
    expect((await h.request(`${PLANS}/join/${joinToken}`)).status).toBe(401);
    await h.request(`${owner.base}/link`, { cookie: owner.cookie, json: {} });
    expect(await outcome(h.request(`${PLANS}/join/${joinToken}`, { cookie: guest, json: {} }))).toBe("invite_invalid");
    const next = (await read(owner.base, owner.cookie)).planner.joinToken;
    await h.request(`${owner.base}/link`, { cookie: owner.cookie, method: "DELETE" });
    expect(await outcome(h.request(`${PLANS}/join/${next}`, { cookie: guest, json: {} }))).toBe("invite_invalid");
    // Those who are in stay in.
    expect((await read(owner.base, owner.cookie)).helpers).toHaveLength(1);
  });

  test("a plan holds a limited number of helpers, and its owner is not one of them", async () => {
    const owner = await plan("plan-crowd@example.com");
    const { joinToken } = await helper(owner, "plan-crowd-0@example.com");
    for (let n = 1; n < MAX_HELPERS; n += 1) expect(await outcome(h.request(`${PLANS}/join/${joinToken}`, { cookie: await h.signUp(`plan-crowd-${n}@example.com`), json: {} }))).toBe("ok");
    expect(await outcome(h.request(`${PLANS}/join/${joinToken}`, { cookie: await h.signUp("plan-crowd-x@example.com"), json: {} }))).toBe("plan_full");
    expect(await outcome(h.request(`${PLANS}/join/${joinToken}`, { cookie: owner.cookie, json: {} }))).toBe("ok");
    expect((await read(owner.base, owner.cookie)).helpers).toHaveLength(MAX_HELPERS);
  });

  test("nothing of another plan can be reached through one's own", async () => {
    const one = await plan("plan-one@example.com");
    const two = await plan("plan-two@example.com");
    await h.request(`${one.base}/vendors`, { cookie: one.cookie, json: hall });
    const target = await read(one.base, one.cookie);
    const vendorId = target.vendors[0]?.id;
    const task = `${two.base}/tasks/${target.tasks[0]?.id}`;
    expect(await outcome(h.request(task, { cookie: two.cookie, method: "PUT", json: { title: "dibajak" } }))).toBe("not_found");
    expect(await outcome(h.request(task, { cookie: two.cookie, method: "DELETE" }))).toBe("not_found");
    expect(await outcome(h.request(`${two.base}/vendors/${vendorId}`, { cookie: two.cookie, method: "DELETE" }))).toBe("not_found");
    expect(await outcome(h.request(`${two.base}/payments`, { cookie: two.cookie, json: { vendorId, label: "x", amount: 1, dueOn: "", paidOn: "" } }))).toBe("not_found");
  });
});

test("T-122 a connected invitation counts its guests; another's cannot be connected", async () => {
  const owner = await plan("plan-guests@example.com");
  const editor = await h.createPage(owner.cookie, "wedding", "rencana-tamu");
  const pageId = Number(editor.split("/").at(-1));
  const other = await plan("plan-thief@example.com");
  expect(await outcome(h.request(other.base, { cookie: other.cookie, method: "PUT", json: { ...settings, pageId } }))).toBe("invalid_input");
  expect((await read(other.base, other.cookie)).weddings).toEqual([]);

  expect((await read(owner.base, owner.cookie)).weddings.map(({ id }) => id)).toEqual([pageId]);
  expect(await outcome(h.request(owner.base, { cookie: owner.cookie, method: "PUT", json: { ...settings, pageId } }))).toBe("ok");
  await h.request(`${editor}/recipients`, { cookie: owner.cookie, json: { name: "Rani" } });
  await h.db.prepare("INSERT INTO rsvps (page_id, recipient_id, name, attendance, pax, created_at, updated_at) SELECT ?, id, name, 'yes', 3, '2027-01-10T00:00:00.000Z', '2027-01-10T00:00:00.000Z' FROM recipients WHERE page_id = ?").bind(pageId, pageId).run();
  expect((await read(owner.base, owner.cookie)).guests).toMatchObject({ yes: 1, unanswered: 0, attendingPax: 3 });
});

test("T-122 payments are announced 7, 3 and 1 days ahead, unless paid, moved or switched off", async () => {
  const email = "plan-mail@example.com";
  const { cookie, base } = await plan(email);
  await h.db.prepare("UPDATE user SET email_verified = 1, locale = 'en' WHERE email = ?").bind(email).run();
  await h.request(base, { cookie, method: "PUT", json: settings });
  await h.request(`${base}/vendors`, { cookie, json: hall });
  const vendorId = (await read(base, cookie)).vendors[0]?.id;
  const payment = { vendorId, label: "Termin 2", amount: 20_000_000, dueOn: "2027-01-24", paidOn: "" };
  await h.request(`${base}/payments`, { cookie, json: payment });
  const id = (await read(base, cookie)).payments[0]?.id;
  const change = async (json: object) => expect(await outcome(h.request(`${base}/payments/${id}`, { cookie, method: "PUT", json: { ...payment, ...json } }))).toBe("ok");
  const mails = () => h.outbox.filter(({ to, text }) => to === email && text.includes("Termin 2"));

  // Within the month a session lasts: the job ends older ones.
  /** The day's job at 01:00 in Jakarta, then the delivery at 09:00. */
  async function morning(day: string, between: () => Promise<unknown> = async () => {}) {
    const db = createDb(h.db);
    const night = new Date(Date.parse(`${day}T00:00:00Z`) - 6 * 3_600_000).toISOString();
    await runDailyJobs(db, night, h.media);
    await runDailyJobs(db, night, h.media);
    await between();
    await deliver(db, `${day}T02:05:00.000Z`);
    return mails().length;
  }
  const deliver = (db: ReturnType<typeof createDb>, now: string) => sendQueuedEmails(db, async (mail) => void h.outbox.push(mail), BASE_URL, now);

  expect(await morning("2027-01-16")).toBe(0);
  expect(await morning("2027-01-17")).toBe(1);
  expect(mails()[0]?.text).toContain(`${BASE_URL}/app/planner/`);
  expect(mails()[0]?.text).toContain(hall.name);
  expect(await morning("2027-01-18")).toBe(1);
  expect(await morning("2027-01-21", () => change({ paidOn: "2027-01-20" }))).toBe(1);
  expect(await morning("2027-01-23", () => change({ dueOn: "2027-01-31" }))).toBe(1);
  expect(await morning("2027-01-24")).toBe(2);
  await h.request(base, { cookie, method: "PUT", json: { ...settings, remind: false } });
  expect(await morning("2027-01-28")).toBe(2);
});

describe("T-122 the public page", () => {
  test("shows the whole checklist in every language, and search engines find it", async () => {
    for (const locale of LOCALE_CODES) {
      const html = await (await h.visit(`/wedding-planner?lang=${locale}`)).text();
      const t = plannerTexts(locale);
      expect(html).toContain(`<html lang="${locale}"`);
      expect(html).not.toContain("style=");
      const groups = checklistGroups(locale, t);
      expect(groups.flatMap(({ tasks }) => tasks)).toHaveLength(Object.keys(COMMON_TASKS).length);
      for (const { label } of groups) expect(label).not.toContain("{n}");
      expect(html.match(/<h3/g)).toHaveLength(groups.length + customsFor(locale).length);
    }
    const [sitemap, summary, catalog] = await Promise.all(["/sitemap.xml", "/llms.txt", "/catalog/wedding"].map(async (path) => (await h.visit(path, { headers: { "accept-language": "" } })).text()));
    expect(sitemap).toContain(`<loc>${BASE_URL}/fr/wedding-planner</loc>`);
    expect(summary).toContain(`(${BASE_URL}/wedding-planner)`);
    expect(catalog).toContain('href="/wedding-planner" class="btn');
  });
});
