import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { createDb } from "./db/client";
import type { AppEnv } from "./env";
import { authRoutes } from "./modules/auth/auth.routes";
import { dashboardRoutes } from "./modules/pages/dashboard.routes";
import { publicRoutes } from "./modules/responses/public.routes";
import { NotFoundPage } from "./views/not-found";

export type Clock = () => string;
const systemClock: Clock = () => new Date().toISOString();

export function createApp(clock: Clock = systemClock) {
  const app = new Hono<AppEnv>();

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        formAction: ["'self'"],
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
    await next();
  });

  app.get("/health", (c) => c.text("ok"));
  app.route("/", authRoutes);
  app.route("/", publicRoutes);
  app.route("/dashboard", dashboardRoutes);
  app.notFound((c) => c.html(<NotFoundPage />, 404));

  return app;
}
