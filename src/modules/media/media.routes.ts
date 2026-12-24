import { Hono } from "hono";
import { z } from "zod";
import { mediaKinds } from "../../db/schema";
import { MAX_PHOTOS } from "../../domain/billing";
import { MAX_IMAGE_BYTES, sniffImage } from "../../domain/image-sniff";
import { apiError, apiOk, parseForm, parseId, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import {
  countPhotos,
  deleteMedia,
  findTrack,
  personOnPage,
  replacedSlotKeys,
  saveMedia,
  setPageMusic,
} from "./media.repository";

// Multipart framing adds a little on top of the file itself.
const MAX_UPLOAD_BODY = MAX_IMAGE_BYTES + 64 * 1024;

const uploadSchema = z.object({
  kind: z.enum(mediaKinds),
  personId: z.coerce.number().int().positive().optional(),
  file: z.instanceof(File),
});
/** null = no music. */
const musicSchema = z.strictObject({ trackId: z.number().int().positive().nullable() });

export const mediaObjectKey = (storageKey: string) => `media/${storageKey}`;

export const mediaRoutes = new Hono<PageEnv>();

/** F-22: one photo per request; the type comes from its bytes. Photos are billed, not limited (T-033). */
mediaRoutes.post("/media", async (c) => {
  const page = c.get("page");
  if (Number(c.req.header("content-length") ?? 0) > MAX_UPLOAD_BODY) return apiError(c, "photo_too_large");
  const form = await parseForm(c, uploadSchema);
  if (!form) return apiError(c, "invalid_input");
  const db = c.get("db");
  const personId = form.kind === "person" ? (form.personId ?? null) : null;
  if (form.kind === "person" && (personId === null || !(await personOnPage(db, page.id, personId)))) return c.notFound();
  const bytes = new Uint8Array(await form.file.arrayBuffer());
  if (bytes.byteLength > MAX_IMAGE_BYTES) return apiError(c, "photo_too_large");
  const mime = sniffImage(bytes);
  if (!mime) return apiError(c, "photo_type");
  const replaced = await replacedSlotKeys(db, page.id, form.kind, personId);
  if ((await countPhotos(db, page.id)) - replaced.length >= MAX_PHOTOS) return apiError(c, "photo_limit");

  const storageKey = crypto.randomUUID();
  await c.env.MEDIA.put(mediaObjectKey(storageKey), bytes, { httpMetadata: { contentType: mime } });
  try {
    await saveMedia(db, { pageId: page.id, kind: form.kind, personId, storageKey, mime, bytes: bytes.byteLength, now: c.get("now")() }, replaced);
  } catch (error) {
    await c.env.MEDIA.delete(mediaObjectKey(storageKey));
    throw error;
  }
  if (replaced.length > 0) await c.env.MEDIA.delete(replaced.map(mediaObjectKey));
  return apiOk(c);
});

mediaRoutes.delete("/media/:mediaId", async (c) => {
  const page = c.get("page");
  const mediaId = parseId(c.req.param("mediaId"));
  const storageKey = mediaId === null ? null : await deleteMedia(c.get("db"), page.id, mediaId);
  if (!storageKey) return c.notFound();
  await c.env.MEDIA.delete(mediaObjectKey(storageKey));
  return apiOk(c);
});

/** F-23: background music comes only from the licensed library. */
mediaRoutes.put("/music", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, musicSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  if (body.trackId !== null && !(await findTrack(db, body.trackId))) return c.notFound();
  await setPageMusic(db, page.id, body.trackId, c.get("now")());
  return apiOk(c);
});
