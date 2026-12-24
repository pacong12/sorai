import { Hono } from "hono";
import { z } from "zod";
import { checkbox } from "../../lib/form-fields";
import { parseForm, redirectWithMessage } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { purgeGuestData } from "./guest-data.repository";

const confirmSchema = z.object({ confirm: checkbox });

export const guestDataRoutes = new Hono<PageEnv>();

/** BR-05: the owner may delete guest data before the 90-day deadline; it needs an explicit confirmation. */
guestDataRoutes.post("/guest-data/delete", async (c) => {
  const page = c.get("page");
  const back = `/dashboard/p/${page.id}/recipients`;
  const form = await parseForm(c, confirmSchema);
  if (!form?.confirm) return redirectWithMessage(c, back, "guest_data_confirm");
  await purgeGuestData(c.get("db"), [page.id], c.get("now")());
  return redirectWithMessage(c, back, "ok_guest_data_deleted");
});
