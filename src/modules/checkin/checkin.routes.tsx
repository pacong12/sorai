import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { parseForm, redirectWithMessage } from "../../lib/http";
import { CheckinView } from "../../views/dashboard/checkin";
import type { PageEnv } from "../pages/page-access";
import { findPlan } from "../payments/payments.repository";
import { countRecipients } from "../recipients/recipients.repository";
import { listCheckedIn, setCheckinPin, summarize } from "./checkin.repository";
import { deskPath, pinHashFor } from "./desk.routes";

const pinSchema = z.object({ pin: z.string().regex(/^\d{6}$/) });

export const checkinRoutes = new Hono<PageEnv>();

// Hono's "/x/*" also matches "/x", so the gate names the PIN paths and leaves the tab itself open.
const requireCheckinPlan = createMiddleware<PageEnv>(async (c, next) => {
  const page = c.get("page");
  const plan = await findPlan(c.get("db"), page.planId);
  if (page.kind !== "invitation" || !plan?.hasCheckin) return c.notFound();
  await next();
});
checkinRoutes.use("/checkin/pin", requireCheckinPlan);
checkinRoutes.use("/checkin/pin/*", requireCheckinPlan);

checkinRoutes.get("/checkin", async (c) => {
  const page = c.get("page");
  if (page.kind !== "invitation") return c.notFound();
  const db = c.get("db");
  const [plan, total, arrived] = await Promise.all([findPlan(db, page.planId), countRecipients(db, page.id), listCheckedIn(db, page.id)]);
  return c.html(
    <CheckinView
      page={page}
      hasCheckin={plan?.hasCheckin ?? false}
      deskUrl={new URL(deskPath(page.slug), c.env.BASE_URL).toString()}
      summary={summarize(total, arrived)}
      arrived={arrived}
      flash={c.req.query("msg")}
    />,
  );
});

/** F-26: a 6-digit PIN the owner gives to the receptionists; saving a new one signs out every desk. */
checkinRoutes.post("/checkin/pin", async (c) => {
  const page = c.get("page");
  const back = `/dashboard/p/${page.id}/checkin`;
  const form = await parseForm(c, pinSchema);
  if (!form) return redirectWithMessage(c, back, "checkin_pin_format");
  await setCheckinPin(c.get("db"), page.id, await pinHashFor(form.pin, page.id, c.env.IP_HASH_SALT), c.get("now")());
  return redirectWithMessage(c, back, "ok_saved");
});

checkinRoutes.post("/checkin/pin/clear", async (c) => {
  const page = c.get("page");
  await setCheckinPin(c.get("db"), page.id, null, c.get("now")());
  return redirectWithMessage(c, `/dashboard/p/${page.id}/checkin`, "ok_saved");
});
