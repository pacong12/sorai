const DEFAULT_BASE_URL = "https://pay.nyecan.store";
const MAX_SKEW_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 20_000;
export const NYECAN_MIN_AMOUNT = 1_000;
export const NYECAN_MAX_AMOUNT = 99_999_000;

export type NyecanInvoice = {
  id: string;
  external_id: string;
  status: "PENDING" | "PAID" | "EXPIRED";
  total_amount: number;
  checkout_url: string;
  expires_at: string;
};

export type NyecanEnv = { NYECAN_API_KEY?: string; NYECAN_WEBHOOK_SECRET?: string; NYECAN_BASE_URL?: string };

export type InvoiceRequest = { externalId: string; amount: number; expiresInMinutes: number; returnUrl: string; description: string };

/** pool_full: Nyecan has no free unique code for this amount right now; the buyer can retry shortly. */
export type InvoiceError = "pool_full" | "gateway_error";

export type Nyecan = {
  createInvoice(input: InvoiceRequest): Promise<{ ok: true; invoice: NyecanInvoice } | { ok: false; error: InvoiceError }>;
  /** Status straight from Nyecan, for an admin when a webhook never arrived. */
  getInvoice(id: string): Promise<{ ok: true; invoice: NyecanInvoice } | { ok: false; error: "gateway_error" }>;
};

function isInvoice(value: unknown): value is NyecanInvoice {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.external_id === "string" &&
    typeof v.total_amount === "number" &&
    typeof v.checkout_url === "string" &&
    v.checkout_url.startsWith("https://") &&
    typeof v.expires_at === "string"
  );
}

async function errorCode(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (typeof body === "object" && body !== null && "error" in body) {
      const error = (body as { error?: { code?: unknown } }).error;
      return typeof error?.code === "string" ? error.code : "";
    }
  } catch {
    // Not JSON: treated as a generic gateway error below.
  }
  return "";
}

/** null when the API key or webhook secret is missing: checkout is then switched off. */
export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export function nyecanFromEnv(env: NyecanEnv, send: Fetcher = fetch): Nyecan | null {
  const key = env.NYECAN_API_KEY?.trim();
  if (!key || !env.NYECAN_WEBHOOK_SECRET?.trim()) return null;
  const baseUrl = (env.NYECAN_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, "");
  const headers = { Authorization: `Bearer ${key}`, Accept: "application/json" };
  return {
    async getInvoice(id) {
      try {
        const res = await send(`${baseUrl}/api/v1/invoices/${encodeURIComponent(id)}`, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        const body: unknown = res.ok ? await res.json() : null;
        return isInvoice(body) ? { ok: true, invoice: body } : { ok: false, error: "gateway_error" };
      } catch {
        return { ok: false, error: "gateway_error" };
      }
    },
    async createInvoice(input) {
      let res: Response;
      try {
        res = await send(`${baseUrl}/api/v1/invoices`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: input.amount,
            external_id: input.externalId,
            expires_in_minutes: input.expiresInMinutes,
            return_url: input.returnUrl,
            description: input.description.slice(0, 200),
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch {
        return { ok: false, error: "gateway_error" };
      }
      if (!res.ok) {
        const code = await errorCode(res);
        return { ok: false, error: code === "POOL_EXHAUSTED" || code === "POOL_DISABLED" ? "pool_full" : "gateway_error" };
      }
      const body: unknown = await res.json().catch(() => null);
      return isInvoice(body) ? { ok: true, invoice: body } : { ok: false, error: "gateway_error" };
    },
  };
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function signWebhook(secret: string, timestamp: string, rawBody: string): Promise<string> {
  return hmacHex(secret, `${timestamp}.${rawBody}`);
}

/** Signature over the exact bytes received; a timestamp more than 5 minutes off is a replay. */
export async function verifyWebhook(
  secret: string | undefined,
  headers: { timestamp: string | undefined; signature: string | undefined },
  rawBody: string,
  nowIso: string,
): Promise<boolean> {
  const { timestamp, signature } = headers;
  if (!secret || !timestamp || !signature || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(Date.parse(nowIso) / 1000 - Number(timestamp)) > MAX_SKEW_SECONDS) return false;
  return constantTimeEqual(await signWebhook(secret, timestamp, rawBody), signature.toLowerCase());
}
