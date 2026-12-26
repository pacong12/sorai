export type ByteRange = { from: number; to: number };

/** One range from a Range header; null = send the whole file, also for forms we do not know. */
export function byteRange(header: string | undefined, size: number): ByteRange | "unsatisfiable" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) return null;
  const last = size - 1;
  // "-500" means the last 500 bytes.
  const from = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const to = match[1] && match[2] ? Math.min(Number(match[2]), last) : last;
  return from > last || from > to ? "unsatisfiable" : { from, to };
}
