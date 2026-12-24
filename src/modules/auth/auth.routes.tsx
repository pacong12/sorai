import { type Context, Hono } from "hono";
import { z } from "zod";
import { createAuth } from "../../auth/auth";
import type { AppEnv } from "../../env";
import { parseForm, redirectWithCookies } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { LandingPage, LoginPage, RegisterPage } from "../../views/auth-pages";
import { isThrottled, recordAttempts, type ThrottleKey } from "./auth-throttle";

const loginSchema = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(200) });
const registerSchema = loginSchema.extend({ name: z.string().trim().min(1).max(80), password: z.string().min(8).max(200) });

export const authRoutes = new Hono<AppEnv>();

const clientIp = (c: Context<AppEnv>) => c.req.header("cf-connecting-ip") ?? "unknown";

authRoutes.get("/", (c) => c.html(<LandingPage />));
authRoutes.get("/login", (c) => c.html(<LoginPage />));
authRoutes.get("/register", (c) => c.html(<RegisterPage />));

authRoutes.post("/login", async (c) => {
  const form = await parseForm(c, loginSchema);
  if (!form) return c.html(<LoginPage error="invalid_credentials" />, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "login_email", keyHash: await saltedHash(form.email, salt) },
    { scope: "login_ip", keyHash: await saltedHash(clientIp(c), salt) },
  ];
  if (await isThrottled(db, keys, now)) return c.html(<LoginPage error="login_locked" email={form.email} />, 429);
  const auth = createAuth(db, c.env);
  const response = await auth.api.signInEmail({ body: form, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) {
    await recordAttempts(db, keys, now);
    return c.html(<LoginPage error="invalid_credentials" email={form.email} />, 401);
  }
  return redirectWithCookies(response, "/dashboard");
});

authRoutes.post("/register", async (c) => {
  const form = await parseForm(c, registerSchema);
  if (!form) return c.html(<RegisterPage error="invalid_input" />, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "register_ip", keyHash: await saltedHash(clientIp(c), c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return c.html(<RegisterPage error="register_locked" email={form.email} name={form.name} />, 429);
  await recordAttempts(db, keys, now);
  const auth = createAuth(db, c.env);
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
