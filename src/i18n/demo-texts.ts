import { ar } from "./demo/ar";
import { de } from "./demo/de";
import { en } from "./demo/en";
import { es } from "./demo/es";
import { fr } from "./demo/fr";
import { hi } from "./demo/hi";
import { id, type DemoTexts } from "./demo/id";
import { ja } from "./demo/ja";
import { ko } from "./demo/ko";
import { ms } from "./demo/ms";
import { pt } from "./demo/pt";
import { zh } from "./demo/zh";
import type { Locale } from "./locales";

const CATALOGS: Record<Locale, DemoTexts> = { id, en, ms, es, pt, fr, de, ar, hi, zh, ja, ko };

/** What the sample pages say, in the language of the visitor. */
export const demoTexts = (locale: Locale): DemoTexts => CATALOGS[locale];
