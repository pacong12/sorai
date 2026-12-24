import { type Context, Hono } from "hono";
import { etag, RETAINED_304_HEADERS } from "hono/etag";
import type { AppEnv } from "../../env";
import type { Locale } from "../../i18n/locales";
import { siteMessages } from "../../i18n/site-messages";
import { edgeCachedHtml } from "../../lib/page-cache";
import { LandingPage } from "../../views/marketing/landing";
import { PricingPage } from "../../views/marketing/pricing";
import { listActivePlans, type PlanRow } from "../payments/payments.repository";
import { resolveSiteLocale } from "./site-locale";

export const marketingRoutes = new Hono<AppEnv>();

type MarketingPage = typeof LandingPage | typeof PricingPage;

function servePage(Page: MarketingPage) {
  return async (c: Context<AppEnv>) => {
    const locale: Locale = resolveSiteLocale(c);
    const html = await edgeCachedHtml(c, locale, async () => {
      const plans: PlanRow[] = await listActivePlans(c.get("db"));
      return String(await (<Page plans={plans} locale={locale} m={siteMessages(locale)} showSamples={c.env.SAMPLE_TESTIMONIALS === "on"} />));
    });
    // The same URL answers in different languages, so caches must key on what chose it.
    c.header("Vary", "Accept-Language, Cookie");
    // Browsers ask again every time but get an empty 304 while the page is unchanged.
    c.header("Cache-Control", "private, no-cache");
    return c.html(html);
  };
}

// A 304 must still remember the language picked with ?lang=.
const revalidate = etag({ retainedHeaders: [...RETAINED_304_HEADERS, "set-cookie"] });

marketingRoutes.get("/", revalidate, servePage(LandingPage));
marketingRoutes.get("/harga", revalidate, servePage(PricingPage));
