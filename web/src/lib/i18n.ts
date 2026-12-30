import type { BillLine } from "@domain/billing"
import { formatMoney } from "@domain/money"
import type { Currency } from "@domain/regions"
import { type DashboardMessages, loadDashboardMessages, type SiteMessages } from "@i18n/dashboard-messages"
import { isLocale, type Locale, matchLocale, textDirection } from "@i18n/locales"

// The same cookie as the public site (site-locale.ts), so the language follows the visitor into the dashboard.
const COOKIE = "site_lang"
const ONE_YEAR_S = 365 * 24 * 60 * 60

export let locale: Locale
/** Dashboard texts in the visitor's language. Set once before the app module loads; switching language reloads. */
export let m: DashboardMessages
/** Occasion, plan and feature names shared with the public site. */
export let site: SiteMessages

function preferredLocale(): Locale {
  const saved = document.cookie.match(/(?:^|; )site_lang=([a-z]+)/)?.[1] ?? ""
  return isLocale(saved) ? saved : matchLocale(navigator.languages.join(","))
}

export async function initI18n(): Promise<void> {
  locale = preferredLocale()
  ;[m, site] = await loadDashboardMessages(locale)
  document.documentElement.lang = locale
  document.documentElement.dir = textDirection(locale)
}

function setCookie(name: string, value: string): void {
  const secure = window.location.protocol === "https:" ? "; secure" : ""
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR_S}; samesite=lax${secure}`
}

export function switchLocale(next: Locale): void {
  setCookie(COOKIE, next)
  window.location.reload()
}

const codes = (): Record<string, string> => m.codes

export const hasMessage = (code: string) => Object.hasOwn(codes(), code)
export const messageText = (code: string) => codes()[code] ?? m.codes.unexpected

export const occasionName = (occasion: string) => (site.occasions as Record<string, string>)[occasion] ?? occasion

export const formatDay = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(iso))
export const formatPrice = (amount: number, currency: Currency) => formatMoney(amount, currency, locale)
export const itemName = (code: BillLine["code"]) => (code === "minimum" ? site.minimumCharge : code === "discount" ? site.discount : code === "credit" ? site.credit : site.billItems[code])

/** What an extra adds to the bill. With the package that is nothing (T-133). */
export const extraPrice = (amount: number, currency: Currency) => (amount === 0 ? `${formatPrice(0, currency)} (${site.billItems.bundle})` : formatPrice(amount, currency))

/** The server reads this cookie on every request (visitor-region.ts), so the prices on every screen follow. */
export function switchCurrency(next: Currency): void {
  setCookie("site_currency", next)
  window.location.reload()
}
