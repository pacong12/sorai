import { type Context, Hono } from "hono";
import { isOccasion, type Occasion } from "../../domain/occasions";
import { formatChoices, isPageFormat } from "../../domain/page-formats";
import type { AppEnv } from "../../env";
import { siteMessages } from "../../i18n/site-messages";
import { edgeCachedHtml } from "../../lib/page-cache";
import { CatalogPage } from "../../views/marketing/catalog";
import { TemplatePage } from "../../views/marketing/template-page";
import { listTemplateChoices } from "../pages/template.repository";
import { loadPrices } from "../payments/billing.repository";
import { visitorRegion } from "../payments/visitor-region";
import { resolveSiteLocale } from "./site-locale";

const FIRST_OCCASION: Occasion = "wedding";

/** T-034: every active template per occasion, each with a demo. */
export const catalogRoutes = new Hono<AppEnv>();

async function serveCatalog(c: Context<AppEnv>, occasion: Occasion) {
  const locale = resolveSiteLocale(c);
  const region = visitorRegion(c);
  const html = await edgeCachedHtml(c, `${locale}-${region}`, async () => {
    const [templates, prices] = await Promise.all([listTemplateChoices(c.get("db"), occasion), loadPrices(c.get("db"), region)]);
    return String(await (<CatalogPage occasion={occasion} templates={templates} prices={prices} locale={locale} m={siteMessages(locale)} />));
  });
  c.header("Vary", "Accept-Language, Cookie");
  return c.html(html);
}

catalogRoutes.get("/", (c) => serveCatalog(c, FIRST_OCCASION));

catalogRoutes.get("/:occasion", (c) => {
  const occasion = c.req.param("occasion");
  return isOccasion(occasion) ? serveCatalog(c, occasion) : c.notFound();
});

catalogRoutes.get("/:occasion/:code", async (c) => {
  const { occasion, code } = c.req.param();
  if (!isOccasion(occasion)) return c.notFound();
  const db = c.get("db");
  const [templates, prices] = await Promise.all([listTemplateChoices(db, occasion), loadPrices(db, visitorRegion(c))]);
  const template = templates.find((choice) => choice.code === code);
  if (!template) return c.notFound();
  const formats = formatChoices(occasion);
  const asked = c.req.query("format");
  const format = isPageFormat(asked) && formats.includes(asked) ? asked : (formats[0] ?? "scroll");
  const locale = resolveSiteLocale(c);
  c.header("Vary", "Accept-Language, Cookie");
  return c.html(<TemplatePage occasion={occasion} template={template} format={format} view={c.req.query("view") === "phone" ? "phone" : "desktop"} prices={prices} locale={locale} m={siteMessages(locale)} />);
});
