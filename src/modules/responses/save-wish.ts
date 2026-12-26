import type { Context } from "hono";
import type { AppEnv } from "../../env";
import { visitorHash } from "../../lib/visitor-hash";
import { err, ok, type Result } from "../../lib/result";
import type { PageRow } from "../pages/pages.repository";
import { storeVoice, voiceObjectKey } from "../voices/voices.repository";
import { addWish, countWishesSince } from "./responses.repository";
import type { WishForm } from "./wish-form";

const WINDOW_MS = 10 * 60 * 1000;
export const WISH_LIMIT = 5;
/** Colleagues sign from one office, so from one address. */
export const NOTE_LIMIT = 30;

type NewWish = { page: PageRow; recipientId: number | null; kind: "wish" | "note"; form: WishForm; limit: number };

export async function saveWish(c: Context<AppEnv>, { page, recipientId, kind, form, limit }: NewWish): Promise<Result<void, "rate_limited" | "voice_too_large" | "voice_type">> {
  const db = c.get("db");
  const now = c.get("now")();
  const ipHash = await visitorHash(c);
  const since = new Date(Date.parse(now) - WINDOW_MS).toISOString();
  if ((await countWishesSince(db, ipHash, since)) >= limit) return err("rate_limited");
  const voice = form.voice ? await storeVoice(c.env.MEDIA, form.voice) : null;
  if (voice && !voice.ok) return voice;
  try {
    await addWish(db, { pageId: page.id, recipientId, kind, name: form.name, message: form.message, sticker: form.sticker, ipHash, now }, voice?.value ?? null);
  } catch (error) {
    if (voice) await c.env.MEDIA.delete(voiceObjectKey(voice.value.storageKey));
    throw error;
  }
  return ok(undefined);
}
