import { type Context, Hono } from "hono";
import { z } from "zod";
import { interactiveUntil, nextStatus, publishBlockers, type PageAction } from "../../domain/page-rules";
import { validateSlug } from "../../domain/slug";
import { templateAllowed } from "../../domain/themes";
import { DEFAULT_LOCALE, LOCALE_CODES } from "../../i18n/locales";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { checkinRoutes } from "../checkin/checkin.routes";
import { listActiveTracks, loadPageMedia, planAllowance } from "../media/media.repository";
import { mediaRoutes } from "../media/media.routes";
import { paymentsRoutes } from "../payments/payments.routes";
import { guestDataRoutes } from "../privacy/guest-data.routes";
import { recipientsRoutes } from "../recipients/recipients.routes";
import { responsesDashboardRoutes } from "../responses/responses.routes";
import { contentRoutes } from "./content.routes";
import { duplicatePage } from "./duplicate-page.repository";
import { loadMemberPage, type PageEnv } from "./page-access";
import { loadPageContent, publishCounts, setStatus, updateDetails, type PageRow } from "./pages.repository";
import { findPlanCode, listTemplateChoices } from "./template.repository";
import { templateRoutes } from "./template.routes";

const duplicateSchema = z.strictObject({ slug: z.string().max(60) });
const detailsSchema = z.strictObject({
  lockVersion: z.number().int().min(0),
  title: z.string().trim().max(120),
  senderName: z.string().trim().max(120),
  message: z.string().trim().max(1000).default(""),
  openingText: z.string().trim().max(1000),
  closingText: z.string().trim().max(1000),
  allowWishes: z.boolean(),
  locale: z.enum(LOCALE_CODES).default(DEFAULT_LOCALE),
});

/** What the editor shows; internal columns such as the check-in PIN hash stay on the server. */
function pageView(page: PageRow, baseUrl: string) {
  const { id, slug, kind, occasion, status, title, senderName, message, openingText, closingText, allowWishes, locale, lockVersion, templateId, suspendedReason } = page;
  const publicUrl = new URL(`/u/${slug}`, baseUrl).toString();
  return { id, slug, kind, occasion, status, title, senderName, message, openingText, closingText, allowWishes, locale, lockVersion, templateId, suspendedReason, publicUrl };
}

/** Everything about one page under /api/v1/pages/:id; non-members get 404 on every path. */
export const pageApiRoutes = new Hono<PageEnv>();
pageApiRoutes.use("*", loadMemberPage);

async function blockersFor(c: Context<PageEnv>, page: PageRow) {
  const counts = await publishCounts(c.get("db"), page.id);
  return publishBlockers({ kind: page.kind, peopleCount: counts.people, eventCount: counts.events, senderName: page.senderName, message: page.message });
}

pageApiRoutes.get("/", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [content, blockers, media, allowance, tracks, templates, planCode] = await Promise.all([
    loadPageContent(db, page.id),
    blockersFor(c, page),
    loadPageMedia(db, page),
    planAllowance(db, page.id, page.planId),
    listActiveTracks(db),
    listTemplateChoices(db, page.occasion),
    findPlanCode(db, page.planId),
  ]);
  return c.json({
    page: pageView(page, c.env.BASE_URL),
    content,
    blockers,
    photos: media.photos,
    musicTrackId: media.music?.id ?? null,
    allowance,
    tracks: tracks.map(({ id, title, artist }) => ({ id, title, artist })),
    templates: templates.map((template) => ({ ...template, allowed: templateAllowed(template.tier, planCode) })),
  });
});

pageApiRoutes.put("/details", async (c) => {
  const body = await parseJson(c, detailsSchema);
  if (!body) return apiError(c, "invalid_input");
  const { lockVersion, ...details } = body;
  const result = await updateDetails(c.get("db"), c.get("page").id, lockVersion, details, c.get("now")());
  return result.ok ? apiOk(c) : apiError(c, result.error);
});

async function transition(c: Context<PageEnv>, action: PageAction) {
  const page = c.get("page");
  const db = c.get("db");
  const target = nextStatus(page.status, action);
  if (!target) return apiError(c, "transition_denied");
  const now = c.get("now")();
  if (action !== "publish") {
    await setStatus(db, page.id, target, now);
    return apiOk(c);
  }
  const blockers = await blockersFor(c, page);
  if (blockers[0]) return apiError(c, blockers[0]);
  const content = await loadPageContent(db, page.id);
  await setStatus(db, page.id, target, now, interactiveUntil(page.kind, now, content.events.map((e) => e.startsAt)));
  return apiOk(c);
}

pageApiRoutes.post("/publish", (c) => transition(c, "publish"));
pageApiRoutes.post("/unpublish", (c) => transition(c, "unpublish"));

pageApiRoutes.post("/duplicate", async (c) => {
  const body = await parseJson(c, duplicateSchema);
  if (!body) return apiError(c, "invalid_input");
  const slug = validateSlug(body.slug);
  if (!slug.ok) return apiError(c, `slug_${slug.error}`);
  const copy = await duplicatePage(c.get("db"), c.get("page").id, { slug: slug.value, userId: c.get("user").id, now: c.get("now")() });
  return copy.ok ? c.json({ id: copy.value }, 201) : apiError(c, copy.error);
});

pageApiRoutes.route("/", contentRoutes);
pageApiRoutes.route("/", mediaRoutes);
pageApiRoutes.route("/", recipientsRoutes);
pageApiRoutes.route("/", paymentsRoutes);
pageApiRoutes.route("/", checkinRoutes);
pageApiRoutes.route("/", guestDataRoutes);
pageApiRoutes.route("/", templateRoutes);
pageApiRoutes.route("/", responsesDashboardRoutes);
