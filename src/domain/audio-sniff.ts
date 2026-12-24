export const MAX_MUSIC_BYTES = 10 * 1024 * 1024;

/** MP3 only: an ID3 tag or an MPEG audio frame sync at the start. */
export function isMp3(bytes: Uint8Array): boolean {
  if (bytes.length < 3) return false;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  return bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
}
