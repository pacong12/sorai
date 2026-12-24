import { isOccasion, type OCCASIONS, type Occasion } from "../domain/occasions";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";
import { ar } from "./starters/ar";
import { de } from "./starters/de";
import { en } from "./starters/en";
import { es } from "./starters/es";
import { fr } from "./starters/fr";
import { hi } from "./starters/hi";
import { id } from "./starters/id";
import { ja } from "./starters/ja";
import { ko } from "./starters/ko";
import { ms } from "./starters/ms";
import { pt } from "./starters/pt";
import { zh } from "./starters/zh";

type InvitationStarter = { opening: string; closing: string; /** Names an event of this occasion often has. */ events: readonly string[] };
type CardStarter = { message: string };
export type StarterTexts = { [O in Occasion]: (typeof OCCASIONS)[O]["kind"] extends "invitation" ? InvitationStarter : CardStarter };

const CATALOGS: Record<Locale, StarterTexts> = { id, en, ms, es, pt, fr, de, ar, hi, zh, ja, ko };

/** Example texts the editor offers, in the language of the page rather than of the dashboard. */
export function starterText(locale: string, occasion: string): { opening: string; closing: string; message: string; events: readonly string[] } {
  const empty = { opening: "", closing: "", message: "", events: [] };
  return isOccasion(occasion) ? { ...empty, ...CATALOGS[isLocale(locale) ? locale : DEFAULT_LOCALE][occasion] } : empty;
}
