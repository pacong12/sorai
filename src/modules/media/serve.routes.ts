import { type Context, Hono } from "hono";
import { authFor } from "../../auth/auth";
import { isPubliclyVisible } from "../../domain/page-rules";
import { byteRange } from "../../lib/byte-range";
import type { AppEnv } from "../../env";
import { findMemberPage } from "../pages/pages.repository";
import { waitsUntil } from "../../domain/schedule";
import { albumObjectKey, findGuestPhotoForServing } from "../album/album.repository";
import { findVoiceForServing, voiceObjectKey } from "../voices/voices.repository";
import { assetObjectKey, findAssetForServing } from "../design/design.repository";
import { videoPaid } from "../payments/billing.repository";
import { findVideoPage } from "../videos/videos.repository";
import { mediaObjectKey, musicObjectKey } from "./media.routes";
import { findActiveTrackByKey, findMediaForServing } from "./media.repository";

const STORAGE_KEY = "{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}}";
const PUBLIC_CACHE = "public, max-age=31536000, immutable";
const PRIVATE_CACHE = "private, no-store";
/** What the owner can still take back stays out of shared caches. */
const VISITOR_CACHE = "private, max-age=3600";

// Stored files are never rendered as documents, whatever their bytes contain.
const FILE_HEADERS = { "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" };


async function isMember(c: Context<AppEnv>, pageId: number): Promise<boolean> {
  const session = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  return session !== null && (await findMemberPage(c.get("db"), session.user.id, pageId)) !== undefined;
}

async function serveObject(c: Context<AppEnv>, key: string, contentType: string, cacheControl: string) {
  const object = await c.env.MEDIA.get(key);
  if (!object) return c.notFound();
  // Buffered rather than streamed: files are small (photos ≤ 5 MB) and the R2 stream does not cross the test proxy.
  const bytes = await object.arrayBuffer();
  const headers = { ...FILE_HEADERS, "Content-Type": contentType, "Cache-Control": cacheControl, "Accept-Ranges": "bytes" };
  // Safari plays sound only from a server that hands out pieces of the file.
  const range = byteRange(c.req.header("range"), bytes.byteLength);
  if (range === "unsatisfiable") return c.body(null, 416, { ...headers, "Content-Range": `bytes */${bytes.byteLength}` });
  if (range) return c.body(bytes.slice(range.from, range.to + 1), 206, { ...headers, "Content-Range": `bytes ${range.from}-${range.to}/${bytes.byteLength}` });
  return c.body(bytes, 200, headers);
}

export const serveRoutes = new Hono<AppEnv>();

/** Photos of a public page are public and cacheable; draft and suspended pages show them to members only. */
serveRoutes.get(`/media/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  const row = await findMediaForServing(c.get("db"), key);
  if (!row) return c.notFound();
  if (isPubliclyVisible(row.status)) return serveObject(c, mediaObjectKey(key), row.mime, PUBLIC_CACHE);
  if (!(await isMember(c, row.pageId))) return c.notFound();
  return serveObject(c, mediaObjectKey(key), row.mime, PRIVATE_CACHE);
});

/** T-103: public once a card that shows it is out; before that for its owner and the members of that card. */
serveRoutes.get(`/asset/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  const db = c.get("db");
  const asset = await findAssetForServing(db, key);
  if (!asset) return c.notFound();
  if (asset.shownOn.some(({ status }) => isPubliclyVisible(status))) return serveObject(c, assetObjectKey(key), asset.mime, PUBLIC_CACHE);
  const session = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.notFound();
  const isShown = asset.userId === session.user.id || (await Promise.all(asset.shownOn.map(({ id }) => findMemberPage(db, session.user.id, id)))).some(Boolean);
  return isShown ? serveObject(c, assetObjectKey(key), asset.mime, PRIVATE_CACHE) : c.notFound();
});

serveRoutes.get(`/music/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  if (!(await findActiveTrackByKey(c.get("db"), key))) return c.notFound();
  return serveObject(c, musicObjectKey(key), "audio/mpeg", PUBLIC_CACHE);
});

/** T-093. Before a scheduled card opens, and once a wish is hidden, only members hear the recording. A reply to a card is for its sender alone. */
serveRoutes.get(`/voice/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  const row = await findVoiceForServing(c.get("db"), key);
  if (!row) return c.notFound();
  const isOpen = isPubliclyVisible(row.page.status) && !waitsUntil(row.page, c.get("now")());
  const isForVisitors = row.wishId === null || (!row.isHidden && (row.kind === "note" || row.page.kind === "invitation"));
  if (isOpen && isForVisitors) return serveObject(c, voiceObjectKey(key), row.mime, VISITOR_CACHE);
  if (!(await isMember(c, row.pageId))) return c.notFound();
  return serveObject(c, voiceObjectKey(key), row.mime, PRIVATE_CACHE);
});

/** T-113: leads to an address in the video storage that works for a few hours, so the file never passes through here. */
serveRoutes.get(`/video/:key${STORAGE_KEY}`, async (c) => {
  const store = c.get("videos");
  const key = c.req.param("key");
  const db = c.get("db");
  const page = await findVideoPage(db, key);
  if (!store || !page) return c.notFound();
  const isOpen = isPubliclyVisible(page.status) && !waitsUntil(page, c.get("now")()) && (await videoPaid(db, page));
  if (!isOpen && !(await isMember(c, page.id))) return c.notFound();
  c.header("Cache-Control", PRIVATE_CACHE);
  return c.redirect(await store.watchUrl(key, new Date()), 302);
});

/** T-095: a guest's photo is for everyone only after the owner let it in. */
serveRoutes.get(`/album/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  const row = await findGuestPhotoForServing(c.get("db"), key);
  if (!row) return c.notFound();
  if (row.isShown && isPubliclyVisible(row.status)) return serveObject(c, albumObjectKey(key), row.mime, VISITOR_CACHE);
  if (!(await isMember(c, row.pageId))) return c.notFound();
  return serveObject(c, albumObjectKey(key), row.mime, PRIVATE_CACHE);
});
