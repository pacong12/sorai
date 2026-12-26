import { eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { z } from "zod";
import { requireSameOrigin } from "../../auth/api-middleware";
import { authFor } from "../../auth/auth";
import { configuredProviders, isSocialProvider } from "../../auth/social-providers";
import type { AppEnv } from "../../env";
import { parseJson } from "../../lib/http";
import { user } from "../../db/schema";
import { saveContact } from "../contacts/contacts.repository";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "./auth-throttle";

const loginSchema = z.strictObject({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(200) });
const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(200),
  /** T-089: only true when they ticked the box themselves. */
  wantsNews: z.boolean().default(false),
});

export const clientIp = (c: Context<AppEnv>) => c.req.header("cf-connecting-ip") ?? "unknown";

/** Copies Better Auth's session cookies onto our JSON reply. */
function jsonWithCookies(c: Context<AppEnv>, from: Response, status: 200 | 201) {
  const reply = c.json({ ok: true }, status);
  for (const cookie of from.headers.getSetCookie()) reply.headers.append("Set-Cookie", cookie);
  return reply;
}

/** Sign-in and sign-up for the dashboard SPA; the only /api/v1 routes that need no session. */
export const authApiRoutes = new Hono<AppEnv>();
authApiRoutes.use("*", requireSameOrigin);

authApiRoutes.post("/login", async (c) => {
  const body = await parseJson(c, loginSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "login_email", keyHash: await saltedHash(body.email, salt) },
    { scope: "login_ip", keyHash: await saltedHash(clientIp(c), salt) },
  ];
  if (await isThrottled(db, keys, now)) return c.json({ error: "login_locked" }, 429);
  const response = await authFor(c).api.signInEmail({ body, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) {
    await recordAttempts(db, keys, now);
    return c.json({ error: "login_failed" }, 401);
  }
  return jsonWithCookies(c, response, 200);
});

authApiRoutes.post("/register", async (c) => {
  const parsed = await parseJson(c, registerSchema);
  if (!parsed) return c.json({ error: "invalid_input" }, 400);
  const { wantsNews, ...body } = parsed;
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "register_ip", keyHash: await saltedHash(clientIp(c), c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return c.json({ error: "register_locked" }, 429);
  await recordAttempts(db, keys, now);
  const response = await authFor(c).api.signUpEmail({ body, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) {
    const taken = (await response.text()).includes("ALREADY_EXISTS");
    return taken ? c.json({ error: "email_taken" }, 409) : c.json({ error: "invalid_input" }, 400);
  }
  if (wantsNews) {
    const created = await db.select({ id: user.id }).from(user).where(eq(user.email, body.email)).get();
    if (created) await saveContact(db, created.id, { wantsNews, whatsapp: null, birthday: null }, now);
  }
  return jsonWithCookies(c, response, 201);
});

authApiRoutes.get("/providers", (c) => c.json({ providers: Object.keys(configuredProviders(c.env)) }));

/** Starts Google/Apple sign-in: Better Auth sets the signed state cookie and returns the provider URL. */
authApiRoutes.post("/social/:provider", async (c) => {
  const provider = c.req.param("provider");
  if (!isSocialProvider(provider) || !configuredProviders(c.env)[provider]) return c.json({ error: "not_found" }, 404);
  const response = await authFor(c).api.signInSocial({
    body: { provider, callbackURL: "/app/", errorCallbackURL: "/app/login" },
    headers: c.req.raw.headers,
    asResponse: true,
  });
  if (!response.ok) return c.json({ error: "social_failed" }, 502);
  const { url } = await response.json<{ url: string }>();
  const reply = c.json({ url });
  for (const cookie of response.headers.getSetCookie()) reply.headers.append("Set-Cookie", cookie);
  return reply;
});
