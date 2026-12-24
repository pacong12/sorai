import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { findPlan } from "../payments/payments.repository";
import { countRecipients } from "../recipients/recipients.repository";
import { listCheckedIn, setCheckinPin, summarize } from "./checkin.repository";
import { deskPath, pinHashFor } from "./desk.routes";

const pinSchema = z.strictObject({ pin: z.string().regex(/^\d{6}$/) });

export const checkinRoutes = new Hono<PageEnv>();

const requireCheckinPlan = createMiddleware<PageEnv>(async (c, next) => {
  const page = c.get("page");
  const plan = await findPlan(c.get("db"), page.planId);
  if (page.kind !== "invitation" || !plan?.hasCheckin) return c.notFound();
  await next();
});
checkinRoutes.use("/checkin/pin", requireCheckinPlan);

checkinRoutes.get("/checkin", async (c) => {
  const page = c.get("page");
  if (page.kind !== "invitation") return c.notFound();
  const db = c.get("db");
  const [plan, total, arrived] = await Promise.all([findPlan(db, page.planId), countRecipients(db, page.id), listCheckedIn(db, page.id)]);
  return c.json({
    hasCheckin: plan?.hasCheckin ?? false,
    hasPin: page.checkinPinHash !== null,
    deskUrl: new URL(deskPath(page.slug), c.env.BASE_URL).toString(),
    summary: summarize(total, arrived),
    arrived: arrived.map(({ id, name, groupLabel, checkedInPax }) => ({ id, name, groupLabel, checkedInPax })),
  });
});

/** F-26: a 6-digit PIN the owner gives to the receptionists; saving a new one signs out every desk. */
checkinRoutes.put("/checkin/pin", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, pinSchema);
  if (!body) return apiError(c, "checkin_pin_format");
  await setCheckinPin(c.get("db"), page.id, await pinHashFor(body.pin, page.id, c.env.IP_HASH_SALT), c.get("now")());
  return apiOk(c);
});

checkinRoutes.delete("/checkin/pin", async (c) => {
  await setCheckinPin(c.get("db"), c.get("page").id, null, c.get("now")());
  return apiOk(c);
});
