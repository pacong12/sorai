import { Hono } from "hono";
import { z } from "zod";
import { createAuth } from "../../auth/auth";
import type { AppEnv } from "../../env";
import { parseForm, redirectWithCookies } from "../../lib/http";
import { LandingPage, LoginPage, RegisterPage } from "../../views/auth-pages";

const loginSchema = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(200) });
const registerSchema = loginSchema.extend({ name: z.string().trim().min(1).max(80), password: z.string().min(8).max(200) });

export const authRoutes = new Hono<AppEnv>();

authRoutes.get("/", (c) => c.html(<LandingPage />));
authRoutes.get("/login", (c) => c.html(<LoginPage />));
authRoutes.get("/register", (c) => c.html(<RegisterPage />));

authRoutes.post("/login", async (c) => {
  const form = await parseForm(c, loginSchema);
  if (!form) return c.html(<LoginPage error="invalid_credentials" />, 400);
  const auth = createAuth(c.get("db"), c.env);
  const response = await auth.api.signInEmail({ body: form, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) return c.html(<LoginPage error="invalid_credentials" email={form.email} />, 401);
  return redirectWithCookies(response, "/dashboard");
});

authRoutes.post("/register", async (c) => {
  const form = await parseForm(c, registerSchema);
  if (!form) return c.html(<RegisterPage error="invalid_input" />, 400);
  const auth = createAuth(c.get("db"), c.env);
  const response = await auth.api.signUpEmail({ body: form, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) {
    const body = await response.text();
    const error = body.includes("ALREADY_EXISTS") ? "email_taken" : "invalid_input";
    return c.html(<RegisterPage error={error} email={form.email} name={form.name} />, response.status === 422 ? 409 : 400);
  }
  return redirectWithCookies(response, "/dashboard");
});

authRoutes.post("/logout", async (c) => {
  const auth = createAuth(c.get("db"), c.env);
  const response = await auth.api.signOut({ headers: c.req.raw.headers, asResponse: true });
  return redirectWithCookies(response, "/");
});

authRoutes.on(["GET", "POST"], "/api/auth/*", (c) => createAuth(c.get("db"), c.env).handler(c.req.raw));
