import type { Locale } from "./locales";
import { ar } from "./public/ar";
import { de } from "./public/de";
import { en } from "./public/en";
import { es } from "./public/es";
import { fr } from "./public/fr";
import { hi } from "./public/hi";
import { id, type PublicMessages } from "./public/id";
import { ja } from "./public/ja";
import { ko } from "./public/ko";
import { ms } from "./public/ms";
import { pt } from "./public/pt";
import { zh } from "./public/zh";

export type { PublicMessages };

const CATALOGS: Record<Locale, PublicMessages> = { id, en, ms, es, pt, fr, de, ar, hi, zh, ja, ko };

/** Texts a guest sees on an invitation or card, in the language the owner chose for the page. */
export function publicMessages(locale: Locale): PublicMessages {
  return CATALOGS[locale];
}

const FLASH_CODES = ["ok_rsvp", "ok_wish", "invalid_input", "pax_over_quota", "rate_limited", "closed", "rsvp_closed", "demo_reply", "ok_note", "ok_photos", "voice_too_large", "voice_type", "card_full", "lock_wrong", "lock_wait"] as const;
type FlashCode = (typeof FLASH_CODES)[number];

const isFlashCode = (code: string | undefined): code is FlashCode => FLASH_CODES.some((known) => known === code);

export function publicFlash(messages: PublicMessages, code: string | undefined): string | undefined {
  return isFlashCode(code) ? messages[code] : undefined;
}
