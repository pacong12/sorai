import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { createDb } from "./db/client";
import { type Mailer, mailerFromEnv } from "./email/mailer";
import type { AppEnv } from "./env";
import { authApiRoutes } from "./modules/auth/auth-api.routes";
import { apiRoutes } from "./modules/api/api.routes";
import { spaRoutes } from "./modules/spa/spa.routes";
import { accountRoutes } from "./modules/auth/account.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { dashboardRoutes } from "./modules/pages/dashboard.routes";
import { publicRoutes } from "./modules/responses/public.routes";
import { NotFoundPage } from "./views/not-found";

export type Clock = () => string;
const systemClock: Clock = () => new Date().toISOString();

export function createApp(clock: Clock = systemClock, mailer?: Mailer) {
  const app = new Hono<AppEnv>();
  // Registered before the server-page middleware: the SPA carries its own security headers.
  app.route("/", spaRoutes);

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        // WhatsApp hand-off (F-27) submits a form that redirects to wa.me, which forwards to api.whatsapp.com.
        formAction: ["'self'", "https://wa.me", "https://api.whatsapp.com"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
      },
      referrerPolicy: "strict-origin-when-cross-origin",
    }),
  );
  app.use(csrf({ origin: (origin, c) => origin === new URL(c.env.BASE_URL).origin }));
  app.use(async (c, next) => {
    c.set("db", createDb(c.env.DB));
    c.set("now", clock);
    c.set("mailer", mailer ?? mailerFromEnv(c.env));
    await next();
  });

  app.get("/health", (c) => c.text("ok"));
  app.route("/api/v1/auth", authApiRoutes);
  app.route("/api/v1", apiRoutes);
  app.route("/", authRoutes);
  app.route("/", accountRoutes);
  app.route("/", publicRoutes);
  app.route("/dashboard", dashboardRoutes);
  app.notFound((c) => c.html(<NotFoundPage />, 404));

  return app;
}
