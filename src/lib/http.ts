import type { Context } from "hono";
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

/** Strict JSON body: wrong content type, malformed JSON or schema mismatch all return null. */
export async function parseJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S> | null> {
  if (!c.req.header("content-type")?.startsWith("application/json")) return null;
  try {
    const parsed = schema.safeParse(await c.req.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
