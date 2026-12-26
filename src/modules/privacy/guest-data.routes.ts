import { Hono } from "hono";
import { z } from "zod";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { purgeGuestData } from "./guest-data.repository";

const confirmSchema = z.strictObject({ confirm: z.literal(true) });

export const guestDataRoutes = new Hono<PageEnv>();

/** BR-05: the owner may delete guest data before the 90-day deadline; it needs an explicit confirmation. */
guestDataRoutes.post("/guest-data/delete", async (c) => {
  if (!(await parseJson(c, confirmSchema))) return apiError(c, "guest_data_confirm");
  await purgeGuestData(c.get("db"), [c.get("page").id], c.get("now")(), c.env.MEDIA);
  return apiOk(c);
});
