import type { DashboardMessages } from "./dashboard/id";
import type { Locale } from "./locales";
import type { SiteMessages } from "./site/id";

export type { DashboardMessages, SiteMessages };

/** Dashboard texts, plus the site catalogue for occasion, plan and feature names. One chunk per language. */
const LOADERS: Record<Locale, () => Promise<[DashboardMessages, SiteMessages]>> = {
  id: async () => [(await import("./dashboard/id")).id, (await import("./site/id")).id],
  en: async () => [(await import("./dashboard/en")).en, (await import("./site/en")).en],
  ms: async () => [(await import("./dashboard/ms")).ms, (await import("./site/ms")).ms],
  es: async () => [(await import("./dashboard/es")).es, (await import("./site/es")).es],
  pt: async () => [(await import("./dashboard/pt")).pt, (await import("./site/pt")).pt],
  fr: async () => [(await import("./dashboard/fr")).fr, (await import("./site/fr")).fr],
  de: async () => [(await import("./dashboard/de")).de, (await import("./site/de")).de],
  ar: async () => [(await import("./dashboard/ar")).ar, (await import("./site/ar")).ar],
  hi: async () => [(await import("./dashboard/hi")).hi, (await import("./site/hi")).hi],
  zh: async () => [(await import("./dashboard/zh")).zh, (await import("./site/zh")).zh],
  ja: async () => [(await import("./dashboard/ja")).ja, (await import("./site/ja")).ja],
  ko: async () => [(await import("./dashboard/ko")).ko, (await import("./site/ko")).ko],
};

export const loadDashboardMessages = (locale: Locale) => LOADERS[locale]();
