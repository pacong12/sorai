import { Hono } from "hono";
import { z } from "zod";
import { MAX_STOCK_PAGE } from "../../domain/stock";
import type { AppEnv } from "../../env";
import { apiError, parseJson } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { storeAsset } from "../design/design.routes";

const searchSchema = z.object({ query: z.string().trim().min(2).max(60), page: z.coerce.number().int().min(1).max(MAX_STOCK_PAGE).default(1) });
const chosenSchema = z.strictObject({ id: z.number().int().positive() });

/** T-116: free photos for the design editor. A chosen one becomes a picture of the account, like an upload. */
export const stockRoutes = new Hono<AppEnv>();

stockRoutes.get("/", async (c) => {
  const stock = c.get("stock");
  if (!stock) return apiError(c, "stock_unavailable");
  const asked = searchSchema.safeParse(c.req.query());
  if (!asked.success) return apiError(c, "invalid_input");
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "stock_user", keyHash: await saltedHash(c.get("user").id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return apiError(c, "stock_limit");
  await recordAttempts(db, keys, now);
  const found = await stock.search(asked.data.query, asked.data.page);
  return found ? c.json({ ...found, hasMore: found.hasMore && asked.data.page < MAX_STOCK_PAGE }) : apiError(c, "stock_unavailable");
});

stockRoutes.post("/", async (c) => {
  const stock = c.get("stock");
  if (!stock) return apiError(c, "stock_unavailable");
  const body = await parseJson(c, chosenSchema);
  if (!body) return apiError(c, "invalid_input");
  const file = await stock.download(body.id);
  return file ? storeAsset(c, file) : apiError(c, "stock_unavailable");
});
