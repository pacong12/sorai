import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { zipStream } from "../../lib/zip";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { shareUrl } from "../../domain/guest-link";
import { liveHostname } from "../domains/domains.repository";
import type { PageEnv } from "../pages/page-access";
import { extraPaid } from "../payments/billing.repository";
import { albumObjectKey, deleteGuestPhoto, listForDownload, listGuestPhotos, setGuestPhotoShown, showGuestPhotosUpTo } from "./album.repository";

export const albumPath = (slug: string) => `/photos/${slug}`;

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const shownSchema = z.strictObject({ isShown: z.boolean() });
const upToSchema = z.strictObject({ upTo: z.number().int().positive() });

export const albumRoutes = new Hono<PageEnv>();

const invitationsOnly = createMiddleware<PageEnv>(async (c, next) => {
  if (c.get("page").kind !== "invitation") return c.notFound();
  await next();
});

/** T-095: what guests sent, the newest first. */
albumRoutes.get("/album", invitationsOnly, async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [isPaid, photos, hostname] = await Promise.all([extraPaid(db, page, "album"), listGuestPhotos(db, page.id), liveHostname(db, page.id)]);
  return c.json({
    hasAlbum: page.extras.includes("album"),
    isPaid,
    url: shareUrl(albumPath(page.slug), page.slug, c.env.BASE_URL, hostname),
    photos: photos.map(({ id, name, storageKey, isShown }) => ({ id, name, storageKey, isShown })),
  });
});

albumRoutes.put("/album/shown", invitationsOnly, async (c) => {
  const body = await parseJson(c, upToSchema);
  if (!body) return apiError(c, "invalid_input");
  await showGuestPhotosUpTo(c.get("db"), c.get("page").id, body.upTo);
  return apiOk(c);
});

albumRoutes.put("/album/:photoId{[0-9]+}", invitationsOnly, async (c) => {
  const body = await parseJson(c, shownSchema);
  if (!body) return apiError(c, "invalid_input");
  const photoId = parseId(c.req.param("photoId"));
  if (photoId === null || !(await setGuestPhotoShown(c.get("db"), c.get("page").id, photoId, body.isShown))) return c.notFound();
  return apiOk(c);
});

albumRoutes.delete("/album/:photoId{[0-9]+}", invitationsOnly, async (c) => {
  const photoId = parseId(c.req.param("photoId"));
  const storageKey = photoId === null ? null : await deleteGuestPhoto(c.get("db"), c.get("page").id, photoId);
  if (!storageKey) return c.notFound();
  await c.env.MEDIA.delete(albumObjectKey(storageKey));
  return apiOk(c);
});

/** All of them in one file, so the couple can keep them after the page is gone. */
albumRoutes.get("/album/download", invitationsOnly, async (c) => {
  const page = c.get("page");
  const photos = await listForDownload(c.get("db"), page.id);
  const digits = String(photos.length).length;
  const files = photos.map(({ storageKey, mime }, index) => ({
    name: `${page.slug}-${String(index + 1).padStart(digits, "0")}.${EXTENSIONS[mime]}`,
    read: async () => {
      const object = await c.env.MEDIA.get(albumObjectKey(storageKey));
      return object ? new Uint8Array(await object.arrayBuffer()) : null;
    },
  }));
  return c.body(zipStream(files), 200, { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${page.slug}.zip"`, "Cache-Control": "private, no-store" });
});
