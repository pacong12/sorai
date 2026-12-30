import { type Context, Hono } from "hono";
import { drawable } from "../../domain/share-card";
import { tintOf } from "../../domain/theme-tints";
import { scenePicture } from "../../domain/themes";
import { brand } from "../../config/brand";
import { isOccasion, OCCASIONS, type Occasion } from "../../domain/occasions";
import { formatChoices, isPageFormat } from "../../domain/page-formats";
import type { AppEnv } from "../../env";
import type { Flow } from "../../domain/design/model";
import { openingsFor } from "../../domain/design/sheets";
import { loadDesignTexts } from "../../i18n/design-texts";
import type { Locale } from "../../i18n/locales";
import { siteMessages } from "../../i18n/site-messages";
import { edgeCachedHtml } from "../../lib/page-cache";
import { CatalogPage } from "../../views/marketing/catalog";
import { TemplatePage } from "../../views/marketing/template-page";
import { DesignPage } from "../../views/marketing/design-page";
import { designTiles } from "../demo/design-demo";
import { listTemplateChoices } from "../pages/template.repository";
import { loadOffer } from "../discounts/discounts.repository";
import { shownRegion } from "../payments/visitor-region";
import { languageAddress, resolveSiteLocale } from "./site-locale";

const FIRST_OCCASION: Occasion = "wedding";

/** T-130: the ways a design can be read and opened, besides the usual one of its kind. */
async function waysToOpen(occasion: Occasion, locale: Locale) {
  const { flow: waysTitle, flows, openings } = await loadDesignTexts(locale);
  const others: readonly Flow[] = OCCASIONS[occasion].kind === "invitation" ? ["swipe", "book", "fold"] : ["book", "fold"];
  return { waysTitle, ways: [...others.map((flow) => [`flow=${flow}`, flows[flow]] as const), ...openingsFor(occasion).map((opening) => [`opening=${opening}`, openings[opening]] as const)] };
}

/** T-034: every active template per occasion, each with a demo. */
export const catalogRoutes = new Hono<AppEnv>();

async function serveCatalog(c: Context<AppEnv>, occasion: Occasion) {
  const locale = resolveSiteLocale(c);
  const region = shownRegion(c);
  const html = await edgeCachedHtml(c, `${locale}-${region}`, async () => {
    const [templates, offer, designs] = await Promise.all([listTemplateChoices(c.get("db"), occasion), loadOffer(c.get("db"), region, c.get("now")()), designTiles(occasion, locale, c.get("now")())]);
    return String(await (<CatalogPage occasion={occasion} templates={templates} designs={designs} {...offer} locale={locale} m={siteMessages(locale)} />));
  });
  c.header("Vary", "Accept-Language, Cookie");
  return c.html(html);
}

catalogRoutes.get("/", languageAddress, (c) => serveCatalog(c, FIRST_OCCASION));

catalogRoutes.get("/:occasion", languageAddress, (c) => {
  const occasion = c.req.param("occasion");
  return isOccasion(occasion) ? serveCatalog(c, occasion) : c.notFound();
});

catalogRoutes.get("/:occasion/:code", languageAddress, async (c) => {
  const { occasion, code } = c.req.param();
  if (!isOccasion(occasion)) return c.notFound();
  const db = c.get("db");
  if (code.startsWith("design-")) {
    const locale = resolveSiteLocale(c);
    const [offer, designs] = await Promise.all([loadOffer(db, shownRegion(c), c.get("now")()), designTiles(occasion, locale, c.get("now")())]);
    const tile = designs.tiles.find(({ sample }) => code === `design-${sample}`);
    if (!tile) return c.notFound();
    c.header("Vary", "Accept-Language, Cookie");
    return c.html(<DesignPage {...await waysToOpen(occasion, locale)} occasion={occasion} designs={designs} tile={tile} {...offer} locale={locale} m={siteMessages(locale)} />);
  }
  const [templates, offer] = await Promise.all([listTemplateChoices(db, occasion), loadOffer(db, shownRegion(c), c.get("now")())]);
  const template = templates.find((choice) => choice.code === code);
  if (!template) return c.notFound();
  const formats = formatChoices(occasion);
  const asked = c.req.query("format");
  const format = isPageFormat(asked) && formats.includes(asked) ? asked : (formats[0] ?? "scroll");
  const locale = resolveSiteLocale(c);
  c.header("Vary", "Accept-Language, Cookie");
  return c.html(<TemplatePage occasion={occasion} templates={templates} template={template} format={format} tint={tintOf(template.theme, c.req.query("tint"))} view={c.req.query("view") === "phone" ? "phone" : "desktop"} {...offer} locale={locale} m={siteMessages(locale)} />);
});

/** The picture beside a shared link to a template: the design itself, with its name. */
catalogRoutes.get("/:occasion/:code/card.png", async (c) => {
  const { occasion, code } = c.req.param();
  const template = isOccasion(occasion) ? (await listTemplateChoices(c.get("db"), occasion)).find((choice) => choice.code === code) : undefined;
  if (!template) return c.notFound();
  const card = { theme: template.theme, picture: scenePicture(template.theme, occasion), nameFont: "classic" as const, title: drawable(template.name), line: brand.name };
  const png = await c.env.SHARE_PICTURE?.(card).catch((error: unknown) => console.error("Link preview failed", error));
  if (!png) return c.redirect("/brand/share.png", 302);
  return c.body(new Uint8Array(png), 200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" });
});
