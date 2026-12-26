import type { Context, MiddlewareHandler } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { DEFAULT_LOCALE, isLocale, matchLocale, type Locale } from "../../i18n/locales";
import { sitePath } from "../../lib/languages";

const COOKIE = "site_lang";
const ONE_YEAR_S = 365 * 24 * 60 * 60;

const rememberLocale = (c: Context, locale: Locale) => setCookie(c, COOKIE, locale, { path: "/", maxAge: ONE_YEAR_S, sameSite: "Lax", secure: new URL(c.req.url).protocol === "https:" });
const languageInPath = (path: string) => path.split("/")[1] ?? "";

/** The language in the address ("/fr/pricing", or `?lang=` on our other pages) wins and is remembered; then the remembered choice; then the browser's Accept-Language. */
export function resolveSiteLocale(c: Context): Locale {
  const inPath = languageInPath(c.req.path);
  const requested = isLocale(inPath) ? inPath : (c.req.query("lang") ?? "");
  if (isLocale(requested)) {
    rememberLocale(c, requested);
    return requested;
  }
  const remembered = getCookie(c, COOKIE) ?? "";
  if (isLocale(remembered)) return remembered;
  return matchLocale(c.req.header("accept-language"));
}

/**
 * Sends "/pricing?lang=fr", the address until v0.5.4, to "/fr/pricing". The language menu still links to `?lang=en`:
 * the plain address follows the browser, so choosing English has to be remembered first.
 */
export const languageAddress: MiddlewareHandler = async (c, next) => {
  const inPath = languageInPath(c.req.path);
  const query = new URL(c.req.url).searchParams;
  const requested = query.get("lang") ?? (inPath === DEFAULT_LOCALE ? inPath : "");
  if (!isLocale(requested)) return next();
  const path = isLocale(inPath) ? c.req.path.slice(inPath.length + 1) || "/" : c.req.path;
  query.delete("lang");
  rememberLocale(c, requested);
  // Asked again every time, so that the cookie is set again too.
  c.header("Cache-Control", "private, no-cache");
  return c.redirect(`${sitePath(path, requested)}${query.size > 0 ? `?${query}` : ""}`, 301);
};
