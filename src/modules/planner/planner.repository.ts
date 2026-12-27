import { and, asc, count, desc, eq, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { emails, pageMembers, pages, plannerEnvelopes, plannerHelpers, plannerPayments, planners, plannerTasks, plannerVendors, recipients, rsvps, user } from "../../db/schema";
import { addDays, CUSTOM_TASKS, daysBetween, MAX_HELPERS, MAX_PAYMENTS, MAX_PLANNERS, MAX_TASKS, MAX_VENDORS, PAYMENT_NOTICE_DAYS, type PlanCategory, type PlanCustom, type PlanTaskKey, scheduleTasks } from "../../domain/planner";
import { summarizeRsvps } from "../../domain/rsvp-summary";
import { err, ok, type Result } from "../../lib/result";

export type PlannerRow = typeof planners.$inferSelect;
export type PlannerAccess = { planner: PlannerRow; isOwner: boolean; seesMoney: boolean };
type TaskNames = Readonly<Record<PlanTaskKey, string>>;

/** D1 binds at most 100 values in one statement. */
const ROWS_PER_INSERT = 15;
const FULL = err("plan_full" as const);

export async function listPlanners(db: Db, userId: string) {
  return db
    .select({ id: planners.id, title: planners.title, eventOn: planners.eventOn, isOwner: sql<number>`${planners.ownerId} = ${userId}`.mapWith(Boolean), tasks: count(plannerTasks.id), done: sql<number>`coalesce(sum(${plannerTasks.doneOn} <> ''), 0)`.mapWith(Number) })
    .from(planners)
    .leftJoin(plannerHelpers, and(eq(plannerHelpers.plannerId, planners.id), eq(plannerHelpers.userId, userId)))
    .leftJoin(plannerTasks, eq(plannerTasks.plannerId, planners.id))
    .where(or(eq(planners.ownerId, userId), isNotNull(plannerHelpers.userId)))
    .groupBy(planners.id)
    .orderBy(desc(planners.updatedAt), desc(planners.id))
    .all();
}

/** The plan with what this person may do in it; undefined for anyone else. */
export async function findPlanner(db: Db, userId: string, id: number): Promise<PlannerAccess | undefined> {
  const row = await db
    .select({ planner: planners, seesMoney: plannerHelpers.seesMoney })
    .from(planners)
    .leftJoin(plannerHelpers, and(eq(plannerHelpers.plannerId, planners.id), eq(plannerHelpers.userId, userId)))
    .where(eq(planners.id, id))
    .get();
  if (!row) return undefined;
  const isOwner = row.planner.ownerId === userId;
  return isOwner || row.seesMoney !== null ? { planner: row.planner, isOwner, seesMoney: isOwner || row.seesMoney === true } : undefined;
}

function taskInserts(db: Db, plannerId: number, rows: { title: string; dueOn: string; source: string }[]) {
  return Array.from({ length: Math.ceil(rows.length / ROWS_PER_INSERT) }, (_, part) => db.insert(plannerTasks).values(rows.slice(part * ROWS_PER_INSERT, (part + 1) * ROWS_PER_INSERT).map((row) => ({ ...row, plannerId }))));
}

export type NewPlanner = { title: string; eventOn: string; currency: string; customs: readonly PlanCustom[] };

export async function createPlanner(db: Db, ownerId: string, { customs, ...plan }: NewPlanner, names: TaskNames, now: string): Promise<Result<number, "plan_full">> {
  const [owned] = await db.select({ total: count() }).from(planners).where(eq(planners.ownerId, ownerId));
  if ((owned?.total ?? 0) >= MAX_PLANNERS) return FULL;
  const [created] = await db.insert(planners).values({ ...plan, ownerId, createdAt: now, updatedAt: now }).returning({ id: planners.id });
  if (!created) throw new Error("the plan was not saved");
  const tasks = scheduleTasks(customs, plan.eventOn, now.slice(0, 10)).map(({ key, dueOn }) => ({ title: names[key], dueOn, source: key }));
  const [first, ...rest] = taskInserts(db, created.id, tasks);
  if (first) await db.batch([first, ...rest]);
  return ok(created.id);
}

/** The answers of the invitation, as long as the owner of the plan still belongs to it. */
async function countGuests(db: Db, planner: PlannerRow) {
  if (planner.pageId === null) return null;
  const page = await db
    .select({ id: pages.id, slug: pages.slug, title: pages.title, status: pages.status })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.userId, planner.ownerId)))
    .where(eq(pages.id, planner.pageId))
    .get();
  if (!page) return null;
  const [answers, [invited]] = await Promise.all([
    db.select({ attendance: rsvps.attendance, pax: rsvps.pax, recipientId: rsvps.recipientId }).from(rsvps).where(eq(rsvps.pageId, page.id)).all(),
    db.select({ total: count() }).from(recipients).where(eq(recipients.pageId, page.id)),
  ]);
  return { pageId: page.id, title: page.title || page.slug, status: page.status, ...summarizeRsvps(answers, invited?.total ?? 0) };
}

