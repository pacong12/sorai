import type { SocialEnv } from "./auth/social-providers";
import type { Db } from "./db/client";
import type { PlatformRole } from "./domain/platform-roles";
import type { Mailer } from "./email/mailer";
import type { Nyecan, NyecanEnv } from "./modules/payments/nyecan";
import type { Paddle, PaddleEnv } from "./modules/payments/paddle";

export type Bindings = SocialEnv &
  NyecanEnv &
  PaddleEnv & {
  DB: D1Database;
  /** Photos (pages) and the licensed music library. */
  MEDIA: R2Bucket;
  /** Static assets; absent in tests, where the SPA is not built. */
  ASSETS?: Fetcher;
  /** Id of the running deploy; versions the asset URLs. */
  CF_VERSION_METADATA?: { id: string };
  /** "on" shows placeholder testimonials on the landing page; never set in production. */
  SAMPLE_TESTIMONIALS?: string;
  /** "on" lets search engines list the site; only set in production, so copies of it stay out of the results. */
  SEARCH_INDEXING?: string;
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
    /** null when Nyecan keys are not set: checkout is switched off. */
    payments: Nyecan | null;
    /** null when Paddle keys are not set: everyone then sees and pays rupiah. */
    paddle: Paddle | null;
    user: CurrentUser;
  };
};
