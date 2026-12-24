import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { isLocale, matchLocale, type Locale } from "../../i18n/locales";

const COOKIE = "sorai_lang";
const ONE_YEAR_S = 365 * 24 * 60 * 60;

/** `?lang=` wins and is remembered; then the remembered choice; then the browser's Accept-Language. */
export function resolveSiteLocale(c: Context): Locale {
  const requested = c.req.query("lang") ?? "";
  if (isLocale(requested)) {
    setCookie(c, COOKIE, requested, { path: "/", maxAge: ONE_YEAR_S, sameSite: "Lax", secure: new URL(c.req.url).protocol === "https:" });
    return requested;
  }
  const remembered = getCookie(c, COOKIE) ?? "";
  if (isLocale(remembered)) return remembered;
  return matchLocale(c.req.header("accept-language"));
}
