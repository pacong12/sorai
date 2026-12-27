import { Hono } from "hono";
import { z } from "zod";
import { isMp4, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_SECONDS_SLACK } from "../../domain/video";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { countRecentUploads, findUpload, finishVideo, removeVideo, startVideo } from "./videos.repository";

/** Per user and day: enough for a few retakes, too little to fill the storage. */
export const UPLOADS_PER_DAY = 10;

const side = z.number().int().min(1).max(10_000);
/** Length and shape as measured by the owner's browser; the size is held to by the storage. */
const startSchema = z.strictObject({ bytes: z.number().int().min(1), seconds: z.number().positive(), width: side, height: side });
const finishSchema = z.strictObject({ key: z.uuid() });

export const videoRoutes = new Hono<PageEnv>();

/** T-113: says where the browser may put this one file. Nothing changes on the page yet. */
videoRoutes.post("/video/upload", async (c) => {
  const store = c.get("videos");
  if (!store) return apiError(c, "video_unavailable");
  const body = await parseJson(c, startSchema);
  if (!body) return apiError(c, "invalid_input");
  if (body.bytes > MAX_VIDEO_BYTES) return apiError(c, "video_too_large");
  if (body.seconds > MAX_VIDEO_SECONDS + VIDEO_SECONDS_SLACK) return apiError(c, "video_too_long");
  const db = c.get("db");
  const now = c.get("now")();
  if ((await countRecentUploads(db, c.get("user").id, now)) >= UPLOADS_PER_DAY) return apiError(c, "video_tries");
  const storageKey = crypto.randomUUID();
  await startVideo(db, { storageKey, pageId: c.get("page").id, bytes: body.bytes, width: body.width, height: body.height, createdAt: now });
  // The storage compares with its own clock, so not the one of the app.
  return c.json({ key: storageKey, url: await store.uploadUrl(storageKey, body.bytes, new Date()) });
});

/** The file has arrived: it is looked at before it goes on the page. */
videoRoutes.put("/video/file", async (c) => {
  const store = c.get("videos");
  if (!store) return apiError(c, "video_unavailable");
  const body = await parseJson(c, finishSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const page = c.get("page");
  const upload = await findUpload(db, page.id, body.key);
  if (!upload) return c.notFound();
  const arrived = await store.inspect(body.key);
  if (arrived?.size !== upload.bytes) return apiError(c, "video_failed");
  if (!isMp4(arrived.head)) return apiError(c, "video_type");
  await finishVideo(db, store, page.id, body.key, c.get("now")());
  return apiOk(c);
});

videoRoutes.delete("/video/file", async (c) => {
  const store = c.get("videos");
  if (!store) return apiError(c, "video_unavailable");
  return (await removeVideo(c.get("db"), store, c.get("page").id, c.get("now")())) ? apiOk(c) : c.notFound();
});
