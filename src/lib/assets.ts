import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";

// One deploy per isolate, so this never changes between requests.
let deployId = "";
let origin = "";

export const rememberDeploy: MiddlewareHandler<AppEnv> = async (c, next) => {
  deployId = c.env.CF_VERSION_METADATA?.id ?? "";
  origin = new URL(c.env.BASE_URL).origin;
  await next();
};

/** Files in /assets are cached for a year (public/_headers); the deploy id in the URL makes a new deploy visible at once. */
export const assetUrl = (path: string): string => (deployId ? `${path}?v=${deployId}` : path);

/** Link previews only accept full addresses. */
export const absoluteUrl = (path: string): string => `${origin}${path}`;
