import type { Db } from "./db/client";
import type { Mailer } from "./email/mailer";

export type Bindings = {
  DB: D1Database;
  BASE_URL: string;
  BETTER_AUTH_SECRET: string;
  IP_HASH_SALT: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};

export type CurrentUser = { id: string; email: string; name: string; emailVerified: boolean };

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    db: Db;
    now: () => string;
    mailer: Mailer;
    user: CurrentUser;
  };
};
