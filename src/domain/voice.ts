import { isMp3 } from "./audio-sniff";

/** T-093: what the recorders of phones and browsers write: Safari and newer Chrome MP4, other browsers WebM or Ogg. */
export const VOICE_MIMES = ["audio/mp4", "audio/webm", "audio/ogg", "audio/mpeg"] as const;
export type VoiceMime = (typeof VOICE_MIMES)[number];

export const MAX_VOICE_SECONDS = 60;
/** A minute of speech is about 500 KB; some recorders ignore the bit rate they are asked for. */
export const MAX_VOICE_BYTES = 2 * 1024 * 1024;

const text = (bytes: Uint8Array, from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));

/** From the bytes themselves; the name and type a browser sends are never trusted. */
export function sniffVoice(bytes: Uint8Array): VoiceMime | null {
  if (text(bytes, 4, 4) === "ftyp") return "audio/mp4";
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "audio/webm";
  if (text(bytes, 0, 4) === "OggS") return "audio/ogg";
  return isMp3(bytes) ? "audio/mpeg" : null;
}
