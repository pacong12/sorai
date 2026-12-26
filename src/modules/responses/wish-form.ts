import type { Context } from "hono";
import { z } from "zod";
import { STICKER_NAMES } from "../../domain/stickers";
import { optionalText, requiredText } from "../../lib/form-fields";
import { MAX_VOICE_BODY } from "../voices/voices.repository";

/** A file field left empty arrives as a file without a name or bytes. */
const recording = z
  .instanceof(File)
  .nullable()
  .catch(null)
  .default(null)
  .transform((file) => (file && file.size > 0 ? file : null));

/** Words, a recording (T-093), or both. */
export const wishFields = z
  .object({ to: optionalText(8), name: requiredText(80), message: z.string().trim().max(500).default(""), sticker: z.enum(STICKER_NAMES).nullable().catch(null).default(null), voice: recording })
  .refine(({ message, voice }) => message !== "" || voice !== null);
export type WishForm = z.infer<typeof wishFields>;

export const voiceTooLarge = (c: Context) => Number(c.req.header("content-length") ?? 0) > MAX_VOICE_BODY;