export async function loadPlanner(db: Db, { planner, isOwner, seesMoney }: PlannerAccess) {
  const of = planner.id;
  const [tasks, vendors, envelopes, payments, helpers, guests, choices] = await Promise.all([
    db.select({ id: plannerTasks.id, title: plannerTasks.title, note: plannerTasks.note, dueOn: plannerTasks.dueOn, doneOn: plannerTasks.doneOn, source: plannerTasks.source }).from(plannerTasks).where(eq(plannerTasks.plannerId, of)).orderBy(sql`${plannerTasks.dueOn} = ''`, asc(plannerTasks.dueOn), asc(plannerTasks.id)).all(),
    db.select().from(plannerVendors).where(eq(plannerVendors.plannerId, of)).orderBy(asc(plannerVendors.id)).all(),
    seesMoney ? db.select({ category: plannerEnvelopes.category, amount: plannerEnvelopes.amount }).from(plannerEnvelopes).where(eq(plannerEnvelopes.plannerId, of)).all() : [],
    seesMoney ? db.select().from(plannerPayments).where(eq(plannerPayments.plannerId, of)).orderBy(sql`${plannerPayments.dueOn} = ''`, asc(plannerPayments.dueOn), asc(plannerPayments.id)).all() : [],
    isOwner ? db.select({ userId: user.id, name: user.name, email: user.email, seesMoney: plannerHelpers.seesMoney }).from(plannerHelpers).innerJoin(user, eq(user.id, plannerHelpers.userId)).where(eq(plannerHelpers.plannerId, of)).orderBy(asc(plannerHelpers.createdAt)).all() : [],
    countGuests(db, planner),
    isOwner ? listOwnWeddings(db, planner.ownerId) : [],
  ]);
  const { id, title, eventOn, currency, budget, pageId, remind, joinToken } = planner;
  return {
    planner: { id, title, eventOn, currency, budget: seesMoney ? budget : 0, pageId: guests ? pageId : null, remind, joinToken: isOwner ? joinToken : null },
    isOwner,
    seesMoney,
    tasks,
    // Whoever does not see money still sees whom to call.
    vendors: vendors.map(({ plannerId: _, ...vendor }) => (seesMoney ? vendor : { ...vendor, price: 0, note: "" })),
    envelopes,
    payments: payments.map(({ plannerId: _, ...payment }) => payment),
    helpers,
    guests,
    weddings: choices,
  };
}

const listOwnWeddings = (db: Db, userId: string) =>
  db
    .select({ id: pages.id, title: sql<string>`coalesce(nullif(${pages.title}, ''), ${pages.slug})`, slug: pages.slug })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.userId, userId)))
    .where(eq(pages.kind, "invitation"))
    .orderBy(desc(pages.updatedAt))
    .all();

const touch = (db: Db, id: number, now: string) => db.update(planners).set({ updatedAt: now }).where(eq(planners.id, id));

export type PlannerSettings = Pick<PlannerRow, "title" | "eventOn" | "currency" | "budget" | "pageId" | "remind">;

/** A new date takes everything that is still to do along with it. */
export async function savePlanner(db: Db, planner: PlannerRow, settings: PlannerSettings, now: string): Promise<Result<void, "invalid_input">> {
  if (settings.pageId !== null && !(await listOwnWeddings(db, planner.ownerId)).some(({ id }) => id === settings.pageId)) return err("invalid_input");
  const save = db.update(planners).set({ ...settings, updatedAt: now }).where(eq(planners.id, planner.id));
  const openTasks = and(eq(plannerTasks.plannerId, planner.id), eq(plannerTasks.doneOn, ""));
  if (!settings.eventOn || settings.eventOn === planner.eventOn) await save;
  else if (planner.eventOn) {
    const shift = `${daysBetween(planner.eventOn, settings.eventOn)} days`;
    await db.batch([save, db.update(plannerTasks).set({ dueOn: sql`date(${plannerTasks.dueOn}, ${shift})` }).where(and(openTasks, ne(plannerTasks.dueOn, "")))]);
  } else {
    // The date has just been set: our own tasks get their days, theirs stay as they wrote them.
    const days = new Map<string, string>(scheduleTasks(Object.keys(CUSTOM_TASKS) as PlanCustom[], settings.eventOn, now.slice(0, 10)).map(({ key, dueOn }) => [key, dueOn]));
    const waiting = await db.select({ id: plannerTasks.id, source: plannerTasks.source }).from(plannerTasks).where(and(openTasks, eq(plannerTasks.dueOn, ""), ne(plannerTasks.source, ""))).all();
    await db.batch([save, ...waiting.map(({ id, source }) => db.update(plannerTasks).set({ dueOn: days.get(source) ?? "" }).where(eq(plannerTasks.id, id)))]);
  }
  return ok(undefined);
}

