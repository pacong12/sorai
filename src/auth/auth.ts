import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Context } from "hono";
import type { Db } from "../db/client";
import { account, session, user, verification } from "../db/schema";
import type { Mailer } from "../email/mailer";
import { resetPasswordMail, verifyEmailMail } from "../email/templates";
import type { AppEnv } from "../env";
import type { Locale } from "../i18n/locales";
import { resolveSiteLocale } from "../modules/marketing/site-locale";
import { queueEmail } from "../modules/notifications/notifications.repository";
import { configuredProviders, type SocialEnv } from "./social-providers";

const MIN_SECRET_BYTES = 32;
const SESSION_DAYS = 30;
const HOUR_SECONDS = 60 * 60;

// Sign in with Apple posts its callback from this origin (response_mode=form_post).
const APPLE_ORIGIN = "https://appleid.apple.com";

export function createAuth(db: Db, env: SocialEnv & { BASE_URL: string; BETTER_AUTH_SECRET: string }, mailer: Mailer, { locale, now }: { locale: Locale; now: string }) {
  const link = (path: string, token: string) => `${env.BASE_URL}${path}?token=${encodeURIComponent(token)}`;
  if (new TextEncoder().encode(env.BETTER_AUTH_SECRET).length < MIN_SECRET_BYTES) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 bytes");
  }
  return betterAuth({
    baseURL: env.BASE_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.BASE_URL, APPLE_ORIGIN],
    socialProviders: configuredProviders(env),
    // OAuth failures land on the SPA sign-in screen with ?error=<code>.
    onAPIError: { errorURL: `${env.BASE_URL}/app/login` },
    database: drizzleAdapter(db, { provider: "sqlite", schema: { user, session, account, verification } }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: HOUR_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => mailer(resetPasswordMail(user, locale, link("/reset-password", token))),
      onPasswordReset: async ({ user }) => {
        await queueEmail(db, { kind: "password", dedupeKey: `password:${user.id}:${now}`, userId: user.id }, now);
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: 24 * HOUR_SECONDS,
      sendVerificationEmail: ({ user, token }) => mailer(verifyEmailMail(user, locale, link("/verify-email", token))),
    },
    session: { expiresIn: SESSION_DAYS * 24 * 60 * 60 },
    user: {
      additionalFields: {
        platformRole: { type: "string", defaultValue: "customer", input: false },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

export const authFor = (c: Context<AppEnv>) => createAuth(c.get("db"), c.env, c.get("mailer"), { locale: resolveSiteLocale(c), now: c.get("now")() });
