import { type CountdownParts, countdownParts } from "../countdown";
import { eventInstant, formatDate, formatEventHours } from "../datetime";
import { occasionSpec } from "../occasions";
import type { EventFacts } from "./model";

type EventInfo = { startsAt: string; endsAt: string | null; timezone: string; venueName: string; title: string; address: string };
type PersonInfo = { role: string; fullName: string; nickname: string | null; parentsText?: string | null };

export const COUNTDOWN_UNITS = ["days", "hours", "minutes", "seconds"] as const satisfies readonly (keyof CountdownParts)[];

/** "hari", "jam"… as the language itself names them. */
export const unitNames = (locale: string): string[] =>
  ["day", "hour", "minute", "second"].map((unit) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).formatToParts(2).find(({ type }) => type === "unit")?.value.trim() ?? unit);

export const firstEvent = <T extends { startsAt: string }>(events: readonly T[]): T | undefined => events.reduce<T | undefined>((first, event) => (!first || event.startsAt < first.startsAt ? event : first), undefined);

export const factsOf = (event: EventInfo, locale: string): EventFacts => ({
  date: formatDate(event.startsAt.slice(0, 10), locale),
  time: formatEventHours(event.startsAt, event.timezone, event.endsAt, locale),
  place: event.venueName,
  title: event.title,
  address: event.address,
  startsAt: eventInstant(event.startsAt, event.timezone)?.toISOString() ?? null,
  units: unitNames(locale),
});

/** The ones the invitation is about. Parents and hosts are left out when there is somebody else. */
function mainOf(people: readonly PersonInfo[], occasion: string): readonly PersonInfo[] {
  const [main] = occasionSpec(occasion)?.personRoles ?? [];
  // A couple has two roles, and both are in the middle of it.
  const isMain = ({ role }: PersonInfo) => role === main || (main === "groom" && role === "bride");
  return people.some(isMain) ? people.filter(isMain) : people;
}
/** "Rani & Dimas" */
export function peopleOf(people: readonly PersonInfo[], occasion: string): string {
  const names = mainOf(people, occasion).map(({ nickname, fullName }) => nickname?.trim() || fullName);
  return names.length < 3 ? names.join(" & ") : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;
}

export const personsOf = (people: readonly PersonInfo[], occasion: string) => mainOf(people, occasion).map(({ fullName, parentsText }) => ({ name: fullName, parents: parentsText?.trim() ?? "" }));
/** Whether an occasion is about a couple, one person, or whoever gives it. */
export const aboutOf = (occasion: string): "couple" | "one" | "host" => {
  const [main] = occasionSpec(occasion)?.personRoles ?? [];
  return main === "groom" || main === "partner" ? "couple" : main === "host" || main === undefined ? "host" : "one";
};

/** What the countdown reads now; null once the event has started. */
export const timeLeft = (event: EventFacts | null | undefined, now: number): CountdownParts | null => (event?.startsAt ? countdownParts(Date.parse(event.startsAt), now) : null);
