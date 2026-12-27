import type { SocialEnv } from "./auth/social-providers";
import type { Db } from "./db/client";
import type { PlatformRole } from "./domain/platform-roles";
import type { ShareCard } from "./domain/share-card";
import type { Mailer } from "./email/mailer";
import type { Nyecan, NyecanEnv } from "./modules/payments/nyecan";
import type { Polar, PolarEnv } from "./modules/payments/polar";
import type { DomainEnv, Domains } from "./modules/domains/cloudflare-domains";
import type { Stock, StockEnv } from "./modules/stock/pexels";
import type { VideoEnv, VideoStore } from "./modules/videos/video-store";

export type Bindings = SocialEnv &
  NyecanEnv &
  PolarEnv &
  VideoEnv &
  StockEnv &
  DomainEnv & {
  DB: D1Database;
  /** Photos (pages) and the licensed music library. */
  MEDIA: R2Bucket;
  /** Static assets; absent in tests, where the SPA is not built. */
  ASSETS?: Fetcher;
  /** Draws the picture of a link preview; only on our own server, the rest shows the picture of the site. */
  SHARE_PICTURE?: (card: ShareCard) => Promise<Uint8Array>;
  /** Id of the running deploy; versions the asset URLs. */
  CF_VERSION_METADATA?: { id: string };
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
    /** null when Polar keys are not set: every bill is then in rupiah. */
    polar: Polar | null;
    /** null when the video storage is not set: only YouTube links then. */
    videos: VideoStore | null;
    /** null without a Pexels key: only their own photos then. */
    stock: Stock | null;
    /** null when Cloudflare is not set up for the domains of customers. */
    domains: Domains | null;
    user: CurrentUser;
    /** Set on the pages whose own style sheet the Content-Security-Policy lets through. */
    secureHeadersNonce?: string;
  };
};
