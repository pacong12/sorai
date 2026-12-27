import { and, count, eq, gte, isNotNull, lt, min, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pageMembers, pages, trafficDays, trafficHours, trafficVisitors, user } from "../../db/schema";
import type { TrafficKind } from "../../domain/traffic";
import { addDays, addHours, wibDay, wibDayStart, wibHour, wibHourStart } from "../../domain/wib";

const HOURS = 24;

export type Count = readonly [kind: TrafficKind, name?: string];

export async function isNewVisitor(db: Db, day: string, hash: string): Promise<boolean> {
  const added = await db.insert(trafficVisitors).values({ day, hash }).onConflictDoNothing().returning({ day: trafficVisitors.day });
  return added.length > 0;
}

export async function addCounts(db: Db, now: string, counts: readonly Count[]): Promise<void> {
  const rows = counts.map(([kind, name = ""]) => ({ kind, name, count: 1 }));
  const [day, hour] = [wibDay(now), wibHour(now)];
  await db.batch([
    db.insert(trafficDays).values(rows.map((row) => ({ day, ...row }))).onConflictDoUpdate({ target: [trafficDays.day, trafficDays.kind, trafficDays.name], set: { count: sql`${trafficDays.count} + 1` } }),
    db.insert(trafficHours).values(rows.map((row) => ({ hour, ...row }))).onConflictDoUpdate({ target: [trafficHours.hour, trafficHours.kind, trafficHours.name], set: { count: sql`${trafficHours.count} + 1` } }),
  ]);
}

/** Part of the daily batch: who came yesterday no longer matters. */
export const forgetVisitors = (db: Db, now: string) => db.delete(trafficVisitors).where(lt(trafficVisitors.day, wibDay(now)));

/** Part of the daily batch: only the last 24 hours are read by the hour. */
export const forgetHours = (db: Db, now: string) => db.delete(trafficHours).where(lt(trafficHours.hour, wibHour(addHours(now, -2 * HOURS))));

const LONGEST_LIST = 10;
type Named = { name: string; count: number };

/** The moments of the chart: 24 hours, or days, the current one last. */
function slotsOf(days: number, now: string): { slots: string[]; since: string } {
  if (days === 1) {
    const slots = Array.from({ length: HOURS }, (_, index) => wibHour(addHours(now, index + 1 - HOURS)));
    return { slots, since: wibHourStart(slots[0] ?? "") };
  }
  const slots = Array.from({ length: days }, (_, index) => addDays(wibDay(now), index + 1 - days));
  return { slots, since: wibDayStart(slots[0] ?? "") };
}

/** The last `days` Jakarta days, today included; one day means the last 24 hours. */
export async function loadTraffic(db: Db, days: number, now: string) {
  const { slots, since } = slotsOf(days, now);
  const from = slots[0] ?? "";
  const byCustomer = eq(user.platformRole, "customer");
  const readCounts = () => (days === 1 ? db.select({ slot: trafficHours.hour, kind: trafficHours.kind, name: trafficHours.name, count: trafficHours.count }).from(trafficHours).where(gte(trafficHours.hour, from)) : db.select({ slot: trafficDays.day, kind: trafficDays.kind, name: trafficDays.name, count: trafficDays.count }).from(trafficDays).where(gte(trafficDays.day, from)));
  const [rows, [first, signUps, published, paid]] = await Promise.all([
    readCounts(),
    db.batch([
      db.select({ day: min(trafficDays.day) }).from(trafficDays),
      db.select({ n: count() }).from(user).where(and(byCustomer, gte(user.createdAt, new Date(since)))),
      db.select({ n: count() }).from(pages).innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner"))).innerJoin(user, eq(user.id, pageMembers.userId)).where(and(byCustomer, isNotNull(pages.publishedAt), gte(pages.publishedAt, since))),
      db.select({ n: count() }).from(orders).where(and(isNotNull(orders.paidAt), gte(orders.paidAt, since))),
    ]),
  ]);
  const listOf = (kind: TrafficKind): Named[] => {
    const totals = new Map<string, number>();
    for (const row of rows) if (row.kind === kind) totals.set(row.name, (totals.get(row.name) ?? 0) + row.count);
    return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  };
  const totalOf = (kind: TrafficKind) => listOf(kind).reduce((total, { count }) => total + count, 0);
  const countOn = new Map(rows.filter(({ name }) => name === "").map((row) => [`${row.slot} ${row.kind}`, row.count]));
  return {
    /** The first day anything was counted; earlier days are unknown, not empty. */
    since: first[0]?.day ?? null,
    /** One bar each: "2026-12-26", or "2026-12-26 13" for an hour. */
    slots: slots.map((at) => ({ at, visitors: countOn.get(`${at} visitors`) ?? 0, views: countOn.get(`${at} views`) ?? 0 })),
    visitors: totalOf("visitors"),
    views: totalOf("views"),
    guestVisitors: totalOf("guest_visitors"),
    guestViews: totalOf("guest_views"),
    botVisits: totalOf("bot"),
    signUps: signUps[0]?.n ?? 0,
    published: published[0]?.n ?? 0,
    paid: paid[0]?.n ?? 0,
    pages: listOf("page").slice(0, LONGEST_LIST),
    sources: listOf("source").slice(0, LONGEST_LIST),
    countries: listOf("country").slice(0, LONGEST_LIST),
    devices: listOf("device"),
    bots: listOf("bot").slice(0, LONGEST_LIST),
  };
}
