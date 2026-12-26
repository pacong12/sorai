import { Hono } from "hono";
import { z } from "zod";
import { summarizeRsvps } from "../../domain/rsvp-summary";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { countRecipients } from "../recipients/recipients.repository";
import { listNotes, listRsvps, listWishes, setWishHidden, type WishRow } from "./responses.repository";

const wishSchema = z.strictObject({ isHidden: z.boolean() });

const wishView = ({ id, name, message, sticker, isHidden, voiceKey }: WishRow) => ({ id, name, message, sticker, isHidden, voiceKey });

export const responsesDashboardRoutes = new Hono<PageEnv>();

responsesDashboardRoutes.get("/responses", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [rsvps, wishes, notes, recipientCount] = await Promise.all([
    listRsvps(db, page.id),
    listWishes(db, page.id, { includeHidden: true }),
    listNotes(db, page.id, { includeHidden: true }),
    countRecipients(db, page.id),
  ]);
  return c.json({
    summary: summarizeRsvps(rsvps, recipientCount),
    recipientCount,
    rsvps: rsvps.map(({ id, name, attendance, pax, foodNote }) => ({ id, name, attendance, pax, foodNote })),
    wishes: wishes.map(wishView),
    notes: notes.map(wishView),
  });
});

responsesDashboardRoutes.put("/wishes/:wid{[0-9]+}", async (c) => {
  const wishId = parseId(c.req.param("wid"));
  if (wishId === null) return c.notFound();
  const body = await parseJson(c, wishSchema);
  if (!body) return apiError(c, "invalid_input");
  await setWishHidden(c.get("db"), c.get("page").id, wishId, body.isHidden);
  return apiOk(c);
});
