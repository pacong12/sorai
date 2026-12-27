import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { NONCE, secureHeaders } from "hono/secure-headers";
import { trimTrailingSlash } from "hono/trailing-slash";
import { MAP_TILES } from "./domain/map-point";
import { YOUTUBE_PLAYER } from "./domain/youtube";
import { rememberDeploy } from "./lib/assets";
import { createDb } from "./db/client";
import { type Mailer, mailerFromEnv } from "./email/mailer";
import { type Fetcher as PaymentFetch, nyecanFromEnv } from "./modules/payments/nyecan";
import { polarFromEnv } from "./modules/payments/polar";
import { PAYMENT_WEBHOOK_PREFIX } from "./modules/payments/nyecan";
import { webhookRoutes } from "./modules/payments/webhook.routes";
import { guestAlbumRoutes } from "./modules/album/guest-album.routes";
import { signRoutes } from "./modules/cards/sign.routes";
import { deskRoutes } from "./modules/checkin/desk.routes";
import { catalogRoutes } from "./modules/marketing/catalog.routes";
import { demoRoutes } from "./modules/demo/demo.routes";
import { marketingRoutes } from "./modules/marketing/marketing.routes";
import { resolveSiteLocale } from "./modules/marketing/site-locale";
import { searchRoutes } from "./modules/marketing/search.routes";
import type { AppEnv } from "./env";
import { authFor } from "./auth/auth";
import { authApiRoutes } from "./modules/auth/auth-api.routes";
import { LOCALE_CODES } from "./i18n/locales";
import { serveRoutes } from "./modules/media/serve.routes";
import { apiRoutes } from "./modules/api/api.routes";
import { spaRoutes } from "./modules/spa/spa.routes";
import { accountRoutes, UNSUBSCRIBE_PREFIX } from "./modules/auth/account.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { dashboardRoutes } from "./modules/pages/dashboard.routes";
import { publicRoutes } from "./modules/responses/public.routes";
import { type StorageFetch, videoOrigin, videoStoreFromEnv } from "./modules/videos/video-store";
import { servePageDomain } from "./modules/domains/serve-domain";
import { domainsFromEnv } from "./modules/domains/cloudflare-domains";
import { type OutsideFetch, stockFromEnv } from "./modules/stock/pexels";
import { countTraffic } from "./modules/traffic/count-traffic";
import { NotFoundPage } from "./views/not-found";

export type Clock = () => string;
const OAUTH_CALLBACK_PREFIX = "/api/auth/callback/";
const SIGNED_POST_PREFIXES = [OAUTH_CALLBACK_PREFIX, `${PAYMENT_WEBHOOK_PREFIX}/`, UNSUBSCRIBE_PREFIX];
const STORED_FILE_PATH = /^\/(media|music|voice|album|asset|video)\//;
/** Shown inside our own screens: the owner's preview, the picture to save and the demo pages. */
const FRAMED_PATH = /^\/(dashboard\/p\/\d+\/(preview|image)$|demo\/)/;
const systemClock: Clock = () => new Date().toISOString();

