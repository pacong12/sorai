import { type Context, Hono } from "hono";
import { isOccasion } from "../../domain/occasions";
import { formatChoices, isPageFormat } from "../../domain/page-formats";
import { isGalleryLayout } from "../../domain/gallery";
import { isPageTheme } from "../../domain/themes";
import { tintOf } from "../../domain/theme-tints";
import type { AppEnv } from "../../env";
import { sitePath } from "../../lib/languages";
import { edgeCachedHtml } from "../../lib/page-cache";
import { redirectWithMessage } from "../../lib/http";
import { PublicPageView } from "../../views/public/page-view";
import { siteMessages } from "../../i18n/site-messages";
import { resolveSiteLocale } from "../marketing/site-locale";
import { demoPage } from "./demo-page";
import { demoDesign, designTilesCss } from "./design-demo";
import { FLOWS } from "../../domain/design/model";
import { samplesFor } from "../../domain/design/samples";
import { openingsFor } from "../../domain/design/sheets";
import { isLocale } from "../../i18n/locales";

const PAX_QUOTA = 2;

/** T-034: any occasion in any theme and format it offers, with invented content, exactly as guests would see it. */
export const demoRoutes = new Hono<AppEnv>();

function readDemo(c: Context<AppEnv>) {
  const { occasion = "", theme = "", format } = c.req.param() as Record<string, string | undefined>;
  if (!isOccasion(occasion) || !isPageTheme(theme) || !isPageFormat(format) || !formatChoices(occasion).includes(format)) return undefined;
  return { occasion, theme, format, path: `/demo/${occasion}/${theme}/${format}` };
}

/** T-129: a design of the editor, as a guest would get it. Not cached: its style sheet carries the nonce of this answer. */
demoRoutes.get("/design/:occasion/:sample", async (c) => {
  const occasion = c.req.param("occasion");
  const sample = isOccasion(occasion) ? samplesFor(occasion).find((name) => name === c.req.param("sample")) : undefined;
  if (!isOccasion(occasion) || !sample) return c.notFound();
  const flow = FLOWS.find((name) => name === c.req.query("flow"));
  const opening = openingsFor(occasion).find((name) => name === c.req.query("opening"));
  const locale = resolveSiteLocale(c);
  const now = c.get("now")();
  const { page, content, media, wishes, guest } = demoPage(occasion, "canvas", locale, now);
  c.header("Vary", "Accept-Language, Cookie");
  return c.html(
    <PublicPageView
      page={page}
      theme="roses"
      content={content}
      media={media}
      wishes={wishes}
      drawn={{ design: await demoDesign(occasion, sample, locale, { flow, opening }), nonce: c.get("secureHeadersNonce") }}
      viewer={{ recipientName: guest, recipientCode: null, paxQuota: PAX_QUOTA }}
      acceptsResponses
      rsvpOpen
      showWatermark={false}
      formAction={`/demo/design/${occasion}/${sample}`}
      now={now}
      flash={c.req.query("msg")}
      sample={{ label: siteMessages(locale).sampleLabel, href: sitePath(`/catalog/${occasion}/design-${sample}`, locale) }}
    />,
  );
});

/** Beside the tiles of a catalog page. */
demoRoutes.get("/designs/:file{[a-z_]+\\.[a-z]+\\.css}", async (c) => {
  const [occasion = "", locale = ""] = c.req.param("file").split(".");
  if (!isOccasion(occasion) || !isLocale(locale)) return c.notFound();
  return c.body(await designTilesCss(occasion, locale, c.get("now")()), 200, { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});

demoRoutes.get("/:occasion/:theme/:format", async (c) => {
  const demo = readDemo(c);
  if (!demo) return c.notFound();
  const locale = resolveSiteLocale(c);
  const flash = c.req.query("msg");
  const gallery = c.req.query("gallery");
  const tint = tintOf(demo.theme, c.req.query("tint"));
  const layout = isGalleryLayout(gallery) ? gallery : undefined;
  const render = async () => {
    const now = c.get("now")();
    const { page, content, media, wishes, guest } = demoPage(demo.occasion, demo.format, locale, now, layout);
    return String(
      await (
        <PublicPageView
          page={{ ...page, tint: tint ?? "" }}
          theme={demo.theme}
          content={content}
          media={media}
          wishes={wishes}
          viewer={{ recipientName: guest, recipientCode: null, paxQuota: PAX_QUOTA }}
          acceptsResponses
          rsvpOpen
          showWatermark={false}
          formAction={demo.path}
          now={now}
          flash={flash}
          sample={{ label: siteMessages(locale).sampleLabel, href: sitePath(`/catalog/${demo.occasion}`, locale) }}
        />
      ),
    );
  };
  c.header("Vary", "Accept-Language, Cookie");
  // The answer to a form is shown once, so only the plain page is worth keeping.
  return c.html(flash === undefined ? await edgeCachedHtml(c, `${locale}-${layout ?? ""}-${tint ?? ""}`, render) : await render());
});

/** The forms work like the real ones, but nothing is kept and the visitor is told so. */
demoRoutes.post("/design/:occasion/:sample/:form{rsvp|wishes}", (c) => redirectWithMessage(c, c.req.path.slice(0, c.req.path.lastIndexOf("/")), "demo_reply"));
demoRoutes.post("/:occasion/:theme/:format/:form{rsvp|wishes}", (c) => {
  const demo = readDemo(c);
  return demo ? redirectWithMessage(c, demo.path, "demo_reply") : c.notFound();
});
