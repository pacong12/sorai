import type { Locale } from "./locales";
import { en } from "./legal/en";
import { id } from "./legal/id";

export const LEGAL_PAGES = ["terms", "privacy", "refund"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

/** A paragraph, or a list of points. */
type Block = string | string[];
export type LegalText = { title: string; intro: string; sections: [heading: string, blocks: Block[]][] };
type Details = { brand: string; company: string; address: string; email: string };

export type LegalTexts = Record<LegalPage, (details: Details) => LegalText> & { updated: string; contact: string; missingName: string; missingAddress: string; languageNote: string };

/** The languages the legal texts are written in. */
export const legalLanguages = ["id", "en"] as const satisfies readonly Locale[];

/** Legal texts exist in Indonesian, which is binding, and English. Other languages read the English one. */
export const legalTexts = (locale: Locale): { texts: LegalTexts; language: "id" | "en" } => (locale === "id" ? { texts: id, language: "id" } : { texts: en, language: "en" });
