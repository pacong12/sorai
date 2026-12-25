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

/** Place of "How do I pay?" in every `faq`. */
const HOW_TO_PAY = 1;

/** Today's answer to "How do I pay?". */
export const howToPay = (locale: Locale, canPayDollars: boolean): string => siteMessages(locale, canPayDollars).faq[HOW_TO_PAY]?.[1] ?? "";

/** Texts on the landing and pricing pages. The answer to "How do I pay?" depends on whether dollars can be paid yet. */
export function siteMessages(locale: Locale, canPayDollars = false): SiteMessages {
  const texts = CATALOGS[locale];
  return { ...texts, faq: texts.faq.map((entry, index) => (index === HOW_TO_PAY ? [entry[0] ?? "", canPayDollars ? texts.payAnywhere : `${entry[1] ?? ""} ${texts.dollarsSoon}`] : entry)) };
}
