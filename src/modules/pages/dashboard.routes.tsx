import { Hono } from "hono";
import { requireUser } from "../../auth/middleware";
import { isStaff } from "../../domain/platform-roles";
import { formatChoices, isPageFormat } from "../../domain/page-formats";
import { isPageTheme } from "../../domain/themes";
import { PublicPageView } from "../../views/public/page-view";
import { ThemePreview } from "../../views/public/theme-preview";
import { loadPageMedia } from "../media/media.repository";
import { loadBill } from "../payments/billing.repository";
import { loadMemberPage, type PageEnv } from "./page-access";
import { loadPageContent } from "./pages.repository";
import { findOfferedTheme, findTemplateTheme } from "./template.repository";

const PREVIEW_VIEWER = { recipientName: "Nama Penerima", recipientCode: null, paxQuota: 2 };

/** The dashboard itself is the SPA under /app; only the preview renders here, with the same view guests see. */
export const dashboardRoutes = new Hono<PageEnv>();
dashboardRoutes.use("*", requireUser);

dashboardRoutes.get("/", (c) => c.redirect("/app/", 302));

/** Staff look at a theme's cover, moving as guests see it, before offering it in a template. */
dashboardRoutes.get("/themes/:theme", (c) => {
  const theme = c.req.param("theme");
  if (!isStaff(c.get("user").platformRole) || !isPageTheme(theme)) return c.notFound();
  return c.html(<ThemePreview theme={theme} />);
});

/** `?template=` and `?format=` show another look before it is chosen; nothing is saved. */
dashboardRoutes.get("/p/:id/preview", loadMemberPage, async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const tried = await findOfferedTheme(db, Number(c.req.query("template")), page.occasion);
  const [content, media, bill, theme] = await Promise.all([loadPageContent(db, page.id), loadPageMedia(db, page), loadBill(db, page), tried ?? findTemplateTheme(db, page.templateId)]);
  const format = c.req.query("format");
  const shown = isPageFormat(format) && formatChoices(page.occasion, page.format).includes(format) ? { ...page, format } : page;
  return c.html(
    <PublicPageView
      page={shown}
      theme={theme}
      content={content}
      media={media}
      wishes={[]}
      viewer={PREVIEW_VIEWER}
      acceptsResponses={false}
      rsvpOpen={false}
      // Marks a page that is not paid for yet; guests never see it.
      showWatermark={bill.totalIdr > 0}
      formAction="#"
      now={c.get("now")()}
    />,
  );
});

dashboardRoutes.get("/p/:id{[0-9]+}/plan", (c) => c.redirect(`/app/pages/${c.req.param("id")}/bill`, 302));
// Bookmarks and payment return links from before the editor moved into the SPA.
dashboardRoutes.get("/p/:id{[0-9]+}", (c) => c.redirect(`/app/pages/${c.req.param("id")}`, 302));
dashboardRoutes.get("/p/:id{[0-9]+}/:tab{recipients|responses|checkin}", (c) => c.redirect(`/app/pages/${c.req.param("id")}/${c.req.param("tab")}`, 302));
