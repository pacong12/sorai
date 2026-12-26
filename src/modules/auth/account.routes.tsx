import { Hono } from "hono";
import { z } from "zod";
import { authFor } from "../../auth/auth";
import type { AppEnv } from "../../env";
import { parseForm, redirectWithCookies, redirectWithMessage } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { resolveSiteLocale } from "../marketing/site-locale";
import { sendEmailsSoon } from "../notifications/send-soon";
import { stopNews } from "../contacts/contacts.repository";
import { ForgotPasswordPage, ResetPasswordPage, UnsubscribePage } from "../../views/auth-pages";
import { isThrottled, recordAttempts, type ThrottleKey } from "./auth-throttle";
import { clientIp } from "./auth-api.routes";

const forgotSchema = z.object({ email: z.email().trim().toLowerCase() });
const resetSchema = z.object({ token: z.string().min(1).max(200), password: z.string().min(8).max(200) });
const tokenQuery = z.string().min(1).max(500);

export const UNSUBSCRIBE_PREFIX = "/unsubscribe/";
export const accountRoutes = new Hono<AppEnv>();

accountRoutes.get("/forgot-password", (c) => c.html(<ForgotPasswordPage locale={resolveSiteLocale(c)} error={c.req.query("msg")} />));

accountRoutes.post("/forgot-password", async (c) => {
  const form = await parseForm(c, forgotSchema);
  if (!form) return c.html(<ForgotPasswordPage locale={resolveSiteLocale(c)} error="invalid_input" />, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "reset_email", keyHash: await saltedHash(form.email, salt) },
    { scope: "reset_ip", keyHash: await saltedHash(clientIp(c), salt) },
  ];
  if (await isThrottled(db, keys, now)) return c.html(<ForgotPasswordPage locale={resolveSiteLocale(c)} error="reset_locked" email={form.email} />, 429);
  await recordAttempts(db, keys, now);
  await authFor(c).api.requestPasswordReset({ body: { email: form.email }, headers: c.req.raw.headers, asResponse: true });
  // Same answer whether or not the email exists, so the form cannot be used to find accounts.
  return c.html(<ForgotPasswordPage locale={resolveSiteLocale(c)} error="ok_reset_sent" />);
});

accountRoutes.get("/reset-password", (c) => {
  const token = tokenQuery.safeParse(c.req.query("token"));
  if (!token.success) return redirectWithMessage(c, "/forgot-password", "token_invalid");
  return c.html(<ResetPasswordPage locale={resolveSiteLocale(c)} token={token.data} />);
});

accountRoutes.post("/reset-password", async (c) => {
  const form = await parseForm(c, resetSchema);
  if (!form) return redirectWithMessage(c, "/forgot-password", "token_invalid");
  const response = await authFor(c).api.resetPassword({
    body: { newPassword: form.password, token: form.token },
    headers: c.req.raw.headers,
    asResponse: true,
  });
  if (!response.ok) return c.html(<ResetPasswordPage locale={resolveSiteLocale(c)} token={form.token} error="token_invalid" />, 400);
  await sendEmailsSoon(c);
  return redirectWithMessage(c, "/login", "ok_password_reset");
});

/** Opening the link changes nothing, because mail scanners open every link; the button, or the one of the mail program, does. The token in the address is the permission. */
accountRoutes.on(["GET", "POST"], `${UNSUBSCRIBE_PREFIX}:token`, async (c) => {
  const isDone = c.req.method === "POST";
  if (isDone) await stopNews(c.get("db"), c.req.param("token"), c.get("now")());
  c.header("X-Robots-Tag", "noindex");
  c.header("Referrer-Policy", "no-referrer");
  return c.html(<UnsubscribePage locale={resolveSiteLocale(c)} action={c.req.path} isDone={isDone} />);
});

accountRoutes.get("/verify-email", async (c) => {
  const token = tokenQuery.safeParse(c.req.query("token"));
  if (!token.success) return redirectWithMessage(c, "/login", "token_invalid");
  const response = await authFor(c).api.verifyEmail({ query: { token: token.data }, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) return redirectWithMessage(c, "/login", "token_invalid");
  return redirectWithCookies(response, "/app/?msg=ok_email_verified");
});
