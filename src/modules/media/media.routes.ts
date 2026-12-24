import { Hono } from "hono";
import { z } from "zod";
import { mediaKinds } from "../../db/schema";
import { MAX_IMAGE_BYTES, sniffImage } from "../../domain/image-sniff";
import { parseForm, parseId, redirectWithMessage } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import {
  deleteMedia,
  findTrack,
  personOnPage,
  planAllowance,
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
const musicSchema = z.object({ trackId: z.union([z.literal(""), z.coerce.number().int().positive()]) });

export const mediaObjectKey = (storageKey: string) => `media/${storageKey}`;
const editorPath = (pageId: number) => `/dashboard/p/${pageId}`;

export const mediaRoutes = new Hono<PageEnv>();

/** F-22: one photo per request; the type comes from its bytes, the count from the page's plan. */
mediaRoutes.post("/media", async (c) => {
  const page = c.get("page");
  const back = editorPath(page.id);
  if (Number(c.req.header("content-length") ?? 0) > MAX_UPLOAD_BODY) return redirectWithMessage(c, back, "photo_too_large");
  const form = await parseForm(c, uploadSchema);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const db = c.get("db");
  const personId = form.kind === "person" ? (form.personId ?? null) : null;
  if (form.kind === "person" && (personId === null || !(await personOnPage(db, page.id, personId)))) return c.notFound();
  const bytes = new Uint8Array(await form.file.arrayBuffer());
  if (bytes.byteLength > MAX_IMAGE_BYTES) return redirectWithMessage(c, back, "photo_too_large");
  const mime = sniffImage(bytes);
  if (!mime) return redirectWithMessage(c, back, "photo_type");
  const replaced = await replacedSlotKeys(db, page.id, form.kind, personId);
  const allowance = await planAllowance(db, page.id, page.planId);
  if (allowance.used - replaced.length + 1 > allowance.max) return redirectWithMessage(c, back, "photo_limit");

  const storageKey = crypto.randomUUID();
  await c.env.MEDIA.put(mediaObjectKey(storageKey), bytes, { httpMetadata: { contentType: mime } });
  try {
    await saveMedia(db, { pageId: page.id, kind: form.kind, personId, storageKey, mime, bytes: bytes.byteLength, now: c.get("now")() }, replaced);
  } catch (error) {
    await c.env.MEDIA.delete(mediaObjectKey(storageKey));
    throw error;
  }
  if (replaced.length > 0) await c.env.MEDIA.delete(replaced.map(mediaObjectKey));
  return redirectWithMessage(c, back, "ok_saved", "#foto");
});

mediaRoutes.post("/media/:mediaId/delete", async (c) => {
  const page = c.get("page");
  const mediaId = parseId(c.req.param("mediaId"));
  const storageKey = mediaId === null ? null : await deleteMedia(c.get("db"), page.id, mediaId);
  if (!storageKey) return c.notFound();
  await c.env.MEDIA.delete(mediaObjectKey(storageKey));
  return redirectWithMessage(c, editorPath(page.id), "ok_saved", "#foto");
});

/** F-23: background music comes only from the licensed library, and only on plans that include it. */
mediaRoutes.post("/music", async (c) => {
  const page = c.get("page");
  const back = editorPath(page.id);
  const form = await parseForm(c, musicSchema);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const db = c.get("db");
  if (form.trackId !== "") {
    const { hasMusic } = await planAllowance(db, page.id, page.planId);
    if (!hasMusic) return redirectWithMessage(c, back, "music_not_in_plan");
    if (!(await findTrack(db, form.trackId))) return c.notFound();
  }
  await setPageMusic(db, page.id, form.trackId === "" ? null : form.trackId, c.get("now")());
  return redirectWithMessage(c, back, "ok_saved", "#musik");
});