export function createApp(clock: Clock = systemClock, mailer?: Mailer, paymentFetch: PaymentFetch = fetch, storageFetch: StorageFetch = fetch, outsideFetch: OutsideFetch = fetch) {
  const app = new Hono<AppEnv>();
  // Registered before the server-page middleware: the SPA carries its own security headers.
  app.use(servePageDomain((request, env, context) => app.fetch(request, env, context)));
  app.route("/", spaRoutes);

  const headersFramedBy = (frameAncestors: "'none'" | "'self'", styles: (typeof NONCE)[] = []) => secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", ...styles],
      imgSrc: ["'self'", "data:", MAP_TILES],
      // blob: lets a guest hear their recording before sending it.
      mediaSrc: ["'self'", "blob:", (c) => videoOrigin(c.env)],
      frameSrc: ["'self'", YOUTUBE_PLAYER],
      formAction: ["'self'"],
      frameAncestors: [frameAncestors],
      baseUri: ["'none'"],
      objectSrc: ["'none'"],
    },
    strictTransportSecurity: "max-age=31536000; includeSubDomains",
    // Guests record a voice message, and the reception desk scans codes.
    permissionsPolicy: { camera: ["self"], microphone: ["self"], geolocation: [], payment: [], usb: [] },
    referrerPolicy: "strict-origin-when-cross-origin",
  });
  const pageHeaders = headersFramedBy("'none'");
  const previewHeaders = headersFramedBy("'self'", [NONCE]);
  // A drawn card brings its own style sheet (T-103).
  const cardHeaders = headersFramedBy("'none'", [NONCE]);
  // Stored photos and music carry their own stricter headers (CSP sandbox) from serve.routes.
  const headersFor = (path: string) => (FRAMED_PATH.test(path) ? previewHeaders : path.startsWith("/u/") ? cardHeaders : pageHeaders);
  app.use((c, next) => (STORED_FILE_PATH.test(c.req.path) ? next() : headersFor(c.req.path)(c, next)));
  app.use(rememberDeploy);
  // "/pricing/" leads to "/pricing" instead of nowhere.
  app.use(trimTrailingSlash());
  // Most pages show one person's data; a route that may be cached sets its own header.
  app.use(async (c, next) => {
    await next();
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "private, no-cache");
    if (c.env.SEARCH_INDEXING !== "on") c.header("X-Robots-Tag", "noindex");
  });
  const sameOriginForms = csrf({ origin: (origin, c) => origin === new URL(c.env.BASE_URL).origin });
  // Apple posts the OAuth callback cross-site, and the payment gateways post webhooks server-to-server; both are verified by signature instead. Mail programs post to the stop link, whose token is the permission.
  app.use((c, next) => (SIGNED_POST_PREFIXES.some((prefix) => c.req.path.startsWith(prefix)) ? next() : sameOriginForms(c, next)));
  app.use(async (c, next) => {
    c.set("db", createDb(c.env.DB));
    c.set("now", clock);
    c.set("mailer", mailer ?? mailerFromEnv(c.env));
    c.set("payments", nyecanFromEnv(c.env, paymentFetch));
    c.set("polar", polarFromEnv(c.env, paymentFetch));
    c.set("videos", videoStoreFromEnv(c.env, storageFetch));
    c.set("stock", stockFromEnv(c.env, outsideFetch));
    c.set("domains", domainsFromEnv(c.env, outsideFetch));
    await next();
  });
  app.use(countTraffic);

  app.get("/health", (c) => c.text("ok"));
  app.on(["GET", "POST"], `${OAUTH_CALLBACK_PREFIX}:provider`, (c) => authFor(c).handler(c.req.raw));
  app.route(PAYMENT_WEBHOOK_PREFIX, webhookRoutes);
  app.route("/api/v1/auth", authApiRoutes);
  app.route("/api/v1", apiRoutes);
  app.route("/", marketingRoutes);
  // English lives at the plain address; "/en/…" only leads there.
  for (const locale of LOCALE_CODES) {
    app.route(`/${locale}`, marketingRoutes);
    app.route(`/${locale}/catalog`, catalogRoutes);
  }
  app.route("/", searchRoutes);
  app.route("/catalog", catalogRoutes);
  app.route("/demo", demoRoutes);
  app.route("/", authRoutes);
  app.route("/", accountRoutes);
  app.route("/", publicRoutes);
  app.route("/", signRoutes);
  app.route("/", guestAlbumRoutes);
  app.route("/", serveRoutes);
  app.route("/dashboard", dashboardRoutes);
  app.route("/c", deskRoutes);
  app.notFound((c) => (c.req.path.startsWith("/api/") ? c.json({ error: "not_found" }, 404) : c.html(<NotFoundPage locale={resolveSiteLocale(c)} />, 404)));

  return app;
}
