import type { z } from "zod";
import { rememberChoice } from "@/lib/return-to";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; code: string };

/** `keepOn401` lets sign-in screens show their own error instead of being sent to /login. */
type ApiInit = { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; keepOn401?: boolean };

/** The request never got an answer. */
const OFFLINE = { ok: false, status: 0, code: "offline" } as const;

function errorCode(json: unknown): string {
  if (typeof json === "object" && json !== null && "error" in json && typeof json.error === "string") return json.error;
  return "unexpected";
}

/** Same-origin JSON call to /api/v1; responses are validated, a lost session sends the user to /login. */
export async function api<S extends z.ZodType>(path: string, schema: S, init: ApiInit = {}): Promise<ApiResult<z.infer<S>>> {
  const hasBody = init.body !== undefined;
  const response = await fetch(`/api/v1${path}`, {
    method: init.method ?? "GET",
    credentials: "same-origin",
    headers: hasBody ? { "Content-Type": "application/json" } : {},
    body: hasBody ? JSON.stringify(init.body) : null,
  }).catch(() => null);
  if (!response) return OFFLINE;
  if (response.status === 401 && !init.keepOn401) {
    rememberChoice();
    window.location.assign("/app/login");
  }
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) return { ok: false, status: response.status, code: errorCode(json) };
  const parsed = schema.safeParse(json);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, status: response.status, code: "unexpected" };
}

/** Multipart upload to /api/v1 (files); same session and error handling as api(). */
export async function apiUpload<S extends z.ZodType>(path: string, schema: S, form: FormData, method: "POST" | "PUT" = "POST"): Promise<ApiResult<z.infer<S>>> {
  const response = await fetch(`/api/v1${path}`, { method, credentials: "same-origin", body: form }).catch(() => null)
  if (!response) return OFFLINE
  if (response.status === 401) window.location.assign("/app/login")
  const json: unknown = await response.json().catch(() => null)
  if (!response.ok) return { ok: false, status: response.status, code: errorCode(json) }
  const parsed = schema.safeParse(json)
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, status: response.status, code: "unexpected" }
}
