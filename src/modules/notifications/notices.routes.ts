import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { listNotices, markNoticesSeen } from "./inbox.repository";

const seenSchema = z.strictObject({ until: z.iso.datetime() });

/** The bell in the dashboard. */
export const noticesRoutes = new Hono<AppEnv>();

noticesRoutes.get("/", async (c) => c.json(await listNotices(c.get("db"), c.get("user").id)));

noticesRoutes.put("/seen", async (c) => {
  const body = await parseJson(c, seenSchema);
  // A date in the future would hide what has yet to happen.
  if (!body || body.until > c.get("now")()) return apiError(c, "invalid_input");
  await markNoticesSeen(c.get("db"), c.get("user").id, body.until);
  return apiOk(c);
});
