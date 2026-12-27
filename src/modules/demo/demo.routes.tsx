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

const PAX_QUOTA = 2;

/** T-034: any occasion in any theme and format it offers, with invented content, exactly as guests would see it. */
export const demoRoutes = new Hono<AppEnv>();

function readDemo(c: Context<AppEnv>) {
  const { occasion = "", theme = "", format } = c.req.param() as Record<string, string | undefined>;
  if (!isOccasion(occasion) || !isPageTheme(theme) || !isPageFormat(format) || !formatChoices(occasion).includes(format)) return undefined;
  return { occasion, theme, format, path: `/demo/${occasion}/${theme}/${format}` };
}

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
demoRoutes.post("/:occasion/:theme/:format/:form{rsvp|wishes}", (c) => {
  const demo = readDemo(c);
  return demo ? redirectWithMessage(c, demo.path, "demo_reply") : c.notFound();
});
