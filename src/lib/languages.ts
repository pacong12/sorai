import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from "../i18n/locales";
import { absoluteUrl } from "./assets";

/** The one address of a page in a language: the plain path in Indonesian, `?lang=` in the others. */
export const pageUrl = (path: string, locale: Locale): string => absoluteUrl(locale === DEFAULT_LOCALE ? path : `${path}?lang=${locale}`);

/** `languages` holds only those with a text of their own; a page read in any other is a copy of its last one. */
export function languageLinks(path: string, locale: Locale, languages: readonly Locale[] = LOCALE_CODES) {
  const shown = languages.includes(locale) ? locale : (languages.at(-1) ?? DEFAULT_LOCALE);
  return { canonical: pageUrl(path, shown), alternates: [...languages.map((code) => ({ code: code as string, href: pageUrl(path, code) })), { code: "x-default", href: pageUrl(path, DEFAULT_LOCALE) }] };
}
