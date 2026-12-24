import { createMiddleware } from "hono/factory";
import { isStaff, parsePlatformRole } from "../domain/platform-roles";
import type { AppEnv } from "../env";
import { authFor } from "./auth";

/** JSON twin of requireUser: answers 401 instead of redirecting to /login. */
export const requireApiUser = createMiddleware<AppEnv>(async (c, next) => {
  const result = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.json({ error: "unauthenticated" }, 401);
  const { id, email, name, emailVerified, platformRole } = result.user;
  c.set("user", { id, email, name, emailVerified, platformRole: parsePlatformRole(platformRole) });
  await next();
});

/** Staff-only endpoints answer 404 to everyone else, like other existence-hiding checks. */
export const requireStaff = createMiddleware<AppEnv>(async (c, next) => {
  if (!isStaff(c.get("user").platformRole)) return c.json({ error: "not_found" }, 404);
  await next();
});

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Hono's csrf() only inspects form posts; JSON writes get the same Origin check here. */
export const requireSameOrigin = createMiddleware<AppEnv>(async (c, next) => {
  if (!SAFE_METHODS.has(c.req.method) && c.req.header("origin") !== new URL(c.env.BASE_URL).origin) {
    return c.json({ error: "forbidden" }, 403);
  }
  await next();
});
