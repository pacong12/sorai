import type { Context } from "hono";
import type { AppEnv } from "../env";

const EDGE_TTL_S = 60;

/** The Workers cache; absent when tests run outside the Workers runtime. */
const edgeCache = (): Cache | undefined => (typeof caches === "undefined" ? undefined : (caches as CacheStorage & { default?: Cache }).default);

/**
 * Keeps the HTML of a page that is the same for every visitor at the edge for a minute, which skips
 * the database and the render. `variant` must hold everything the HTML depends on besides the path.
 * Only the HTML is stored: headers such as Set-Cookie belong to one visitor.
 */
export async function edgeCachedHtml(c: Context<AppEnv>, variant: string, render: () => Promise<string>): Promise<string> {
  const cache = edgeCache();
  if (!cache) return render();
  const key = new URL(c.req.path, c.env.BASE_URL);
  key.searchParams.set("variant", variant);
  key.searchParams.set("deploy", c.env.CF_VERSION_METADATA?.id ?? "");
  const hit = await cache.match(key.toString());
  if (hit) return hit.text();
  const html = await render();
  const stored = new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": `public, max-age=${EDGE_TTL_S}` } });
  c.executionCtx.waitUntil(cache.put(key.toString(), stored));
  return html;
}
