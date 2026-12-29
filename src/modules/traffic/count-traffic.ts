import type { Context, MiddlewareHandler } from "hono";
import { areaOf, botName, countryOf, deviceOf, sourceOf } from "../../domain/traffic";
import { wibDay } from "../../domain/wib";
import type { AppEnv } from "../../env";
import { LOCALE_CODES } from "../../i18n/locales";
import { saltedHash } from "../../lib/salted-hash";
import { addCounts, isNewVisitor, type Count } from "./traffic.repository";

const MAX_USER_AGENT = 400;
const header = (c: Context, name: string) => c.req.header(name) ?? "";

/** Loaded ahead of a visit, or inside a frame: nobody is looking at it as a page. */
const isLookedAt = (c: Context) => !/prefetch|prerender/.test(`${header(c, "sec-purpose")} ${header(c, "purpose")}`) && ["", "document"].includes(header(c, "sec-fetch-dest"));

async function count(c: Context<AppEnv>, area: NonNullable<ReturnType<typeof areaOf>>): Promise<void> {
  const db = c.get("db");
  const now = c.get("now")();
  const day = wibDay(now);
  const userAgent = header(c, "user-agent").slice(0, MAX_USER_AGENT);
  const ip = header(c, "cf-connecting-ip");
  const bot = botName({ userAgent, secFetchDest: header(c, "sec-fetch-dest"), ip });
  if (bot) return addCounts(db, now, [["bot", bot]]);
  // The day is part of the hash, so the same person cannot be followed from one day to the next.
  const hash = await saltedHash([day, area.area, ip, userAgent].join("|"), c.env.IP_HASH_SALT);
  const isNew = await isNewVisitor(db, day, hash);
  if (area.area === "guest") return addCounts(db, now, isNew ? [["guest_views"], ["guest_visitors"]] : [["guest_views"]]);
  const counts: Count[] = [["views"], ["page", area.page]];
  if (isNew) {
    const url = new URL(c.req.url);
    const source = sourceOf({ query: url.searchParams, referer: header(c, "referer"), ownHost: new URL(c.env.BASE_URL).host });
    counts.push(["visitors"], ["source", source], ["country", countryOf(header(c, "cf-ipcountry"))], ["device", deviceOf(userAgent)]);
  }
  return addCounts(db, now, counts);
}

/** T-105: counts a page once it has been answered. No cookie, no address kept; a problem here never reaches the visitor. */
export const countTraffic: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();
  if (c.req.method !== "GET" || (c.res.status !== 200 && c.res.status !== 304)) return;
  const area = areaOf(c.req.path, LOCALE_CODES);
  if (!area || !isLookedAt(c)) return;
  const counting = count(c, area).catch((error: unknown) => console.error("A visit could not be counted", error));
  let context: { waitUntil(promise: Promise<unknown>): void } | undefined;
  try {
    context = c.executionCtx;
  } catch {
    // Outside a Worker, as in the tests, there is nothing to hand the work to.
  }
  if (context) context.waitUntil(counting);
  else await counting;
};
