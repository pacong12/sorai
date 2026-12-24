import { Hono } from "hono";
import { z } from "zod";
import { authFor } from "../../auth/auth";
import { requireUser } from "../../auth/middleware";
import type { AppEnv } from "../../env";
import { parseForm, redirectWithCookies, redirectWithMessage } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { ForgotPasswordPage, ResetPasswordPage } from "../../views/auth-pages";
import { isThrottled, recordAttempts, type ThrottleKey } from "./auth-throttle";
import { clientIp } from "./auth.routes";

const forgotSchema = z.object({ email: z.email().trim().toLowerCase() });
const resetSchema = z.object({ token: z.string().min(1).max(200), password: z.string().min(8).max(200) });
const tokenQuery = z.string().min(1).max(500);

export const accountRoutes = new Hono<AppEnv>();

accountRoutes.get("/forgot-password", (c) => c.html(<ForgotPasswordPage error={c.req.query("msg")} />));

accountRoutes.post("/forgot-password", async (c) => {
  const form = await parseForm(c, forgotSchema);
  if (!form) return c.html(<ForgotPasswordPage error="invalid_input" />, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "reset_email", keyHash: await saltedHash(form.email, salt) },
    { scope: "reset_ip", keyHash: await saltedHash(clientIp(c), salt) },
  ];
  if (await isThrottled(db, keys, now)) return c.html(<ForgotPasswordPage error="reset_locked" email={form.email} />, 429);
  await recordAttempts(db, keys, now);
  await authFor(c).api.requestPasswordReset({ body: { email: form.email }, headers: c.req.raw.headers, asResponse: true });
  // Same answer whether or not the email exists, so the form cannot be used to find accounts.
  return c.html(<ForgotPasswordPage error="ok_reset_sent" />);
});

accountRoutes.get("/reset-password", (c) => {
  const token = tokenQuery.safeParse(c.req.query("token"));
  if (!token.success) return redirectWithMessage(c, "/forgot-password", "token_invalid");
  return c.html(<ResetPasswordPage token={token.data} />);
});

accountRoutes.post("/reset-password", async (c) => {
  const form = await parseForm(c, resetSchema);
  if (!form) return redirectWithMessage(c, "/forgot-password", "token_invalid");
  const response = await authFor(c).api.resetPassword({
    body: { newPassword: form.password, token: form.token },
    headers: c.req.raw.headers,
    asResponse: true,
  });
  if (!response.ok) return c.html(<ResetPasswordPage token={form.token} error="token_invalid" />, 400);
  return redirectWithMessage(c, "/login", "ok_password_reset");
});

accountRoutes.get("/verify-email", async (c) => {
  const token = tokenQuery.safeParse(c.req.query("token"));
  if (!token.success) return redirectWithMessage(c, "/login", "token_invalid");
  const response = await authFor(c).api.verifyEmail({ query: { token: token.data }, headers: c.req.raw.headers, asResponse: true });
  if (!response.ok) return redirectWithMessage(c, "/login", "token_invalid");
  return redirectWithCookies(response, "/dashboard?msg=ok_email_verified");
});

accountRoutes.post("/verify-email/resend", requireUser, async (c) => {
  const user = c.get("user");
  if (user.emailVerified) return redirectWithMessage(c, "/dashboard", "ok_email_verified");
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "verify_user", keyHash: await saltedHash(user.id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return redirectWithMessage(c, "/dashboard", "verify_locked");
  await recordAttempts(db, keys, now);
  await authFor(c).api.sendVerificationEmail({ body: { email: user.email }, headers: c.req.raw.headers, asResponse: true });
  return redirectWithMessage(c, "/dashboard", "ok_verification_sent");
});
