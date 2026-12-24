import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";
import { parsePlatformRole } from "../domain/platform-roles";
import { authFor } from "./auth";

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const result = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.redirect("/app/login");
  const { id, email, name, emailVerified, platformRole } = result.user;
  c.set("user", { id, email, name, emailVerified, platformRole: parsePlatformRole(platformRole) });
  await next();
});
