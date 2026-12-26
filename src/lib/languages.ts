import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from "../i18n/locales";
import { absoluteUrl } from "./assets";

/** Where a marketing page lives in a language: "/pricing" in English, "/fr/pricing" in French. */
export function sitePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return `/${locale}${path.replace(/^\/(?=#|$)/, "")}`;
}

export const pageUrl = (path: string, locale: Locale): string => absoluteUrl(sitePath(path, locale));

/** `languages` holds only those with a text of their own; a page read in any other is a copy of its last one. */
export function languageLinks(path: string, locale: Locale, languages: readonly Locale[] = LOCALE_CODES) {
  const shown = languages.includes(locale) ? locale : (languages.at(-1) ?? DEFAULT_LOCALE);
  return { canonical: pageUrl(path, shown), alternates: [...languages.map((code) => ({ code: code as string, href: pageUrl(path, code) })), { code: "x-default", href: pageUrl(path, DEFAULT_LOCALE) }] };
}
