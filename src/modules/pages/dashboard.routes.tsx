import { type Context, Hono } from "hono";
import { z } from "zod";
import { requireUser } from "../../auth/middleware";
import { occasionSpec } from "../../domain/occasions";
import { interactiveUntil, nextStatus, publishBlockers, type PageAction } from "../../domain/page-rules";
import { validateSlug } from "../../domain/slug";
import { checkbox } from "../../lib/form-fields";
import { parseForm, redirectWithMessage } from "../../lib/http";
import { EditorView } from "../../views/dashboard/editor";
import { PageListView } from "../../views/dashboard/page-list";
import { PublicPageView } from "../../views/public/page-view";
import { contentRoutes } from "./content.routes";
import { duplicatePage } from "./duplicate-page.repository";
import { loadMemberPage, type PageEnv } from "./page-access";
import {
  createPage,
  findTemplateId,
  listPagesForUser,
  loadPageContent,
  publishCounts,
  setStatus,
  updateDetails,
  type PageRow,
} from "./pages.repository";
import { recipientsRoutes } from "../recipients/recipients.routes";
import { responsesDashboardRoutes } from "../responses/responses.routes";

const newPageSchema = z.object({ occasion: z.string(), slug: z.string().max(60) });
const duplicateSchema = z.object({ slug: z.string().max(60) });
const detailsSchema = z.object({
  lockVersion: z.coerce.number().int().min(0),
  title: z.string().trim().max(120),
  senderName: z.string().trim().max(120),
  message: z.string().trim().max(1000).default(""),
  openingText: z.string().trim().max(1000),
  closingText: z.string().trim().max(1000),
  allowWishes: checkbox,
});

const PREVIEW_VIEWER = { recipientName: "Nama Penerima", recipientCode: null, paxQuota: 2 };

export const dashboardRoutes = new Hono<PageEnv>();
dashboardRoutes.use("*", requireUser);

dashboardRoutes.get("/", async (c) => {
  const pages = await listPagesForUser(c.get("db"), c.get("user").id);
  return c.html(<PageListView pages={pages} emailVerified={c.get("user").emailVerified} flash={c.req.query("msg")} />);
});

dashboardRoutes.post("/new", async (c) => {
  const db = c.get("db");
  const form = await parseForm(c, newPageSchema);
  const spec = form ? occasionSpec(form.occasion) : undefined;
  if (!form || !spec) return redirectWithMessage(c, "/dashboard", "invalid_input");
  const slug = validateSlug(form.slug);
  const pages = () => listPagesForUser(db, c.get("user").id);
  if (!slug.ok) return c.html(<PageListView pages={await pages()} emailVerified={c.get("user").emailVerified} flash={`slug_${slug.error}`} form={form} />, 422);
  const templateId = await findTemplateId(db, form.occasion);
  if (templateId === undefined) return redirectWithMessage(c, "/dashboard", "invalid_input");
  const created = await createPage(db, {
    userId: c.get("user").id,
    slug: slug.value,
    kind: spec.kind,
    occasion: form.occasion,
    templateId,
    title: spec.defaultTitle,
    now: c.get("now")(),
  });
  if (!created.ok) return c.html(<PageListView pages={await pages()} emailVerified={c.get("user").emailVerified} flash={created.error} form={form} />, 409);
  return c.redirect(`/dashboard/p/${created.value}`, 303);
});

dashboardRoutes.use("/p/:id", loadMemberPage);
dashboardRoutes.use("/p/:id/*", loadMemberPage);

async function blockersFor(c: Context<PageEnv>, page: PageRow) {
  const counts = await publishCounts(c.get("db"), page.id);
  return publishBlockers({ kind: page.kind, peopleCount: counts.people, eventCount: counts.events, senderName: page.senderName, message: page.message });
}

dashboardRoutes.get("/p/:id", async (c) => {
  const page = c.get("page");
  const [content, blockers] = await Promise.all([loadPageContent(c.get("db"), page.id), blockersFor(c, page)]);
  const publicUrl = new URL(`/u/${page.slug}`, c.env.BASE_URL).toString();
  return c.html(<EditorView page={page} content={content} blockers={blockers} publicUrl={publicUrl} flash={c.req.query("msg")} />);
});

dashboardRoutes.post("/p/:id/details", async (c) => {
  const page = c.get("page");
  const back = `/dashboard/p/${page.id}`;
  const form = await parseForm(c, detailsSchema);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const { lockVersion, ...details } = form;
  const result = await updateDetails(c.get("db"), page.id, lockVersion, details, c.get("now")());
  if (!result.ok) return c.redirect(`${back}?msg=conflict`, 303);
  return redirectWithMessage(c, back, "ok_saved");
});

async function transition(c: Context<PageEnv>, action: PageAction) {
  const page = c.get("page");
  const db = c.get("db");
  const back = `/dashboard/p/${page.id}`;
  const target = nextStatus(page.status, action);
  if (!target) return redirectWithMessage(c, back, "transition_denied");
  const now = c.get("now")();
  if (action === "publish") {
    const blockers = await blockersFor(c, page);
    if (blockers[0]) return redirectWithMessage(c, back, blockers[0]);
    const content = await loadPageContent(db, page.id);
    await setStatus(db, page.id, target, now, interactiveUntil(page.kind, now, content.events.map((e) => e.startsAt)));
    return redirectWithMessage(c, back, "ok_published");
  }
  await setStatus(db, page.id, target, now);
  return redirectWithMessage(c, back, "ok_unpublished");
}

dashboardRoutes.post("/p/:id/publish", (c) => transition(c, "publish"));
dashboardRoutes.post("/p/:id/unpublish", (c) => transition(c, "unpublish"));

dashboardRoutes.post("/p/:id/duplicate", async (c) => {
  const page = c.get("page");
  const back = `/dashboard/p/${page.id}`;
  const form = await parseForm(c, duplicateSchema);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const slug = validateSlug(form.slug);
  if (!slug.ok) return redirectWithMessage(c, back, `slug_${slug.error}`);
  const copy = await duplicatePage(c.get("db"), page.id, { slug: slug.value, userId: c.get("user").id, now: c.get("now")() });
  if (!copy.ok) return redirectWithMessage(c, back, copy.error);
  return redirectWithMessage(c, `/dashboard/p/${copy.value}`, "ok_duplicated");
});

dashboardRoutes.get("/p/:id/preview", async (c) => {
  const page = c.get("page");
  const content = await loadPageContent(c.get("db"), page.id);
  return c.html(
    <PublicPageView page={page} content={content} wishes={[]} viewer={PREVIEW_VIEWER} acceptsResponses={false} showWatermark formAction="#" now={c.get("now")()} />,
  );
});

dashboardRoutes.route("/p/:id", contentRoutes);
dashboardRoutes.route("/p/:id", recipientsRoutes);
dashboardRoutes.route("/p/:id", responsesDashboardRoutes);
