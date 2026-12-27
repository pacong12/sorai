import { Hono } from "hono";
import { MAP_SEARCH, MAP_TILES } from "../../domain/map-point";
import type { AppEnv } from "../../env";
import { STOCK_IMAGES } from "../stock/pexels";
import { videoOrigin } from "../videos/video-store";

const HAS_EXTENSION = /\.[a-z0-9]+$/i;

// React and its components set inline styles and inject <style> tags (toasts), unlike the server-rendered pages. The picture an owner saves is shown from memory (blob:), so is a recording before it is saved, and the HEIC reader starts its worker from there.
// The videos an owner uploads go to their storage directly.
const spaHeaders = (videos: string): Record<string, string> => ({
  "Content-Security-Policy":
    `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${MAP_TILES} ${STOCK_IMAGES}; font-src 'self'; media-src 'self' blob: ${videos}; connect-src 'self' ${MAP_SEARCH} ${videos}; worker-src 'self' blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
});

/** Serves the dashboard SPA: built files as-is, every other /app path falls back to index.html. */
export const spaRoutes = new Hono<AppEnv>();

spaRoutes.get("/app/*", async (c) => {
  if (!c.env.ASSETS) return c.notFound();
  const path = new URL(c.req.url).pathname;
  const target = HAS_EXTENSION.test(path) ? c.req.raw : new Request(new URL("/app/", c.req.url), c.req.raw);
  const asset = await c.env.ASSETS.fetch(target);
  const response = new Response(asset.body, asset);
  for (const [name, value] of Object.entries(spaHeaders(videoOrigin(c.env)))) response.headers.set(name, value);
  return response;
});
