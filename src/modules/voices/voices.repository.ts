import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, voices, wishes } from "../../db/schema";
import { MAX_VOICE_BYTES, sniffVoice, type VoiceMime } from "../../domain/voice";
import { err, ok, type Result } from "../../lib/result";

export const voiceObjectKey = (storageKey: string) => `voice/${storageKey}`;
/** The recording and the multipart framing around it. */
export const MAX_VOICE_BODY = MAX_VOICE_BYTES + 64 * 1024;

export type StoredVoice = { storageKey: string; mime: VoiceMime; bytes: number };

/** Puts the file away before any row points at it; the caller removes it again when the row cannot be written. */
export async function storeVoice(files: R2Bucket, file: File): Promise<Result<StoredVoice, "voice_too_large" | "voice_type">> {
  if (file.size > MAX_VOICE_BYTES) return err("voice_too_large");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffVoice(bytes);
  if (!mime) return err("voice_type");
  const storageKey = crypto.randomUUID();
  await files.put(voiceObjectKey(storageKey), bytes, { httpMetadata: { contentType: mime } });
  return ok({ storageKey, mime, bytes: bytes.byteLength });
}

const ofSender = (pageId: number) => and(eq(voices.pageId, pageId), isNull(voices.wishId));

export async function senderVoice(db: Db, pageId: number): Promise<string | null> {
  const row = await db.select({ storageKey: voices.storageKey }).from(voices).where(ofSender(pageId)).get();
  return row?.storageKey ?? null;
}

/** Replaces the sender's recording; answers the key of the old one, if any. `null` only removes it. */
export async function setSenderVoice(db: Db, pageId: number, voice: StoredVoice | null, now: string): Promise<string | null> {
  const old = await senderVoice(db, pageId);
  const remove = db.delete(voices).where(ofSender(pageId));
  if (voice) await db.batch([remove, db.insert(voices).values({ ...voice, pageId, wishId: null, createdAt: now })]);
  else await remove;
  return old;
}

/** Whose recording it is and whether visitors may hear it, for the serving route. */
export async function findVoiceForServing(db: Db, storageKey: string) {
  return db
    .select({ mime: voices.mime, pageId: voices.pageId, wishId: voices.wishId, kind: wishes.kind, isHidden: wishes.isHidden, page: { kind: pages.kind, status: pages.status, opensAt: pages.opensAt, opensZone: pages.opensZone } })
    .from(voices)
    .innerJoin(pages, eq(pages.id, voices.pageId))
    .leftJoin(wishes, eq(wishes.id, voices.wishId))
    .where(eq(voices.storageKey, storageKey))
    .get();
}

/** Files of recordings that guests left, not the sender's own. */
export async function guestVoiceKeys(db: Db, pageIds: number[]): Promise<string[]> {
  const rows = await db
    .select({ storageKey: voices.storageKey })
    .from(voices)
    .where(and(inArray(voices.pageId, pageIds), isNotNull(voices.wishId)));
  return rows.map((row) => row.storageKey);
}
