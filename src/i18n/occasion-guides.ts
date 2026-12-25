import type { Occasion } from "../domain/occasions";
import type { Locale } from "./locales";
import { en } from "./occasion-guides/en";
import { id } from "./occasion-guides/id";

/** What the catalog page of one occasion says beyond its templates. `intro` is also its description in search results. */
export type OccasionGuide = { intro: string; wordingTitle: string; wordings: readonly (readonly [label: string, text: string])[]; tips: readonly string[]; faq: readonly (readonly [question: string, answer: string])[] };
export type OccasionGuides = { labels: { tips: string; questions: string }; guides: Record<Occasion, OccasionGuide> };

const GUIDES: Partial<Record<Locale, OccasionGuides>> = { en, id };

/** Written by hand in English and Indonesian. Other languages leave the section out rather than show another language. */
export function occasionGuide(locale: Locale, occasion: Occasion): (OccasionGuide & { labels: OccasionGuides["labels"] }) | null {
  const texts = GUIDES[locale];
  return texts ? { ...texts.guides[occasion], labels: texts.labels } : null;
}
