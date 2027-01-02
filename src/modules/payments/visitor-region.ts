import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { type Currency, isCurrency, type Region, regionFor } from "../../domain/regions";
import type { AppEnv } from "../../env";

const COOKIE = "site_currency";
const ONE_YEAR_S = 365 * 24 * 60 * 60;
const currencyIn = (value: string | undefined): Currency | undefined => (value !== undefined && isCurrency(value) ? value : undefined);

/** What Cloudflare says; undefined on a developer's machine. */
export const visitorCountry = <E extends AppEnv>(c: Context<E>): string | undefined => c.req.header("cf-ipcountry");

/** Whose prices this visitor sees on the public site, whether or not Polar is set up yet. */
export function shownRegion<E extends AppEnv>(c: Context<E>): Region {
  const asked = currencyIn(c.req.query("currency"));
  if (asked) setCookie(c, COOKIE, asked, { path: "/", maxAge: ONE_YEAR_S, sameSite: "Lax", secure: c.env.BASE_URL.startsWith("https:") });
  return regionFor(visitorCountry(c), asked ?? currencyIn(getCookie(c, COOKIE)));
}

/** Whose prices this visitor pays. Until Polar is set up only rupiah can be paid, so every bill is in rupiah. */
export const visitorRegion = <E extends AppEnv>(c: Context<E>): Region => (c.get("polar") ? shownRegion(c) : "id");
