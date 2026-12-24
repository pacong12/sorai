const NON_DIGITS = /\D/g;

/** Normalizes Indonesian mobile numbers to the 628… form used by wa.me. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(NON_DIGITS, "");
  let normalized: string;
  if (digits.startsWith("62")) normalized = digits;
  else if (digits.startsWith("0")) normalized = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) normalized = `62${digits}`;
  else return null;
  if (!normalized.startsWith("628")) return null;
  return normalized.length >= 10 && normalized.length <= 15 ? normalized : null;
}
