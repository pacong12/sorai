import { and, count, eq, gte, isNotNull, lt, min, sql, sum } from "drizzle-orm";
import type { Db } from "../../db/client";
import { orders, pageMembers, pages, trafficDays, trafficVisitors, user } from "../../db/schema";
import type { TrafficKind } from "../../domain/traffic";
import { addDays, wibDay, wibDayStart } from "../../domain/wib";

export type Count = readonly [kind: TrafficKind, name?: string];

export async function isNewVisitor(db: Db, day: string, hash: string): Promise<boolean> {
  const added = await db.insert(trafficVisitors).values({ day, hash }).onConflictDoNothing().returning({ day: trafficVisitors.day });
  return added.length > 0;
}

export async function addCounts(db: Db, day: string, counts: readonly Count[]): Promise<void> {
  await db
    .insert(trafficDays)
    .values(counts.map(([kind, name = ""]) => ({ day, kind, name, count: 1 })))
    .onConflictDoUpdate({ target: [trafficDays.day, trafficDays.kind, trafficDays.name], set: { count: sql`${trafficDays.count} + 1` } });
}

/** Part of the daily batch: who came yesterday no longer matters. */
export const forgetVisitors = (db: Db, now: string) => db.delete(trafficVisitors).where(lt(trafficVisitors.day, wibDay(now)));

const LONGEST_LIST = 10;
type Named = { name: string; count: number };

/** The last `days` Jakarta days, today included. */
export async function loadTraffic(db: Db, days: number, now: string) {
  const today = wibDay(now);
  const from = addDays(today, 1 - days);
  const since = wibDayStart(from);
  const byCustomer = eq(user.platformRole, "customer");
  const [totals, daily, first, signUps, published, paid] = await db.batch([
    db.select({ kind: trafficDays.kind, name: trafficDays.name, count: sum(trafficDays.count).mapWith(Number) }).from(trafficDays).where(gte(trafficDays.day, from)).groupBy(trafficDays.kind, trafficDays.name),
    db.select().from(trafficDays).where(and(gte(trafficDays.day, from), eq(trafficDays.name, ""))),
    db.select({ day: min(trafficDays.day) }).from(trafficDays),
    db.select({ n: count() }).from(user).where(and(byCustomer, gte(user.createdAt, new Date(since)))),
    db.select({ n: count() }).from(pages).innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner"))).innerJoin(user, eq(user.id, pageMembers.userId)).where(and(byCustomer, isNotNull(pages.publishedAt), gte(pages.publishedAt, since))),
    db.select({ n: count() }).from(orders).where(and(isNotNull(orders.paidAt), gte(orders.paidAt, since))),
  ]);
  const listOf = (kind: TrafficKind): Named[] =>
    totals.filter((row) => row.kind === kind).map(({ name, count }) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const totalOf = (kind: TrafficKind) => listOf(kind).reduce((total, { count }) => total + count, 0);
  const countOn = new Map(daily.map((row) => [`${row.day} ${row.kind}`, row.count]));
  return {
    /** The first day anything was counted; earlier days are unknown, not empty. */
    since: first[0]?.day ?? null,
    days: Array.from({ length: days }, (_, index) => {
      const day = addDays(from, index);
      return { day, visitors: countOn.get(`${day} visitors`) ?? 0, views: countOn.get(`${day} views`) ?? 0 };
    }),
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
