import type { Locale } from "./locales";
import { ar } from "./site/ar";
import { de } from "./site/de";
import { en } from "./site/en";
import { es } from "./site/es";
import { fr } from "./site/fr";
import { hi } from "./site/hi";
import { id, type SiteMessages } from "./site/id";
import { ja } from "./site/ja";
import { ko } from "./site/ko";
import { ms } from "./site/ms";
import { pt } from "./site/pt";
import { zh } from "./site/zh";

export type { SiteMessages };

const CATALOGS: Record<Locale, SiteMessages> = { id, en, ms, es, pt, fr, de, ar, hi, zh, ja, ko };

/** Texts on the landing and pricing pages. */
export function siteMessages(locale: Locale): SiteMessages {
  return CATALOGS[locale];
}
