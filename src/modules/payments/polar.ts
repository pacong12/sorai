import { z } from "zod";
import type { PaidInvoice } from "../../domain/payment-outcome";
import type { Currency } from "../../domain/regions";
import { constantTimeEqual, hmacBase64 } from "../../lib/hmac";
import type { Fetcher } from "./nyecan";

const LIVE_API = "https://api.polar.sh";
const SANDBOX_API = "https://sandbox-api.polar.sh";
const API_VERSION = "2026-10";
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_SKEW_SECONDS = 300;
const SECRET_PREFIX = "whsec_";
const fixedPrice = (amount: number, currency: Currency) => ({ amount_type: "fixed", price_amount: amount, price_currency: currency.toLowerCase(), tax_behavior: "inclusive" });

export type PolarEnv = {
  POLAR_ACCESS_TOKEN?: string;
  POLAR_WEBHOOK_SECRET?: string;
  /** The one product every checkout is for; its price is set per checkout. */
  POLAR_PRODUCT_ID?: string;
  /** "on" uses Polar's sandbox, a separate account with its own token, secret and product. */
  POLAR_SANDBOX?: string;
};

const metadataSchema = z.object({ order_id: z.string() }).nullish().catch(null);

/** The parts of a Polar checkout we rely on. Amounts are in the smallest unit (won has no cents), currencies in lower case. */
const checkoutSchema = z.object({
  id: z.string().min(1),
  status: z.string(),
  url: z.url(),
  expires_at: z.string(),
  amount: z.number().int(),
  total_amount: z.number().int(),
  currency: z.string(),
  metadata: metadataSchema,
});
export type PolarCheckout = z.infer<typeof checkoutSchema>;

const orderSchema = z.object({ checkout_id: z.string().nullable(), status: z.string(), total_amount: z.number().int(), currency: z.string(), metadata: metadataSchema });

export type PolarOrder = { orderId: string; /** What the buyer pays, in the smallest unit of `currency`. */ total: number; currency: Exclude<Currency, "IDR">; /** The same bill in US cents. */ dollars: number; locale: string; successUrl: string; returnUrl: string };
type Answer = { ok: true; checkout: PolarCheckout } | { ok: false };

export type Polar = { createCheckout(order: PolarOrder): Promise<Answer>; getCheckout(id: string): Promise<Answer> };

/** null until the token, the webhook secret and the product are all there. */
export function polarFromEnv(env: PolarEnv, send: Fetcher = fetch): Polar | null {
  const token = env.POLAR_ACCESS_TOKEN?.trim();
  const productId = env.POLAR_PRODUCT_ID?.trim();
  if (!token || !productId || !env.POLAR_WEBHOOK_SECRET?.trim()) return null;
  const baseUrl = env.POLAR_SANDBOX === "on" ? SANDBOX_API : LIVE_API;

  async function ask(path: string, body?: unknown): Promise<Answer> {
    try {
      const res = await send(`${baseUrl}${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: { Authorization: `Bearer ${token}`, "Polar-Version": API_VERSION, "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        console.error("Polar refused", path, res.status, (await res.text()).slice(0, 500));
        return { ok: false };
      }
      const parsed = checkoutSchema.safeParse(await res.json());
      return parsed.success ? { ok: true, checkout: parsed.data } : { ok: false };
    } catch (error) {
      console.error("Polar did not answer", path, error);
      return { ok: false };
    }
  }

  return {
    getCheckout: (id) => ask(`/v1/checkouts/${encodeURIComponent(id)}`),
    createCheckout: ({ orderId, total, currency, dollars, locale, successUrl, returnUrl }) =>
      ask("/v1/checkouts/", {
        products: [productId],
        // The price on our site is the whole price: tax comes out of it, not on top.
        // Polar wants the currency of our account among the prices. Buyers cannot switch: `currency` decides.
        prices: { [productId]: [...(currency === "USD" ? [] : [fixedPrice(total, currency)]), fixedPrice(currency === "USD" ? total : dollars, "USD")] },
        currency: currency.toLowerCase(),
        allow_discount_codes: false,
        metadata: { order_id: orderId },
        locale,
        success_url: successUrl,
        return_url: returnUrl,
      }),
  };
}

export const polarPayment = ({ id, status, total_amount, currency, metadata }: PolarCheckout): PaidInvoice => ({
  id,
  externalId: metadata?.order_id ?? "",
  status: status === "succeeded" ? "PAID" : status.toUpperCase(),
  totalAmount: total_amount,
  currency: currency.toUpperCase(),
});

/** An order carries the id and the metadata of the checkout it came from. */
export function readPolarEvent(raw: string): { eventType: string; payment: PaidInvoice | null } | null {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  const event = z.object({ type: z.string(), data: z.unknown() }).safeParse(body);
  if (!event.success) return null;
  const { type: eventType, data } = event.data;
  const order = eventType === "order.paid" ? orderSchema.safeParse(data) : null;
  if (!order?.success) return { eventType, payment: null };
  const { checkout_id, status, total_amount, currency, metadata } = order.data;
  return { eventType, payment: { id: checkout_id ?? "", externalId: metadata?.order_id ?? "", status: status.toUpperCase(), totalAmount: total_amount, currency: currency.toUpperCase() } };
}

/** Standard Webhooks: the part after "whsec_" is the key in base64. null when it is not. */
export async function signPolarWebhook(secret: string, id: string, timestamp: string, rawBody: string): Promise<string | null> {
  try {
    const key = Uint8Array.from(atob(secret.trim().replace(SECRET_PREFIX, "")), (char) => char.charCodeAt(0));
    return await hmacBase64(key, `${id}.${timestamp}.${rawBody}`);
  } catch {
    return null;
  }
}

/** webhook-signature is "v1,<base64>"; there can be several, separated by spaces, while a secret is being replaced. */
export async function verifyPolarWebhook(secret: string | undefined, { id, timestamp, signature }: { id: string | undefined; timestamp: string | undefined; signature: string | undefined }, rawBody: string, nowIso: string): Promise<boolean> {
  if (!secret || !id || !signature || !timestamp || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(Date.parse(nowIso) / 1000 - Number(timestamp)) > MAX_SKEW_SECONDS) return false;
  const expected = await signPolarWebhook(secret, id, timestamp, rawBody);
  return expected !== null && signature.split(" ").some((part) => constantTimeEqual(`v1,${expected}`, part));
}
