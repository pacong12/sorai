/** T-113: one uploaded video a page. The size is also what a visitor on a phone has to fetch. */
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 120;
/** A measured length is rarely a round number: a clip of two minutes may say 120.4. */
export const VIDEO_SECONDS_SLACK = 1;
/** An uploaded video on a draft nobody touched for this long goes, unless something on that page was paid for. */
export const DRAFT_VIDEO_DAYS = 30;
/** The one type every browser plays; a .mov from a phone is the same container. */
export const VIDEO_MIME = "video/mp4";

const ascii = (bytes: Uint8Array, at: number, length: number): string => String.fromCharCode(...bytes.subarray(at, at + length));

export const isMp4 = (bytes: Uint8Array): boolean => ascii(bytes, 4, 4) === "ftyp";

const HEVC = ["hvc1", "hev1", "dvh1", "dvhe"].map((name) => [...name].map((letter) => letter.charCodeAt(0)));

/** Phones may film in HEVC, which many browsers cannot play. Its name stands in the index, at the start or the end of the file. */
export const isHevc = (part: Uint8Array): boolean =>
  HEVC.some((name) => {
    for (let at = part.indexOf(name[0] ?? 0); at !== -1; at = part.indexOf(name[0] ?? 0, at + 1)) if (name.every((code, index) => part[at + index] === code)) return true;
    return false;
  });
