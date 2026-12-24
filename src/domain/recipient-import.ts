import { type CountryCode, normalizePhone } from "./phone";

export type ParsedRecipient = { name: string; phone: string | null };
export type RejectedLine = { line: number; text: string; reason: "name_length" | "phone_invalid" };

const MAX_NAME = 80;
const LINE_BREAK = /\r?\n/;
/** Includes the full-width and Arabic commas that Chinese, Japanese and Arabic keyboards type. */
const SEPARATOR = /[,;\t，،؛；]/;

/** Parses "nama,nomor HP" lines pasted from a spreadsheet (AC-03.4). */
export function parseRecipientLines(text: string, country?: CountryCode): { accepted: ParsedRecipient[]; rejected: RejectedLine[] } {
  const accepted: ParsedRecipient[] = [];
  const rejected: RejectedLine[] = [];
  text.split(LINE_BREAK).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const [namePart = "", phonePart = ""] = line.split(SEPARATOR).map((part) => part.trim());
    if (namePart.length < 1 || namePart.length > MAX_NAME) {
      rejected.push({ line: index + 1, text: line, reason: "name_length" });
      return;
    }
    const phone = phonePart ? normalizePhone(phonePart, country) : null;
    if (phonePart && !phone) {
      rejected.push({ line: index + 1, text: line, reason: "phone_invalid" });
      return;
    }
    accepted.push({ name: namePart, phone });
  });
  return { accepted, rejected };
}