export const deletePlanner = (db: Db, id: number) => db.delete(planners).where(eq(planners.id, id));

const rowsIn = async (db: Db, table: typeof plannerTasks | typeof plannerVendors | typeof plannerPayments, plannerId: number) => (await db.select({ total: count() }).from(table).where(eq(table.plannerId, plannerId)).get())?.total ?? 0;

export type TaskInput = { title: string; note: string; dueOn: string };

export async function addTask(db: Db, plannerId: number, task: TaskInput, now: string): Promise<Result<void, "plan_full">> {
  if ((await rowsIn(db, plannerTasks, plannerId)) >= MAX_TASKS) return FULL;
  await db.batch([db.insert(plannerTasks).values({ ...task, plannerId }), touch(db, plannerId, now)]);
  return ok(undefined);
}

/** The tasks of one custom that are not in the plan yet. */
export async function addCustom(db: Db, planner: PlannerRow, custom: PlanCustom, names: TaskNames, now: string): Promise<Result<void, "plan_full">> {
  const present = await db.select({ source: plannerTasks.source }).from(plannerTasks).where(eq(plannerTasks.plannerId, planner.id)).all();
  const sources = new Set(present.map(({ source }) => source));
  const missing = scheduleTasks([custom], planner.eventOn, now.slice(0, 10), false).filter(({ key }) => !sources.has(key));
  if (present.length + missing.length > MAX_TASKS) return FULL;
  await db.batch([touch(db, planner.id, now), ...taskInserts(db, planner.id, missing.map(({ key, dueOn }) => ({ title: names[key], dueOn, source: key })))]);
  return ok(undefined);
}

const isTask = (plannerId: number, id: number) => and(eq(plannerTasks.id, id), eq(plannerTasks.plannerId, plannerId));

export const editTask = async (db: Db, plannerId: number, id: number, change: Partial<TaskInput & { doneOn: string }>) => (await db.update(plannerTasks).set(change).where(isTask(plannerId, id)).returning({ id: plannerTasks.id })).length > 0;
export const deleteTask = async (db: Db, plannerId: number, id: number) => (await db.delete(plannerTasks).where(isTask(plannerId, id)).returning({ id: plannerTasks.id })).length > 0;

export async function setEnvelope(db: Db, plannerId: number, category: PlanCategory, amount: number): Promise<void> {
  if (amount === 0) await db.delete(plannerEnvelopes).where(and(eq(plannerEnvelopes.plannerId, plannerId), eq(plannerEnvelopes.category, category)));
  else await db.insert(plannerEnvelopes).values({ plannerId, category, amount }).onConflictDoUpdate({ target: [plannerEnvelopes.plannerId, plannerEnvelopes.category], set: { amount } });
}

export type VendorInput = Omit<typeof plannerVendors.$inferInsert, "id" | "plannerId">;

export async function addVendor(db: Db, plannerId: number, vendor: VendorInput, now: string): Promise<Result<void, "plan_full">> {
  if ((await rowsIn(db, plannerVendors, plannerId)) >= MAX_VENDORS) return FULL;
  await db.batch([db.insert(plannerVendors).values({ ...vendor, plannerId }), touch(db, plannerId, now)]);
  return ok(undefined);
}

const isVendor = (plannerId: number, id: number) => and(eq(plannerVendors.id, id), eq(plannerVendors.plannerId, plannerId));

export const editVendor = async (db: Db, plannerId: number, id: number, vendor: VendorInput) => (await db.update(plannerVendors).set(vendor).where(isVendor(plannerId, id)).returning({ id: plannerVendors.id })).length > 0;
export const deleteVendor = async (db: Db, plannerId: number, id: number) => (await db.delete(plannerVendors).where(isVendor(plannerId, id)).returning({ id: plannerVendors.id })).length > 0;

export type PaymentInput = { vendorId: number; label: string; amount: number; dueOn: string; paidOn: string };

const ownsVendor = async (db: Db, plannerId: number, id: number) => (await db.select({ id: plannerVendors.id }).from(plannerVendors).where(isVendor(plannerId, id)).get()) !== undefined;

