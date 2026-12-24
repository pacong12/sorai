import type { SocialEnv } from "./auth/social-providers";
import type { Db } from "./db/client";
import type { PlatformRole } from "./domain/platform-roles";
import type { Mailer } from "./email/mailer";

export type Bindings = SocialEnv & {
  DB: D1Database;
  /** Photos (pages) and the licensed music library. */
  MEDIA: R2Bucket;
  /** Static assets; absent in tests, where the SPA is not built. */
  ASSETS?: Fetcher;
  BASE_URL: string;
  BETTER_AUTH_SECRET: string;
  IP_HASH_SALT: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};

export type CurrentUser = { id: string; email: string; name: string; emailVerified: boolean; platformRole: PlatformRole };

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    db: Db;
    now: () => string;
    mailer: Mailer;
    user: CurrentUser;
  };
};
