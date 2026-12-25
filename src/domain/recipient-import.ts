import { type CountryCode, normalizePhone } from "./phone";

export type ParsedRecipient = { name: string; phone: string | null };
export type RejectedLine = { line: number; text: string; reason: "name_length" | "phone_invalid" };

const MAX_NAME = 80;
const LINE_BREAK = /\r?\n/;
/** Includes the full-width and Arabic commas that Chinese, Japanese and Arabic keyboards type. */
const SEPARATOR = /[,;\t，،؛；]/;

/**
 * Parses "name, number" lines (AC-03.4). Cells copied or read from a spreadsheet come with a tab between them,
 * and then a comma belongs to the name: "Ahmad, S.Kom".
 */
export function parseRecipientLines(text: string, country?: CountryCode): { accepted: ParsedRecipient[]; rejected: RejectedLine[] } {
  const accepted: ParsedRecipient[] = [];
  const rejected: RejectedLine[] = [];
  text.split(LINE_BREAK).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const [namePart = "", phonePart = ""] = (raw.includes("\t") ? raw.split("\t") : line.split(SEPARATOR)).map((part) => part.trim());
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

export type ListedRecipient = ParsedRecipient & { id: number };
export type ImportPlan = { fresh: ParsedRecipient[]; /** Numbers for guests who were listed without one. */ numbers: { id: number; phone: string }[]; skipped: number };

const nameKey = (name: string) => name.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * What an uploaded list changes, so the same file can be uploaded again after adding names or numbers to it.
 * Name and number together make a guest: a family can share a number. A guest listed without a number gets the
 * one from the file, unless several could be meant. A name without a number stands for one listed guest of that name.
 */
export function planImport(lines: readonly ParsedRecipient[], existing: readonly ListedRecipient[]): ImportPlan {
  // One object per line, so that two equal lines stay apart below.
  const list = lines.map((guest) => ({ ...guest }));
  const unmatched = new Map<string, ListedRecipient[]>();
  for (const guest of existing) unmatched.set(nameKey(guest.name), [...(unmatched.get(nameKey(guest.name)) ?? []), guest]);
  const take = (key: string, guest: ListedRecipient) => unmatched.set(key, (unmatched.get(key) ?? []).filter((other) => other !== guest));

  const seen = new Set<string>();
  const numbered = new Map<string, ParsedRecipient[]>();
  let skipped = 0;
  for (const guest of list) {
    if (!guest.phone) continue;
    const key = nameKey(guest.name);
    const same = (unmatched.get(key) ?? []).find(({ phone }) => phone === guest.phone);
    if (same) take(key, same);
    if (same || seen.has(`${key}\t${guest.phone}`)) skipped += 1;
    else numbered.set(key, [...(numbered.get(key) ?? []), guest]);
    seen.add(`${key}\t${guest.phone}`);
  }

  const numbers: ImportPlan["numbers"] = [];
  const placed = new Set<ParsedRecipient>();
  for (const [key, guests] of numbered) {
    const [guest, ...otherGuests] = guests;
    const [listed, ...otherListed] = (unmatched.get(key) ?? []).filter(({ phone }) => !phone);
    if (guest?.phone && listed && otherGuests.length === 0 && otherListed.length === 0) {
      numbers.push({ id: listed.id, phone: guest.phone });
      placed.add(guest);
      take(key, listed);
    }
  }

  const isNew = new Set([...numbered.values()].flat().filter((guest) => !placed.has(guest)));
  for (const guest of list) {
    if (guest.phone) continue;
    const key = nameKey(guest.name);
    const [listed] = unmatched.get(key) ?? [];
    if (listed) {
      take(key, listed);
      skipped += 1;
    } else isNew.add(guest);
  }
  return { fresh: list.filter((guest) => isNew.has(guest)), numbers, skipped };
}
