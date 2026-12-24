import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Db } from "../db/client";
import { account, session, user, verification } from "../db/schema";

const MIN_SECRET_BYTES = 32;
const SESSION_DAYS = 30;

export function createAuth(db: Db, env: { BASE_URL: string; BETTER_AUTH_SECRET: string }) {
  if (new TextEncoder().encode(env.BETTER_AUTH_SECRET).length < MIN_SECRET_BYTES) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 bytes");
  }
  return betterAuth({
    baseURL: env.BASE_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.BASE_URL],
    database: drizzleAdapter(db, { provider: "sqlite", schema: { user, session, account, verification } }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    session: { expiresIn: SESSION_DAYS * 24 * 60 * 60 },
    user: {
      additionalFields: {
        platformRole: { type: "string", defaultValue: "customer", input: false },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
