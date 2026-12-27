/** T-118: one screen each, so a handful tells the year. */
export const MAX_NUMBERS = 10;
export const MAX_NUMBER_VALUE = 12;

/** What a number shows while it counts up: the same signs, with fewer digits. `part` runs from 0 to 1. Text without digits stays as it is. */
export function countedUp(value: string, part: number): string {
  const digits = value.replace(/\D/g, "");
  if (!digits || part >= 1) return value;
  const now = [...String(Math.floor(Number(digits) * part))];
  const first = value.search(/\d/);
  let shown = "";
  for (let i = value.length - 1; i >= 0; i -= 1) {
    const sign = value[i] ?? "";
    // A dot or comma goes once there is no digit left in front of it.
    if (/\d/.test(sign)) shown = (now.pop() ?? "") + shown;
    else if (i < first || now.length > 0 || !/\d/.test(value.slice(i))) shown = sign + shown;
  }
  return shown;
}
