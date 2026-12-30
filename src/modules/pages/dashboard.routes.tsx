import { publicMessages } from "../../i18n/public-messages";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { Hono } from "hono";
import { requireUser } from "../../auth/middleware";
import { isStaff } from "../../domain/platform-roles";
import { isPageFormat, ownFormats } from "../../domain/page-formats";
import { isPageTheme } from "../../domain/themes";
import { isImageShape } from "../../domain/card-image";
import { isPubliclyVisible } from "../../domain/page-rules";
import { CardImage } from "../../views/public/card-image";
import { PublicPageView } from "../../views/public/page-view";
import { ThemePreview } from "../../views/public/theme-preview";
import { loadPageMedia } from "../media/media.repository";
import { BASE_REGION } from "../../domain/regions";
import { sheetsShown } from "../../domain/design/sheets";
import { loadDesign } from "../design/design.repository";
import { listNotes } from "../responses/responses.repository";
import { senderVoice } from "../voices/voices.repository";
import { carriesName, loadBill } from "../payments/billing.repository";
import { loadMemberPage, type PageEnv } from "./page-access";
import { visibleEvents } from "./page-content.repository";
import { loadPageContent } from "./pages.repository";
import { findOfferedTheme, findTemplateTheme } from "./template.repository";

/** The dashboard itself is the SPA under /app; only the preview renders here, with the same view guests see. */
export const dashboardRoutes = new Hono<PageEnv>();
dashboardRoutes.use("*", requireUser);

dashboardRoutes.get("/", (c) => c.redirect("/app/", 302));

/** Staff look at a theme's cover, moving as guests see it, before offering it in a template. */
dashboardRoutes.get("/themes/:theme", (c) => {
  const theme = c.req.param("theme");
  if (!isStaff(c.get("user").platformRole) || !isPageTheme(theme)) return c.notFound();
  return c.html(<ThemePreview theme={theme} tint={c.req.query("tint")} />);
});

/** `?template=` and `?format=` show another look before it is chosen; nothing is saved. */
dashboardRoutes.get("/p/:id/preview", loadMemberPage, async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const tried = await findOfferedTheme(db, Number(c.req.query("template")), page.occasion);
  const [content, media, bill, theme, notes, voiceKey, drawing] = await Promise.all([loadPageContent(db, page.id), loadPageMedia(db, page), loadBill(db, page, BASE_REGION), tried ?? findTemplateTheme(db, page.templateId), listNotes(db, page.id, { includeHidden: false }), senderVoice(db, page.id), loadDesign(db, page.id)]);
  const format = c.req.query("format");
  const shown = isPageFormat(format) && ownFormats(page.occasion, page.format).includes(format) ? { ...page, format } : page;
  const tint = c.req.query("tint") ?? page.tint;
  return c.html(
    <PublicPageView
      page={{ ...shown, tint }}
      theme={theme}
      content={content}
      media={media}
      wishes={[]}
      notes={notes}
      voiceKey={voiceKey}
      drawn={drawing && { design: sheetsShown(drawing.design), nonce: c.get("secureHeadersNonce") }}
      viewer={{ recipientName: publicMessages(isLocale(page.locale) ? page.locale : DEFAULT_LOCALE).sampleRecipient, recipientCode: null, paxQuota: 2 }}
      acceptsResponses={false}
      rsvpOpen={false}
      // Marks a page that is not paid for yet; guests only see it on a free card (T-133).
      showWatermark={bill.totalAmount > 0 || carriesName(page, bill.covered, bill.prices)}
      formAction="#"
      now={c.get("now")()}
    />,
  );
});

/** The card that the browser turns into a picture. Only for a page that is out, since a draft may not be paid for yet. */
dashboardRoutes.get("/p/:id/image", loadMemberPage, async (c) => {
  const page = c.get("page");
  if (!isPubliclyVisible(page.status)) return c.notFound();
  const db = c.get("db");
  const [content, media, bill, theme] = await Promise.all([loadPageContent(db, page.id), loadPageMedia(db, page), loadBill(db, page, BASE_REGION), findTemplateTheme(db, page.templateId)]);
  const shape = c.req.query("shape");
  return c.html(
    <CardImage
      page={page}
      theme={theme}
      shape={isImageShape(shape) ? shape : "story"}
      photoKey={media.photos.find((photo) => photo.kind === "cover")?.storageKey}
      // Anyone may see the picture, so an event for invited guests only stays out of it.
      event={visibleEvents(content.events, [])[0]}
      url={new URL(`/u/${page.slug}`, c.env.BASE_URL).href}
      showWatermark={bill.totalAmount > 0 || carriesName(page, bill.covered, bill.prices)}
    />,
  );
});

dashboardRoutes.get("/p/:id{[0-9]+}/plan", (c) => c.redirect(`/app/pages/${c.req.param("id")}/bill`, 302));
// Bookmarks and payment return links from before the editor moved into the SPA.
dashboardRoutes.get("/p/:id{[0-9]+}", (c) => c.redirect(`/app/pages/${c.req.param("id")}`, 302));
dashboardRoutes.get("/p/:id{[0-9]+}/:tab{recipients|responses|checkin}", (c) => c.redirect(`/app/pages/${c.req.param("id")}/${c.req.param("tab")}`, 302));
