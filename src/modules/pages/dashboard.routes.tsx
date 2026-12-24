import { Hono } from "hono";
import { requireUser } from "../../auth/middleware";
import { PublicPageView } from "../../views/public/page-view";
import { loadPageMedia } from "../media/media.repository";
import { findPlan } from "../payments/payments.repository";
import { loadMemberPage, type PageEnv } from "./page-access";
import { loadPageContent } from "./pages.repository";
import { findOfferedTheme, findTemplateTheme } from "./template.repository";

const PREVIEW_VIEWER = { recipientName: "Nama Penerima", recipientCode: null, paxQuota: 2 };

/** The dashboard itself is the SPA under /app; only the preview renders here, with the same view guests see. */
export const dashboardRoutes = new Hono<PageEnv>();
dashboardRoutes.use("*", requireUser);

dashboardRoutes.get("/", (c) => c.redirect("/app/", 302));

/** `?template=` shows another template before it is chosen; nothing is saved. */
dashboardRoutes.get("/p/:id/preview", loadMemberPage, async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const tried = await findOfferedTheme(db, Number(c.req.query("template")), page.occasion);
  const [content, media, plan, theme] = await Promise.all([loadPageContent(db, page.id), loadPageMedia(db, page), findPlan(db, page.planId), tried ?? findTemplateTheme(db, page.templateId)]);
  return c.html(
    <PublicPageView
      page={page}
      theme={theme}
      content={content}
      media={media}
      wishes={[]}
      viewer={PREVIEW_VIEWER}
      acceptsResponses={false}
      showWatermark={plan?.hasWatermark ?? true}
      formAction="#"
      now={c.get("now")()}
    />,
  );
});

// Bookmarks and payment return links from before the editor moved into the SPA.
dashboardRoutes.get("/p/:id{[0-9]+}", (c) => c.redirect(`/app/pages/${c.req.param("id")}`, 302));
dashboardRoutes.get("/p/:id{[0-9]+}/:tab{recipients|responses|checkin|plan}", (c) => c.redirect(`/app/pages/${c.req.param("id")}/${c.req.param("tab")}`, 302));
