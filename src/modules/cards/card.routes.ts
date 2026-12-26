import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { isLocalDateTime } from "../../domain/datetime";
import { isGoodSchedule } from "../../domain/schedule";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { setOpening, setSignToken } from "./cards.repository";

const openingSchema = z.strictObject({ opensAt: z.string().refine(isLocalDateTime).nullable(), timezone: z.string().max(60) });
const signingSchema = z.strictObject({ on: z.boolean() });

const newToken = () => crypto.randomUUID().replaceAll("-", "").slice(0, 20);

export const cardRoutes = new Hono<PageEnv>();

const cardsOnly = createMiddleware<PageEnv>(async (c, next) => {
  if (c.get("page").kind !== "card") return c.notFound();
  await next();
});

/** T-092: when the card opens; null = as soon as it is published. */
cardRoutes.put("/opening", cardsOnly, async (c) => {
  const body = await parseJson(c, openingSchema);
  if (!body) return apiError(c, "invalid_input");
  const now = c.get("now")();
  const opening = body.opensAt === null ? { opensAt: null, opensZone: null } : { opensAt: body.opensAt, opensZone: body.timezone };
  if (opening.opensAt !== null && !isGoodSchedule(opening, now)) return apiError(c, "opening_time");
  await setOpening(c.get("db"), c.get("page"), opening, now);
  return apiOk(c);
});

/** T-094: a link where others add their words. Closing it makes the old link useless; what they wrote stays. */
cardRoutes.put("/signing", cardsOnly, async (c) => {
  const body = await parseJson(c, signingSchema);
  if (!body) return apiError(c, "invalid_input");
  const page = c.get("page");
  if (body.on !== (page.signToken !== null)) await setSignToken(c.get("db"), page.id, body.on ? newToken() : null, c.get("now")());
  return apiOk(c);
});
