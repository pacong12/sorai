import type { DashboardMessages } from "./dashboard/id";
import { en as enDashboard } from "./dashboard/en";
import { id as idDashboard } from "./dashboard/id";
import { ms as msDashboard } from "./dashboard/ms";
import { en } from "./help-guides/en";
import { id } from "./help-guides/id";
import { ms } from "./help-guides/ms";
import type { Locale } from "./locales";

/** In reading order. Each is an address: /docs/<topic>. */
export const HELP_TOPICS = ["getting-started", "design", "guests", "replies", "check-in", "guest-photos", "payments", "manage", "wedding-planner"] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

/** A paragraph, steps to follow in order, or a list of points. Words between asterisks are names on the screen. */
export type HelpBlock = string | { steps: readonly string[] } | { points: readonly string[] };
export type HelpSection = readonly [anchor: string, heading: string, blocks: readonly HelpBlock[]];
export type HelpGuide = { title: string; intro: string; sections: readonly HelpSection[] };
export type HelpTexts = { title: string; intro: string; onThisPage: string; next: string; previous: string; stuck: string; write: string; guides: Record<HelpTopic, HelpGuide> };
/** `howToPay` is the answer the site gives today; it changes once dollars can be paid. */
export type HelpFacts = { howToPay: string };

/** The languages the guides are written in. English stays last: a page read in any other language is a copy of the last one. */
export const helpLanguages = ["id", "ms", "en"] as const satisfies readonly Locale[];
export type HelpLanguage = (typeof helpLanguages)[number];

const WRITERS: Record<HelpLanguage, (facts: HelpFacts) => HelpTexts> = {
  id: (facts) => id(idDashboard, facts),
  en: (facts) => en(enDashboard, facts),
  ms: (facts) => ms(msDashboard, facts),
};

/** The language the guides are read in by someone who uses the site in `locale`. */
export const helpLanguageFor = (locale: Locale): HelpLanguage => helpLanguages.find((language) => language === locale) ?? "en";

/** Other languages read the English guides. Button names come from the dashboard itself, so they always say the same. */
export const helpTexts = (language: HelpLanguage, facts: HelpFacts): HelpTexts => WRITERS[language](facts);
export type HelpWriter = (d: DashboardMessages, facts: HelpFacts) => HelpTexts;
