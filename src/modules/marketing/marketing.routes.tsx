import { type Context, Hono, type MiddlewareHandler } from "hono";
import { etag, RETAINED_304_HEADERS } from "hono/etag";
import type { AppEnv } from "../../env";
import type { Child } from "hono/jsx";
import type { Locale } from "../../i18n/locales";
import { LEGAL_PAGES } from "../../i18n/legal-texts";
import { POSTS, publishedPosts } from "../../i18n/articles";
import { occasionOf, templatesFor } from "../../i18n/articles/post";
import { HELP_TOPICS } from "../../i18n/help-guides";
import { siteMessages, type SiteMessages } from "../../i18n/site-messages";
import { edgeCachedHtml } from "../../lib/page-cache";
import { AboutPage, ArticlePage, BlogPage } from "../../views/marketing/articles";
import { GuidePage, GuidesPage } from "../../views/marketing/guides";
import { LandingPage } from "../../views/marketing/landing";
import { LegalPageView } from "../../views/marketing/legal-page";
import { PricingPage } from "../../views/marketing/pricing";
import { PlannerPage } from "../../views/marketing/planner-page";
import { ABOUT_PATH, articlePath, BLOG_PATH, GUIDES_PATH, LEGAL_PATHS, PLANNER_PATH } from "../../views/marketing/site-shell";
import { listTemplateChoices } from "../pages/template.repository";
import { loadOffer, type Offer } from "../discounts/discounts.repository";
import { listShownReviews } from "../reviews/reviews.repository";
import { shownRegion } from "../payments/visitor-region";
import { languageAddress, resolveSiteLocale } from "./site-locale";

export const marketingRoutes = new Hono<AppEnv>();

type PageProps = Offer & { /** Polar is set up. Until then dollar prices are shown with a note that they cannot be paid yet. */ canPayDollars: boolean; hasDomains: boolean; locale: Locale; m: SiteMessages };

function servePage(render: (c: Context<AppEnv>, props: PageProps) => Promise<Child>) {
  return async (c: Context<AppEnv>) => {
    const locale: Locale = resolveSiteLocale(c);
    const region = shownRegion(c);
    const canPayDollars = c.get("polar") !== null;
    const hasDomains = c.get("domains") !== null;
    const html = await edgeCachedHtml(c, `${locale}-${region}-${canPayDollars}-${hasDomains}`, async () => String(await render(c, { ...(await loadOffer(c.get("db"), region, c.get("now")())), canPayDollars, hasDomains, locale, m: siteMessages(locale, canPayDollars) })));
    // The same URL answers in different languages and currencies, so caches must key on what chose it.
    c.header("Vary", "Accept-Language, Cookie");
    // Browsers ask again every time but get an empty 304 while the page is unchanged.
    c.header("Cache-Control", "private, no-cache");
    return c.html(html);
  };
}

// A 304 must still remember the language of the address.
const revalidate = etag({ retainedHeaders: [...RETAINED_304_HEADERS, "set-cookie"] });

marketingRoutes.get("/", languageAddress, revalidate, servePage(async (c, props) => <LandingPage {...props} templates={await listTemplateChoices(c.get("db"), "wedding")} reviews={await listShownReviews(c.get("db"), props.locale)} />));
marketingRoutes.get("/pricing", languageAddress, revalidate, servePage(async (_, props) => <PricingPage {...props} />));
marketingRoutes.get(PLANNER_PATH, languageAddress, revalidate, servePage(async (_, { locale, m }) => <PlannerPage locale={locale} m={m} />));
for (const page of LEGAL_PAGES) marketingRoutes.get(LEGAL_PATHS[page], languageAddress, revalidate, servePage(async (_, { locale, m }) => <LegalPageView page={page} locale={locale} m={m} />));
marketingRoutes.get(ABOUT_PATH, languageAddress, revalidate, servePage(async (_, { locale, m }) => <AboutPage locale={locale} m={m} />));
marketingRoutes.get(BLOG_PATH, languageAddress, revalidate, servePage(async (c, { locale, m }) => <BlogPage posts={publishedPosts(c.get("now")())} locale={locale} m={m} />));
for (const post of POSTS) {
  const isOut: MiddlewareHandler<AppEnv> = async (c, next) => (publishedPosts(c.get("now")()).includes(post) ? next() : c.notFound());
  marketingRoutes.get(articlePath(post.slug), isOut, languageAddress, revalidate, servePage(async (c, { locale, m }) => <ArticlePage post={post} designs={templatesFor(post, await listTemplateChoices(c.get("db"), occasionOf(post))).map((template) => ({ occasion: occasionOf(post), template }))} posts={publishedPosts(c.get("now")())} locale={locale} m={m} />));
}
marketingRoutes.get(GUIDES_PATH, languageAddress, revalidate, servePage(async (_, props) => <GuidesPage {...props} />));
for (const topic of HELP_TOPICS) marketingRoutes.get(`${GUIDES_PATH}/${topic}`, languageAddress, revalidate, servePage(async (_, props) => <GuidePage topic={topic} {...props} />));
