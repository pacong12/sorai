import { type Context, Hono } from "hono";
import { authFor } from "../../auth/auth";
import { isPubliclyVisible } from "../../domain/page-rules";
import type { AppEnv } from "../../env";
import { findMemberPage } from "../pages/pages.repository";
import { mediaObjectKey } from "./media.routes";
import { findActiveTrackByKey, findMediaForServing } from "./media.repository";

const STORAGE_KEY = "{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}}";
const PUBLIC_CACHE = "public, max-age=31536000, immutable";
const PRIVATE_CACHE = "private, no-store";

// Stored files are never rendered as documents, whatever their bytes contain.
const FILE_HEADERS = { "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" };

export const musicObjectKey = (storageKey: string) => `music/${storageKey}`;

async function isMember(c: Context<AppEnv>, pageId: number): Promise<boolean> {
  const session = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  return session !== null && (await findMemberPage(c.get("db"), session.user.id, pageId)) !== undefined;
}

async function serveObject(c: Context<AppEnv>, key: string, contentType: string, cacheControl: string) {
  const object = await c.env.MEDIA.get(key);
  if (!object) return c.notFound();
  // Buffered rather than streamed: files are small (photos ≤ 5 MB) and the R2 stream does not cross the test proxy.
  return c.body(await object.arrayBuffer(), 200, { ...FILE_HEADERS, "Content-Type": contentType, "Cache-Control": cacheControl });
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

serveRoutes.get(`/music/:key${STORAGE_KEY}`, async (c) => {
  const key = c.req.param("key");
  if (!(await findActiveTrackByKey(c.get("db"), key))) return c.notFound();
  return serveObject(c, musicObjectKey(key), "audio/mpeg", PUBLIC_CACHE);
});
