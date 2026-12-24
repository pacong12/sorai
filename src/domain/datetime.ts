const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const ZONE_LABELS: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

const ZONE_OFFSET_HOURS: Record<string, number> = {
  "Asia/Jakarta": 7,
  "Asia/Makassar": 8,
  "Asia/Jayapura": 9,
};

const HOUR_MS = 3_600_000;

/** Indonesian readers expect WIB/WITA/WIT; every other language gets the zone's own short name. */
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
  if (INDONESIAN_ZONE_LABEL_LOCALES.has(locale)) return ZONE_LABELS[timezone] ?? "";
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

/** Indonesian zones have no daylight saving, so a fixed offset turns wall-clock time into an instant. */
export function eventInstant(local: string, timezone: string): Date | null {
  const wall = parseLocal(local);
  const offset = ZONE_OFFSET_HOURS[timezone];
  if (!wall || offset === undefined) return null;
  return new Date(wall.getTime() - offset * HOUR_MS);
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
