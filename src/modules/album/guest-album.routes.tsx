import { type Context, Hono } from "hono";
import { z } from "zod";
import { MAX_IMAGE_BYTES, sniffImage } from "../../domain/image-sniff";
import { acceptsResponses, isPubliclyVisible } from "../../domain/page-rules";
import type { AppEnv } from "../../env";
import { optionalText } from "../../lib/form-fields";
import { apiError, apiOk, parseForm } from "../../lib/http";
import { visitorHash } from "../../lib/visitor-hash";
import { GuestAlbumView } from "../../views/public/guest-album";
import { formatDate } from "../../domain/datetime";
import { firstEvent } from "../../domain/design/event";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { loadPageContent, visibleEvents } from "../pages/page-content.repository";
import { extraPaid } from "../payments/billing.repository";
import { findPageBySlug, type PageRow } from "../pages/pages.repository";
import { findTemplateTheme } from "../pages/template.repository";
import { addGuestPhoto, albumObjectKey, countGuestPhotos, countGuestPhotosSince, listGuestPhotos } from "./album.repository";
import { albumPath } from "./album.routes";

const MAX_UPLOAD_BODY = MAX_IMAGE_BYTES + 64 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
/** Everyone at the party may be on the wifi of the venue, so on one address. */
const LIMIT_PER_ADDRESS = 300;
export const MAX_GUEST_PHOTOS = 500;

const uploadSchema = z.object({ name: optionalText(80), file: z.instanceof(File) });

export const guestAlbumRoutes = new Hono<AppEnv>();

async function openAlbum(c: Context<AppEnv>): Promise<PageRow | undefined> {
  const page = await findPageBySlug(c.get("db"), c.req.param("slug") ?? "");
  if (!page || page.kind !== "invitation" || !isPubliclyVisible(page.status)) return undefined;
  return (await extraPaid(c.get("db"), page, "album")) ? page : undefined;
}

/** T-095: the address in the QR code on the tables. */
guestAlbumRoutes.get("/photos/:slug", async (c) => {
  const page = await openAlbum(c);
  if (!page) return c.notFound();
  const db = c.get("db");
  const [theme, photos, { events }] = await Promise.all([findTemplateTheme(db, page.templateId), listGuestPhotos(db, page.id, { shownOnly: true }), loadPageContent(db, page.id)]);
  const party = firstEvent(visibleEvents(events, []));
  return c.html(<GuestAlbumView page={page} theme={theme} photos={photos.map(({ storageKey }) => `/album/${storageKey}`)} action={albumPath(page.slug)} open={acceptsResponses(page.status)} day={party ? formatDate(party.startsAt.slice(0, 10), isLocale(page.locale) ? page.locale : DEFAULT_LOCALE) : ""} flash={c.req.query("msg")} />);
});

/** One photo per request, sent by src/client/guest-photos.ts: it makes them smaller first, and drops where they were taken. */
guestAlbumRoutes.post("/photos/:slug", async (c) => {
  const page = await openAlbum(c);
  if (!page) return c.notFound();
  if (!acceptsResponses(page.status)) return apiError(c, "closed");
  if (Number(c.req.header("content-length") ?? 0) > MAX_UPLOAD_BODY) return apiError(c, "photo_too_large");
  const form = await parseForm(c, uploadSchema);
  if (!form) return apiError(c, "invalid_input");
  const bytes = new Uint8Array(await form.file.arrayBuffer());
  if (bytes.byteLength > MAX_IMAGE_BYTES) return apiError(c, "photo_too_large");
  const mime = sniffImage(bytes);
  if (!mime) return apiError(c, "photo_type");
  const db = c.get("db");
  const now = c.get("now")();
  const ipHash = await visitorHash(c);
  const since = new Date(Date.parse(now) - WINDOW_MS).toISOString();
  const [total, recent] = await Promise.all([countGuestPhotos(db, page.id), countGuestPhotosSince(db, ipHash, since)]);
  if (total >= MAX_GUEST_PHOTOS) return apiError(c, "album_full");
  if (recent >= LIMIT_PER_ADDRESS) return apiError(c, "rate_limited");
  const storageKey = crypto.randomUUID();
  await c.env.MEDIA.put(albumObjectKey(storageKey), bytes, { httpMetadata: { contentType: mime } });
  try {
    await addGuestPhoto(db, { pageId: page.id, name: form.name ?? "", storageKey, mime, bytes: bytes.byteLength, ipHash, now });
  } catch (error) {
    await c.env.MEDIA.delete(albumObjectKey(storageKey));
    throw error;
  }
  return apiOk(c);
});
