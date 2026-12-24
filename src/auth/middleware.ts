import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../env";
import { authFor } from "./auth";

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const result = await authFor(c).api.getSession({ headers: c.req.raw.headers });
  if (!result) return c.redirect("/login");
  const { id, email, name, emailVerified } = result.user;
  c.set("user", { id, email, name, emailVerified });
  await next();
});
