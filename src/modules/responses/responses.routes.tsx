import { Hono } from "hono";
import { summarizeRsvps } from "../../domain/rsvp-summary";
import { parseId, redirectWithMessage } from "../../lib/http";
import { ResponsesView } from "../../views/dashboard/responses";
import type { PageEnv } from "../pages/page-access";
import { countRecipients } from "../recipients/recipients.repository";
import { listRsvps, listWishes, setWishHidden } from "./responses.repository";

export const responsesDashboardRoutes = new Hono<PageEnv>();

responsesDashboardRoutes.get("/responses", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [rsvps, wishes, recipientCount] = await Promise.all([
    listRsvps(db, page.id),
    listWishes(db, page.id, { includeHidden: true }),
    countRecipients(db, page.id),
  ]);
  const summary = summarizeRsvps(rsvps, recipientCount);
  return c.html(
    <ResponsesView page={page} summary={summary} recipientCount={recipientCount} rsvps={rsvps} wishes={wishes} flash={c.req.query("msg")} />,
  );
});

responsesDashboardRoutes.post("/wishes/:wid/:action{hide|show}", async (c) => {
  const page = c.get("page");
  const wishId = parseId(c.req.param("wid"));
  if (wishId === null) return c.notFound();
  await setWishHidden(c.get("db"), page.id, wishId, c.req.param("action") === "hide");
  return redirectWithMessage(c, `/dashboard/p/${page.id}/responses`, "ok_saved");
});