export async function addPayment(db: Db, plannerId: number, payment: PaymentInput, now: string): Promise<Result<void, "plan_full" | "not_found">> {
  if (!(await ownsVendor(db, plannerId, payment.vendorId))) return err("not_found");
  if ((await rowsIn(db, plannerPayments, plannerId)) >= MAX_PAYMENTS) return FULL;
  await db.batch([db.insert(plannerPayments).values({ ...payment, plannerId }), touch(db, plannerId, now)]);
  return ok(undefined);
}

const isPayment = (plannerId: number, id: number) => and(eq(plannerPayments.id, id), eq(plannerPayments.plannerId, plannerId));

export const editPayment = async (db: Db, plannerId: number, id: number, payment: PaymentInput) => (await ownsVendor(db, plannerId, payment.vendorId)) && (await db.update(plannerPayments).set(payment).where(isPayment(plannerId, id)).returning({ id: plannerPayments.id })).length > 0;
export const deletePayment = async (db: Db, plannerId: number, id: number) => (await db.delete(plannerPayments).where(isPayment(plannerId, id)).returning({ id: plannerPayments.id })).length > 0;

/** null closes the door: the old link no longer works. */
export const setJoinToken = (db: Db, id: number, joinToken: string | null) => db.update(planners).set({ joinToken }).where(eq(planners.id, id));

export const findJoin = (db: Db, token: string) => db.select({ id: planners.id, title: planners.title, ownerId: planners.ownerId, invitedBy: user.name }).from(planners).innerJoin(user, eq(user.id, planners.ownerId)).where(eq(planners.joinToken, token)).get();

export async function joinPlanner(db: Db, plan: { id: number; ownerId: string }, userId: string, now: string): Promise<Result<void, "plan_full">> {
  if (plan.ownerId === userId) return ok(undefined);
  const helpers = await db.select({ userId: plannerHelpers.userId }).from(plannerHelpers).where(eq(plannerHelpers.plannerId, plan.id)).all();
  if (helpers.some((helper) => helper.userId === userId)) return ok(undefined);
  if (helpers.length >= MAX_HELPERS) return FULL;
  await db.insert(plannerHelpers).values({ plannerId: plan.id, userId, createdAt: now }).onConflictDoNothing();
  return ok(undefined);
}

const isHelper = (plannerId: number, userId: string) => and(eq(plannerHelpers.plannerId, plannerId), eq(plannerHelpers.userId, userId));

export const setSeesMoney = async (db: Db, plannerId: number, userId: string, seesMoney: boolean) => (await db.update(plannerHelpers).set({ seesMoney }).where(isHelper(plannerId, userId)).returning({ userId: plannerHelpers.userId })).length > 0;
export const removeHelper = async (db: Db, plannerId: number, userId: string) => (await db.delete(plannerHelpers).where(isHelper(plannerId, userId)).returning({ userId: plannerHelpers.userId })).length > 0;

/** Queued by the daily job; the key holds the due day, so a payment that is moved is announced again. */
export async function queuePaymentNotices(db: Db, today: string, sendAt: string, now: string): Promise<void> {
  const days = PAYMENT_NOTICE_DAYS.map((ahead) => addDays(today, ahead));
  const due = await db
    .select({ id: plannerPayments.id, dueOn: plannerPayments.dueOn, userId: planners.ownerId })
    .from(plannerPayments)
    .innerJoin(planners, eq(planners.id, plannerPayments.plannerId))
    .where(and(inArray(plannerPayments.dueOn, days), eq(plannerPayments.paidOn, ""), eq(planners.remind, true)))
    .all();
  for (const { id, dueOn, userId } of due)
    await db.insert(emails).values({ kind: "plan_payment", dedupeKey: `plan_payment:${id}:${dueOn}:${daysBetween(today, dueOn)}`, userId, nextAttemptAt: sendAt, createdAt: now }).onConflictDoNothing({ target: emails.dedupeKey });
}

/** What the email says, unless it was paid, moved or switched off since. */
export async function findDuePayment(db: Db, dedupeKey: string) {
  const [, id, dueOn = ""] = dedupeKey.split(":");
  return db
    .select({ label: plannerPayments.label, amount: plannerPayments.amount, dueOn: plannerPayments.dueOn, vendor: plannerVendors.name, currency: planners.currency, plannerId: planners.id })
    .from(plannerPayments)
    .innerJoin(planners, eq(planners.id, plannerPayments.plannerId))
    .innerJoin(plannerVendors, eq(plannerVendors.id, plannerPayments.vendorId))
    .where(and(eq(plannerPayments.id, Number(id)), eq(plannerPayments.dueOn, dueOn), eq(plannerPayments.paidOn, ""), eq(planners.remind, true)))
    .get();
}
