import type { Context, MiddlewareHandler } from "hono";
import { createDb } from "../../db/client";
import { guestCode } from "../../domain/guest-link";
import { isPubliclyVisible } from "../../domain/page-rules";
import type { AppEnv } from "../../env";
import { domainPaid } from "../payments/billing.repository";
import { findPageByHostname } from "./domains.repository";

/** Set by our own server from the address the visitor asked for (src/server/server.ts); whatever a visitor sends under this name is dropped there. */
export const PAGE_HOST_HEADER = "x-page-host";
const STORED_FILE = /^\/(media|music|voice|album|asset|video)\/[^/]+$/;

/** Where a path on the owner's domain is found on ours; null = not part of this page. */
export function pathOnPage(path: string, slug: string): string | null {
  if (path === "/") return `/u/${slug}`;
  if (path === "/photos") return `/photos/${slug}`;
  if (STORED_FILE.test(path)) return path;
  if ([`/u/${slug}`, `/photos/${slug}`, `/share/${slug}`, `/c/${slug}`].some((own) => path === own || path.startsWith(`${own}/`))) return path;
  const [segment = "", ...more] = path.slice(1).split("/");
  return more.length === 0 && guestCode(segment) ? `/u/${slug}/${segment}` : null;
}

type Dispatch = (request: Request, env: AppEnv["Bindings"], context?: ExecutionContext) => Response | Promise<Response>;

const contextOf = (c: Context<AppEnv>): ExecutionContext | undefined => {
  try {
    return c.executionCtx as ExecutionContext;
  } catch {
    return undefined;
  }
};

/** T-119: one page of ours under the domain of its owner. Accounts, payments and other pages stay on our own address. */
export const servePageDomain =
  (dispatch: Dispatch): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    const host = c.req.header(PAGE_HOST_HEADER);
    if (!host) return next();
    const db = createDb(c.env.DB);
    const page = await findPageByHostname(db, host);
    const { pathname, search } = new URL(c.req.url);
    const path = page && isPubliclyVisible(page.status) && (await domainPaid(db, page)) ? pathOnPage(pathname, page.slug) : null;
    if (!path) return c.redirect(new URL(pathname === "/" ? "/" : pathname + search, c.env.BASE_URL).toString(), 302);
    const headers = new Headers(c.req.raw.headers);
    headers.delete(PAGE_HOST_HEADER);
    // The check on forms knows only our own address; here the same page is at home under another.
    if (headers.get("origin") === `https://${host}`) headers.set("origin", new URL(c.env.BASE_URL).origin);
    const answer = await dispatch(new Request(new URL(path + search, c.env.BASE_URL), new Request(c.req.raw, { headers })), c.env, contextOf(c));
    const response = new Response(answer.body, answer);
    // Whether the rest of their domain has https is for its owner to say.
    response.headers.delete("strict-transport-security");
    return response;
  };
