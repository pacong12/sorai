const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const ZONE_LABELS: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

const DAY_MS = 86_400_000;

/** Indonesian readers expect WIB/WITA/WIT; everything else gets the zone's own short name. */
const INDONESIAN_ZONE_LABEL_LOCALES = new Set(["id", "ms"]);

const formatters = new Map<string, { date: Intl.DateTimeFormat; time: Intl.DateTimeFormat }>();

function formattersFor(locale: string) {
  const cached = formatters.get(locale);
  if (cached) return cached;
  const created = {
    date: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    time: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }),
  };
  formatters.set(locale, created);
  return created;
}

function zoneLabel(timezone: string, locale: string, instant: Date | null): string {
  const indonesian = INDONESIAN_ZONE_LABEL_LOCALES.has(locale) ? ZONE_LABELS[timezone] : undefined;
  if (indonesian) return indonesian;
  if (!instant) return "";
  const parts = new Intl.DateTimeFormat(locale, { timeZone: timezone, timeZoneName: "short" }).formatToParts(instant);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? "";
}

export function isLocalDateTime(value: string): boolean {
  return parseLocal(value) !== null;
}

function parseLocal(value: string): Date | null {
  const match = LOCAL_DATETIME.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  if (y === undefined || mo === undefined || d === undefined || h === undefined || mi === undefined) return null;
  // Stored as wall-clock time in the event's zone; UTC is only a neutral carrier for formatting.
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const roundTrips = date.getUTCMonth() === mo - 1 && date.getUTCDate() === d && h < 24 && mi < 60;
  return roundTrips ? date : null;
}

const zoneClocks = new Map<string, Intl.DateTimeFormat | null>();

/** null for a zone the runtime does not know. */
function zoneClock(timezone: string): Intl.DateTimeFormat | null {
  const cached = zoneClocks.get(timezone);
  if (cached !== undefined) return cached;
  let clock: Intl.DateTimeFormat | null = null;
  try {
    clock = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  zoneClocks.set(timezone, clock);
  return clock;
}

/** How far the zone's wall clock is ahead of UTC at this instant; daylight saving included. */
function offsetAt(clock: Intl.DateTimeFormat, instantMs: number): number {
  const parts = clock.formatToParts(instantMs);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - instantMs;
}

/**
 * Wall-clock time in the event's zone → instant. When clocks go back, a repeated time means its
 * first occurrence; when they go forward, a skipped time moves on by the skipped amount.
 */
export function eventInstant(local: string, timezone: string): Date | null {
  const wall = parseLocal(local)?.getTime();
  const clock = zoneClock(timezone);
  if (wall === undefined || !clock) return null;
  const before = offsetAt(clock, wall - DAY_MS);
  const after = offsetAt(clock, wall + DAY_MS);
  const matches = [before, after].find((offset) => offsetAt(clock, wall - offset) === offset);
  return new Date(wall - (matches ?? before));
}

/** "Sabtu, 14 Februari 2027" for a YYYY-MM-DD day, in the page's language. */
export function formatDate(day: string, locale: string): string {
  const date = parseLocal(`${day}T00:00`);
  return date ? formattersFor(locale).date.format(date) : day;
}

export type DayParts = { weekday: string; day: string; month: string; year: string };

/** The date of a local time in separate pieces, to set large on a poster or ticket. */
export function dayParts(local: string, locale: string): DayParts | null {
  const date = parseLocal(local);
  if (!date) return null;
  const piece = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date);
  return { weekday: piece({ weekday: "long" }), day: String(date.getUTCDate()), month: piece({ month: "long" }), year: String(date.getUTCFullYear()) };
}

export function isLocalDate(value: string): boolean {
  return parseLocal(`${value}T00:00`) !== null;
}

/** The first instant after the given day has ended in the zone. */
export function endOfDay(day: string, timezone: string): Date | null {
  const start = parseLocal(`${day}T00:00`);
  return start && eventInstant(new Date(start.getTime() + DAY_MS).toISOString().slice(0, 16), timezone);
}

type EventTimeOptions = { locale?: string; untilFinished?: string };

/** "Sabtu, 14 Februari 2027 · 09.00 – selesai WIB", in the page's language. */
export function formatEventTime(startsAt: string, timezone: string, endsAt?: string | null, options: EventTimeOptions = {}): string {
  const { locale = "id", untilFinished = "selesai" } = options;
  const start = parseLocal(startsAt);
  if (!start) return startsAt;
  const { date, time } = formattersFor(locale);
  const end = endsAt ? parseLocal(endsAt) : null;
  const range = end ? `${time.format(start)}–${time.format(end)}` : `${time.format(start)} – ${untilFinished}`;
  return `${date.format(start)} · ${range} ${zoneLabel(timezone, locale, eventInstant(startsAt, timezone))}`.trim();
}

/** "09.00–11.00 WIB", without the day. */
export function formatEventHours(startsAt: string, timezone: string, endsAt: string | null, locale: string): string {
  const [start, end] = [parseLocal(startsAt), endsAt ? parseLocal(endsAt) : null];
  if (!start) return startsAt;
  const { time } = formattersFor(locale);
  return `${time.format(start)}${end ? `–${time.format(end)}` : ""} ${zoneLabel(timezone, locale, eventInstant(startsAt, timezone))}`.trim();
}

/** "Sabtu, 14 Februari 2027 · 00.00 WIB": one moment, for a card that opens then. */
export function formatMoment(local: string, timezone: string, locale: string): string {
  const day = parseLocal(local);
  if (!day) return local;
  const { date, time } = formattersFor(locale);
  return `${date.format(day)} · ${time.format(day)} ${zoneLabel(timezone, locale, eventInstant(local, timezone))}`.trim();
}
