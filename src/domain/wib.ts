const WIB_OFFSET_MS = 7 * 3_600_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/** "2026-12-26 13:17" in Jakarta, which a spreadsheet reads as a date. The books and the statistics keep Jakarta days. */
export const wibTime = (iso: string): string => new Date(Date.parse(iso) + WIB_OFFSET_MS).toISOString().slice(0, 16).replace("T", " ");
export const wibDay = (iso: string): string => wibTime(iso).slice(0, 10);
/** "2026-12-26 13", the hour in Jakarta. */
export const wibHour = (iso: string): string => wibTime(iso).slice(0, 13);
/** The moment a Jakarta day begins, as we store moments. */
export const wibDayStart = (day: string): string => new Date(`${day}T00:00:00+07:00`).toISOString();

export const wibHourStart = (hour: string): string => new Date(`${hour.replace(" ", "T")}:00:00+07:00`).toISOString();

export const addHours = (iso: string, hours: number): string => new Date(Date.parse(iso) + hours * HOUR_MS).toISOString();
export const addDays = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);
