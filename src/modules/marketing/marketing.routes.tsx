import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { siteMessages } from "../../i18n/site-messages";
import { LandingPage } from "../../views/marketing/landing";
import { PricingPage } from "../../views/marketing/pricing";
import { listActivePlans } from "../payments/payments.repository";
import { resolveSiteLocale } from "./site-locale";

export const marketingRoutes = new Hono<AppEnv>();

// The same URL answers in different languages, so caches must key on what chose it.
marketingRoutes.use("*", async (c, next) => {
  await next();
  c.header("Vary", "Accept-Language, Cookie");
});

marketingRoutes.get("/", async (c) => {
  const locale = resolveSiteLocale(c);
  return c.html(<LandingPage plans={await listActivePlans(c.get("db"))} locale={locale} m={siteMessages(locale)} />);
});

marketingRoutes.get("/harga", async (c) => {
  const locale = resolveSiteLocale(c);
  return c.html(<PricingPage plans={await listActivePlans(c.get("db"))} locale={locale} m={siteMessages(locale)} />);
});
