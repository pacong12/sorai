import { type Context, Hono } from "hono";
import { authFor } from "../../auth/auth";
import type { AppEnv } from "../../env";
import { redirectWithCookies } from "../../lib/http";
import { LandingPage } from "../../views/auth-pages";

export const authRoutes = new Hono<AppEnv>();

authRoutes.get("/", (c) => c.html(<LandingPage />));
// Sign-in and sign-up live in the dashboard SPA; old links and server redirects (e.g. ?msg=) still land here.
const toSpa = (c: Context<AppEnv>, path: string) => c.redirect(`/app/${path}${new URL(c.req.url).search}`, 302);
authRoutes.get("/login", (c) => toSpa(c, "login"));
authRoutes.get("/register", (c) => toSpa(c, "register"));

authRoutes.post("/logout", async (c) => {
  const auth = authFor(c);
  const response = await auth.api.signOut({ headers: c.req.raw.headers, asResponse: true });
  return redirectWithCookies(response, "/");
});
