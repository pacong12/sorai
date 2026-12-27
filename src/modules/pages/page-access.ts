import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../env";
import { apiError, parseId } from "../../lib/http";
import { findMembership, type MemberRole, type PageRow } from "./pages.repository";

export type PageEnv = AppEnv & { Variables: AppEnv["Variables"] & { page: PageRow; role: MemberRole } };

/** Loads :id for the signed-in member; anything else is a 404 so page existence never leaks. */
export const loadMemberPage = createMiddleware<PageEnv>(async (c, next) => {
  const id = parseId(c.req.param("id"));
  const found = id === null ? undefined : await findMembership(c.get("db"), c.get("user").id, id);
  if (!found) return c.notFound();
  c.set("page", found.page);
  c.set("role", found.role);
  await next();
});

/** T-114: money, publishing and deleting stay with the owner. */
export const ownerOnly = createMiddleware<PageEnv>(async (c, next) => {
  if (c.get("role") !== "owner") return apiError(c, "owner_only");
  await next();
});
