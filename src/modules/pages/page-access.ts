import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../env";
import { parseId } from "../../lib/http";
import { findMemberPage, type PageRow } from "./pages.repository";

export type PageEnv = AppEnv & { Variables: AppEnv["Variables"] & { page: PageRow } };

/** Loads :id for the signed-in member; anything else is a 404 so page existence never leaks. */
export const loadMemberPage = createMiddleware<PageEnv>(async (c, next) => {
  const id = parseId(c.req.param("id"));
  const page = id === null ? undefined : await findMemberPage(c.get("db"), c.get("user").id, id);
  if (!page) return c.notFound();
  c.set("page", page);
  await next();
});
