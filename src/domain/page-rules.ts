import { endOfDay } from "./datetime";
import type { PageKind } from "./occasions";
import { DEFAULT_TIMEZONE } from "./timezones";

export type PageStatus = "draft" | "published" | "archived" | "suspended";
export type PageAction = "publish" | "unpublish" | "archive" | "suspend" | "restore" | "extend";

const TRANSITIONS: Record<PageAction, { from: readonly PageStatus[]; to: PageStatus }> = {
  publish: { from: ["draft"], to: "published" },
  unpublish: { from: ["published"], to: "draft" },
  archive: { from: ["published"], to: "archived" },
  suspend: { from: ["draft", "published"], to: "suspended" },
  restore: { from: ["suspended"], to: "draft" },
  extend: { from: ["archived"], to: "published" },
};

export function nextStatus(current: PageStatus, action: PageAction): PageStatus | null {
  const rule = TRANSITIONS[action];
  return rule.from.includes(current) ? rule.to : null;
}

export type PublishInput = {
  kind: PageKind;
  peopleCount: number;
  eventCount: number;
  senderName: string;
  message: string;
  /** T-103: how many things lie on a page drawn by its owner; left out or null = not such a page. */
  designed?: number | null;
};

export type PublishBlocker = "needs_person" | "needs_event" | "needs_sender" | "needs_message" | "needs_design";

/** AC-02.1: what is still missing before a page may be published. */
export function publishBlockers(input: PublishInput): PublishBlocker[] {
  if (input.kind === "invitation") {
    const blockers: PublishBlocker[] = [];
    if (input.peopleCount < 1) blockers.push("needs_person");
    if (input.eventCount < 1) blockers.push("needs_event");
    if (input.designed === 0) blockers.push("needs_design");
    return blockers;
  }
  const blockers: PublishBlocker[] = [];
  if (!input.senderName.trim()) blockers.push("needs_sender");
  // The words are on the drawing itself.
  if (typeof input.designed === "number") {
    if (input.designed === 0) blockers.push("needs_design");
  } else if (!input.message.trim()) blockers.push("needs_message");
  return blockers;
}

/** BR-04: archived pages stay readable but stop collecting responses. */
export function acceptsResponses(status: PageStatus): boolean {
  return status === "published";
}

type TimedEvent = { startsAt: string; timezone: string };

/** T-025: the deadline day counts in full, in the zone of the page's first event. */
export function rsvpDeadlinePassed(deadline: string | null, events: readonly TimedEvent[], now: string): boolean {
  if (!deadline) return false;
  const first = events.reduce<TimedEvent | null>((earliest, event) => (!earliest || event.startsAt < earliest.startsAt ? event : earliest), null);
  const end = endOfDay(deadline, first?.timezone ?? DEFAULT_TIMEZONE);
  return end !== null && Date.parse(now) >= end.getTime();
}

const CARD_ACTIVE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/** BR-04: invitations stay interactive until 1 year after the last event; cards for 90 days after publishing. */
export function interactiveUntil(kind: PageKind, publishedAt: string, eventStarts: readonly string[]): string {
  if (kind === "card" || eventStarts.length === 0) {
    return new Date(Date.parse(publishedAt) + CARD_ACTIVE_DAYS * DAY_MS).toISOString();
  }
  const last = eventStarts.reduce((latest, start) => (start > latest ? start : latest));
  const [year, month, day] = last.slice(0, 10).split("-").map(Number);
  // Date.UTC rolls 29 Feb into 1 Mar when the next year is not a leap year.
  return new Date(Date.UTC((year ?? 0) + 1, (month ?? 1) - 1, day ?? 1, 23, 59, 59, 999)).toISOString();
}

export function isPubliclyVisible(status: PageStatus): boolean {
  return status === "published" || status === "archived";
}
