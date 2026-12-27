import { type Context, Hono } from "hono";
import { z } from "zod";
import { cardSchema } from "../../domain/design/model";
import { MAX_IMAGE_BYTES, sniffImage } from "../../domain/image-sniff";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseForm, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import type { StockFile } from "../stock/pexels";
import { addAsset, assetObjectKey, countAssets, listAssets, loadDesign, pictureObjectKey, removeAsset, saveDesign, setPicture } from "./design.repository";

/** Ten sheets full of text and drawings stay well below this, and it below what one row can hold. */
const MAX_DESIGN_BODY = 1024 * 1024;
const MAX_UPLOAD_BODY = MAX_IMAGE_BYTES + 64 * 1024;
/** Not a plan limit: it keeps one account from filling the storage. */
export const MAX_ASSETS = 200;
const MAX_PIXELS = 20_000;

const saveSchema = z.strictObject({ lockVersion: z.number().int().min(0), design: cardSchema });
const side = z.coerce.number().int().min(1).max(MAX_PIXELS);
const uploadSchema = z.object({ file: z.instanceof(File), width: side, height: side });

/** T-103, T-112: the drawing of one page. */
export const designRoutes = new Hono<PageEnv>();

designRoutes.get("/design", async (c) => {
  const db = c.get("db");
  const { id } = c.get("page");
  const [saved, assets] = await Promise.all([loadDesign(db, id), listAssets(db, c.get("user").id, id)]);
  return c.json({ hasStock: c.get("stock") !== null, design: saved?.design ?? null, lockVersion: saved?.lockVersion ?? 0, assets });
});

designRoutes.put("/design", async (c) => {
  if (Number(c.req.header("content-length") ?? 0) > MAX_DESIGN_BODY) return apiError(c, "invalid_input");
  const body = await parseJson(c, saveSchema);
  if (!body) return apiError(c, "invalid_input");
  const saved = await saveDesign(c.get("db"), { pageId: c.get("page").id, userId: c.get("user").id, ...body, now: c.get("now")() });
  return saved.ok ? c.json({ lockVersion: saved.value }) : apiError(c, saved.error);
});

/** What the editor drew of the card, for link previews. */
designRoutes.put("/design/picture", async (c) => {
  if (Number(c.req.header("content-length") ?? 0) > MAX_UPLOAD_BODY) return apiError(c, "photo_too_large");
  const form = await parseForm(c, z.object({ file: z.instanceof(File) }));
  const bytes = form && new Uint8Array(await form.file.arrayBuffer());
  if (!bytes || bytes.byteLength > MAX_IMAGE_BYTES || sniffImage(bytes) !== "image/jpeg") return apiError(c, "photo_type");
  const db = c.get("db");
  const { id } = c.get("page");
  if (!(await loadDesign(db, id))) return apiError(c, "invalid_input");
  const key = crypto.randomUUID();
  await c.env.MEDIA.put(pictureObjectKey(key), bytes, { httpMetadata: { contentType: "image/jpeg" } });
  const old = await setPicture(db, id, key);
  if (old) await c.env.MEDIA.delete(pictureObjectKey(old));
  return apiOk(c);
});

/** Keeps a picture for this account, however it came in. */
export async function storeAsset(c: Context<AppEnv>, { bytes, width, height }: StockFile) {
  if (bytes.byteLength > MAX_IMAGE_BYTES) return apiError(c, "photo_too_large");
  // An SVG can carry scripts, so it is not among the types this knows.
  const mime = sniffImage(bytes);
  if (!mime) return apiError(c, "photo_type");
  const db = c.get("db");
  const userId = c.get("user").id;
  if ((await countAssets(db, userId)) >= MAX_ASSETS) return apiError(c, "asset_limit");
  const storageKey = crypto.randomUUID();
  await c.env.MEDIA.put(assetObjectKey(storageKey), bytes, { httpMetadata: { contentType: mime } });
  try {
    await addAsset(db, { userId, storageKey, mime, bytes: bytes.byteLength, width, height, createdAt: c.get("now")() });
  } catch (error) {
    await c.env.MEDIA.delete(assetObjectKey(storageKey));
    throw error;
  }
  return c.json({ storageKey, width, height, isMine: true }, 201);
}

/** T-103: "my pictures", the same on every card of an account. */
export const assetRoutes = new Hono<AppEnv>();

assetRoutes.post("/", async (c) => {
  if (Number(c.req.header("content-length") ?? 0) > MAX_UPLOAD_BODY) return apiError(c, "photo_too_large");
  const form = await parseForm(c, uploadSchema);
  if (!form) return apiError(c, "invalid_input");
  const bytes = new Uint8Array(await form.file.arrayBuffer());
  return storeAsset(c, { bytes, width: form.width, height: form.height });
});

assetRoutes.delete("/:key{[0-9a-f-]{36}}", async (c) => {
  const key = c.req.param("key");
  const result = await removeAsset(c.get("db"), c.get("user").id, key);
  if (result === "not_found") return c.notFound();
  if (result === "asset_in_use") return apiError(c, result);
  await c.env.MEDIA.delete(assetObjectKey(key));
  return apiOk(c);
});
