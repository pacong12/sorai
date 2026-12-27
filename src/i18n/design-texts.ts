import type { DesignTexts } from "./design/id";
import type { Locale } from "./locales";

export type { DesignTexts };

const LOADERS: Record<Locale, () => Promise<DesignTexts>> = {
  id: async () => (await import("./design/id")).id,
  en: async () => (await import("./design/en")).en,
  ms: async () => (await import("./design/ms")).ms,
  es: async () => (await import("./design/es")).es,
  pt: async () => (await import("./design/pt")).pt,
  fr: async () => (await import("./design/fr")).fr,
  de: async () => (await import("./design/de")).de,
  ar: async () => (await import("./design/ar")).ar,
  hi: async () => (await import("./design/hi")).hi,
  zh: async () => (await import("./design/zh")).zh,
  ja: async () => (await import("./design/ja")).ja,
  ko: async () => (await import("./design/ko")).ko,
};

/** Texts of the card editor. */
export const loadDesignTexts = (locale: Locale) => LOADERS[locale]();
