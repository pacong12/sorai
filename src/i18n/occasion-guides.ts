import type { Occasion } from "../domain/occasions";
import type { Locale } from "./locales";
import { en } from "./occasion-guides/en";
import { id } from "./occasion-guides/id";
import { ar } from "./occasion-guides/ar";
import { de } from "./occasion-guides/de";
import { es } from "./occasion-guides/es";
import { fr } from "./occasion-guides/fr";
import { hi } from "./occasion-guides/hi";
import { ja } from "./occasion-guides/ja";
import { ko } from "./occasion-guides/ko";
import { ms } from "./occasion-guides/ms";
import { pt } from "./occasion-guides/pt";
import { zh } from "./occasion-guides/zh";

/** What the catalog page of one occasion says beyond its templates. `intro` is also its description in search results. */
export type OccasionGuide = { intro: string; wordingTitle: string; wordings: readonly (readonly [label: string, text: string])[]; tips: readonly string[]; faq: readonly (readonly [question: string, answer: string])[] };
export type OccasionGuides = { labels: { tips: string; questions: string }; guides: Record<Occasion, OccasionGuide> };

/** The shorter form for the other languages: an introduction and texts to copy, in the customs of that language, without tips and questions. */
export type OccasionWordings = { title: string; guides: Record<Occasion, readonly [intro: string, wordings: OccasionGuide["wordings"]]> };

const FULL: Partial<Record<Locale, OccasionGuides>> = { en, id };
const SHORT = { ar, de, es, fr, hi, ja, ko, ms, pt, zh } satisfies Partial<Record<Locale, OccasionWordings>>;

export function occasionGuide(locale: Locale, occasion: Occasion): OccasionGuide & { labels: OccasionGuides["labels"] } {
  const full = FULL[locale];
  if (full) return { ...full.guides[occasion], labels: full.labels };
  const { title, guides } = SHORT[locale as keyof typeof SHORT];
  const [intro, wordings] = guides[occasion];
  return { intro, wordingTitle: title, wordings, tips: [], faq: [], labels: { tips: "", questions: "" } };
}
