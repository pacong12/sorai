import type { DashboardMessages } from "./dashboard/id";
import { en as enDashboard } from "./dashboard/en";
import { id as idDashboard } from "./dashboard/id";
import { en } from "./help-guides/en";
import { id } from "./help-guides/id";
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

/** The languages the guides are written in. */
export const helpLanguages = ["id", "en"] as const satisfies readonly Locale[];

/** Other languages read the English guides. Button names come from the dashboard itself, so both always say the same. */
export const helpTexts = (language: (typeof helpLanguages)[number], facts: HelpFacts): HelpTexts => (language === "id" ? id(idDashboard, facts) : en(enDashboard, facts));
export type HelpWriter = (d: DashboardMessages, facts: HelpFacts) => HelpTexts;
