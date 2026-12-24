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

const DATE_FORMAT = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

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

/** "Sabtu, 14 Februari 2027 · 09.00 WIB" */
export function formatEventTime(startsAt: string, timezone: string, endsAt?: string | null): string {
  const start = parseLocal(startsAt);
  if (!start) return startsAt;
  const zone = ZONE_LABELS[timezone] ?? "";
  const end = endsAt ? parseLocal(endsAt) : null;
  const time = end ? `${clock(start)}–${clock(end)}` : `${clock(start)} – selesai`;
  return `${DATE_FORMAT.format(start)} · ${time} ${zone}`.trim();
}

function clock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getUTCHours())}.${pad(date.getUTCMinutes())}`;
}
