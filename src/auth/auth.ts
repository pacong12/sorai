import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Context } from "hono";
import type { Db } from "../db/client";
import { account, session, user, verification } from "../db/schema";
import type { Mailer } from "../email/mailer";
import { resetPasswordMail, verifyEmailMail } from "../email/templates";
import type { AppEnv } from "../env";

const MIN_SECRET_BYTES = 32;
const SESSION_DAYS = 30;
const HOUR_SECONDS = 60 * 60;

export function createAuth(db: Db, env: { BASE_URL: string; BETTER_AUTH_SECRET: string }, mailer: Mailer) {
  const link = (path: string, token: string) => `${env.BASE_URL}${path}?token=${encodeURIComponent(token)}`;
  if (new TextEncoder().encode(env.BETTER_AUTH_SECRET).length < MIN_SECRET_BYTES) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 bytes");
  }
  return betterAuth({
    baseURL: env.BASE_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.BASE_URL],
    database: drizzleAdapter(db, { provider: "sqlite", schema: { user, session, account, verification } }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: HOUR_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => mailer(resetPasswordMail(user, link("/reset-password", token))),
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: 24 * HOUR_SECONDS,
      sendVerificationEmail: ({ user, token }) => mailer(verifyEmailMail(user, link("/verify-email", token))),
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

export const authFor = (c: Context<AppEnv>) => createAuth(c.get("db"), c.env, c.get("mailer"));
