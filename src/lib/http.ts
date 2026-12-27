import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

export async function parseForm<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S> | null> {
  const body = await c.req.parseBody();
  const result = schema.safeParse(body);
  return result.success ? result.data : null;
}

/** Post/Redirect/Get with a message code the next page renders through <Flash>. */
export function redirectWithMessage(c: Context, path: string, code: string, hash = ""): Response {
  const separator = path.includes("?") ? "&" : "?";
  return c.redirect(`${path}${separator}msg=${encodeURIComponent(code)}${hash}`, 303);
}

/** Forwards the session cookies Better Auth set on its response. */
export function redirectWithCookies(from: Response, location: string): Response {
  const headers = new Headers({ Location: location });
  for (const cookie of from.headers.getSetCookie()) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export function parseId(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,12}$/.test(raw)) return null;
  return Number(raw);
}

/** The JSON body, or null when the content type is wrong or the JSON is malformed. */
export async function readJson(c: Context): Promise<unknown> {
  if (!c.req.header("content-type")?.startsWith("application/json")) return null;
  return c.req.json().catch(() => null);
}

/** Strict JSON body: wrong content type, malformed JSON or schema mismatch all return null. */
export async function parseJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S> | null> {
  const parsed = schema.safeParse(await readJson(c));
  return parsed.success ? parsed.data : null;
}

const ERROR_STATUS: Record<string, ContentfulStatusCode> = {
  invalid_input: 400,
  not_found: 404,
  conflict: 409,
  slug_taken: 409,
  discount_taken: 409,
  discount_locked: 429,
  photo_too_large: 413,
  music_too_large: 413,
  music_type: 415,
  invite_limit: 429,
  invite_invalid: 404,
  owner_only: 403,
  stock_limit: 429,
  domain_tries: 429,
  domain_taken: 409,
  domain_failed: 502,
  domain_unavailable: 503,
  stock_unavailable: 503,
  video_too_large: 413,
  video_tries: 429,
  video_unavailable: 503,
  payment_failed: 502,
  payment_pool_full: 503,
  payments_unavailable: 503,
};

/** JSON error with a message code the dashboard translates; rule violations without their own status answer 422. */
export function apiError(c: Context, code: string): Response {
  return c.json({ error: code }, ERROR_STATUS[code] ?? 422);
}

export const apiOk = (c: Context): Response => c.json({ ok: true });
