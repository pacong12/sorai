import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";
import { createAuth } from "./auth";

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const auth = createAuth(c.get("db"), c.env);
  const result = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.redirect("/login");
  c.set("user", { id: result.user.id, email: result.user.email, name: result.user.name });
  await next();
});
