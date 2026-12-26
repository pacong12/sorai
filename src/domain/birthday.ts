/** A day of the year as "MM-DD". The year is never asked: greeting someone does not need their age. */
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const DAY_MS = 86_400_000;

export const isDayOfYear = (value: string): boolean => {
  const [, month = "", day = ""] = /^(\d{2})-(\d{2})$/.exec(value) ?? [];
  return Number(day) >= 1 && Number(day) <= (DAYS_IN_MONTH[Number(month) - 1] ?? 0);
};

/** The days of the year from one date to another, both included. 29 February is kept on 28 February in a year without it. */
export function daysOfYear(from: string, to: string): string[] {
  const days: string[] = [];
  for (let at = Date.parse(from); at <= Date.parse(to); at += DAY_MS) {
    const date = new Date(at).toISOString().slice(0, 10);
    days.push(date.slice(5));
    if (date.endsWith("-02-28") && new Date(at + DAY_MS).getUTCMonth() === 2) days.push("02-29");
  }
  return days;
}
