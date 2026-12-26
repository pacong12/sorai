import { eventInstant } from "./datetime";
import { DEFAULT_TIMEZONE } from "./timezones";

const DAY_MS = 86_400_000;
const MAX_DAYS_AHEAD = 366;

type Scheduled = { opensAt: string | null; opensZone: string | null };

/** T-092: when the card opens, or null when it has no moment of its own. */
export const opensInstant = ({ opensAt, opensZone }: Scheduled): string | null => (opensAt ? (eventInstant(opensAt, opensZone ?? DEFAULT_TIMEZONE)?.toISOString() ?? null) : null);

/** The same, while that moment is still to come. */
export function waitsUntil(card: Scheduled, now: string): string | null {
  const opens = opensInstant(card);
  return opens && Date.parse(opens) > Date.parse(now) ? opens : null;
}

/** Still to come, and no more than a year away. */
export function isGoodSchedule(card: Scheduled, now: string): boolean {
  const opens = waitsUntil(card, now);
  return opens !== null && Date.parse(opens) - Date.parse(now) <= MAX_DAYS_AHEAD * DAY_MS;
}
