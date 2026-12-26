import { type Context, Hono } from "hono";
import { parseForm, redirectWithMessage } from "../../lib/http";
import type { AppEnv } from "../../env";
import { SignCardView } from "../../views/public/sign-card";
import type { PageRow } from "../pages/pages.repository";
import { findTemplateTheme } from "../pages/template.repository";
import { voiceTooLarge, wishFields } from "../responses/wish-form";
import { countNotes } from "../responses/responses.repository";
import { NOTE_LIMIT, saveWish } from "../responses/save-wish";
import { findPageBySignToken } from "./cards.repository";

/** T-094: enough for a large team, and a stop for anyone who has the link and bad intentions. */
const MAX_NOTES = 200;
const TOKEN = "{[0-9a-f]{20}}";

export const signRoutes = new Hono<AppEnv>();

/** A draft too: the card is usually signed before it is sent. */
async function openCard(c: Context<AppEnv>): Promise<PageRow | undefined> {
  const page = await findPageBySignToken(c.get("db"), c.req.param("token") ?? "");
  return page && page.kind === "card" && (page.status === "draft" || page.status === "published") ? page : undefined;
}

signRoutes.get(`/sign/:token${TOKEN}`, async (c) => {
  const page = await openCard(c);
  if (!page) return c.notFound();
  const theme = await findTemplateTheme(c.get("db"), page.templateId);
  return c.html(<SignCardView page={page} theme={theme} action={`/sign/${page.signToken}`} flash={c.req.query("msg")} />);
});

signRoutes.post(`/sign/:token${TOKEN}`, async (c) => {
  const page = await openCard(c);
  if (!page) return c.notFound();
  const back = `/sign/${page.signToken}`;
  if (voiceTooLarge(c)) return redirectWithMessage(c, back, "voice_too_large");
  const form = await parseForm(c, wishFields);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  if ((await countNotes(c.get("db"), page.id)) >= MAX_NOTES) return redirectWithMessage(c, back, "card_full");
  const saved = await saveWish(c, { page, recipientId: null, kind: "note", form, limit: NOTE_LIMIT });
  return redirectWithMessage(c, back, saved.ok ? "ok_note" : saved.error);
});
