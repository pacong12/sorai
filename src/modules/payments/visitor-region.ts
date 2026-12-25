import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { type Currency, type Region, regionFor } from "../../domain/regions";
import type { AppEnv } from "../../env";

const COOKIE = "site_currency";
const ONE_YEAR_S = 365 * 24 * 60 * 60;
const isCurrency = (value: string | undefined): value is Currency => value === "IDR" || value === "USD";

/** Whose prices this visitor sees on the public site, whether or not dollars can be paid yet. */
export function shownRegion<E extends AppEnv>(c: Context<E>): Region {
  const asked = c.req.query("currency");
  if (isCurrency(asked)) setCookie(c, COOKIE, asked, { path: "/", maxAge: ONE_YEAR_S, sameSite: "Lax", secure: c.env.BASE_URL.startsWith("https:") });
  const remembered = getCookie(c, COOKIE);
  return regionFor(c.req.header("cf-ipcountry"), isCurrency(asked) ? asked : isCurrency(remembered) ? remembered : undefined);
}

/** Whose prices this visitor pays. Until Paddle is set up nobody could pay in dollars, so every bill is in rupiah. */
export const visitorRegion = <E extends AppEnv>(c: Context<E>): Region => (c.get("paddle") ? shownRegion(c) : "id");
