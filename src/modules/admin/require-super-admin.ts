import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../env";

/** Support admins can read every admin list; only a super admin changes roles, plans or templates. */
export const requireSuperAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get("user").platformRole !== "super_admin") return c.json({ error: "forbidden" }, 403);
  await next();
});
