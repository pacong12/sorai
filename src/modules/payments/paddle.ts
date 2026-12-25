import { z } from "zod";
import type { PaidInvoice } from "../../domain/payment-outcome";
import { constantTimeEqual, hmacHex } from "../../lib/hmac";
import type { Fetcher } from "./nyecan";
import { paddleSender } from "./paddle-senders";

const LIVE_API = "https://api.paddle.com";
const SANDBOX_API = "https://sandbox-api.paddle.com";
const API_VERSION = "1";
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_SKEW_SECONDS = 300;

export type PaddleEnv = {
  PADDLE_API_KEY?: string;
  /** Public by design: the payment page hands it to Paddle.js. Starts with "test_" for the sandbox. */
  PADDLE_CLIENT_TOKEN?: string;
  PADDLE_WEBHOOK_SECRET?: string;
};

/** The parts of a Paddle transaction we rely on. Amounts are strings in the smallest unit. */
const transactionSchema = z.object({
  id: z.string().startsWith("txn_"),
  status: z.string(),
  currency_code: z.string(),
  custom_data: z.object({ order_id: z.string() }).nullish().catch(null),
  details: z.object({ totals: z.object({ total: z.string().regex(/^\d+$/) }) }),
});
export type PaddleTransaction = z.infer<typeof transactionSchema>;

export type PaddleOrder = { orderId: string; lines: readonly { name: string; quantity: number; unitCents: number }[] };
type Answer = { ok: true; transaction: PaddleTransaction } | { ok: false };

export type Paddle = {
  clientToken: string;
  isSandbox: boolean;
  createTransaction(order: PaddleOrder): Promise<Answer>;
  getTransaction(id: string): Promise<Answer>;
  /** Whether a webhook was sent from one of Paddle's own addresses. */
  checkSender(address: string | undefined): ReturnType<typeof paddleSender>;
};

export const isSandboxToken = (token: string): boolean => token.startsWith("test_");

/** null until all three keys are there: prices then stay in rupiah for everyone. */
export function paddleFromEnv(env: PaddleEnv, send: Fetcher = fetch): Paddle | null {
  const key = env.PADDLE_API_KEY?.trim();
  const clientToken = env.PADDLE_CLIENT_TOKEN?.trim();
  if (!key || !clientToken || !env.PADDLE_WEBHOOK_SECRET?.trim()) return null;
  const isSandbox = isSandboxToken(clientToken);
  const baseUrl = isSandbox ? SANDBOX_API : LIVE_API;

  async function ask(path: string, body?: unknown): Promise<Answer> {
    try {
      const res = await send(`${baseUrl}${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: { Authorization: `Bearer ${key}`, "Paddle-Version": API_VERSION, "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        console.error("Paddle refused", path, res.status, (await res.text()).slice(0, 500));
        return { ok: false };
      }
      const parsed = z.object({ data: transactionSchema }).safeParse(await res.json());
      return parsed.success ? { ok: true, transaction: parsed.data.data } : { ok: false };
    } catch (error) {
      console.error("Paddle did not answer", path, error);
      return { ok: false };
    }
  }

  return {
    clientToken,
    isSandbox,
    checkSender: (address) => paddleSender(address, baseUrl, send),
    getTransaction: (id) => ask(`/transactions/${encodeURIComponent(id)}`),
    createTransaction: ({ orderId, lines }) =>
      ask("/transactions", {
        currency_code: "USD",
        collection_mode: "automatic",
        custom_data: { order_id: orderId },
        items: lines.map(({ name, quantity, unitCents }) => ({
          quantity,
          price: {
            name,
            description: name,
            billing_cycle: null,
            // The price on our site is the whole price: tax comes out of it, not on top.
            tax_mode: "internal",
            unit_price: { amount: String(unitCents), currency_code: "USD" },
            quantity: { minimum: quantity, maximum: quantity },
            product: { name, tax_category: "saas" },
          },
        })),
      }),
  };
}

/** Only a completed transaction counts; "paid" is still being processed. */
export const paddlePayment = ({ id, status, currency_code, custom_data, details }: PaddleTransaction): PaidInvoice => ({
  id,
  externalId: custom_data?.order_id ?? "",
  status: status === "completed" ? "PAID" : status.toUpperCase(),
  totalAmount: Number(details.totals.total),
  currency: currency_code,
});

const eventSchema = z.object({ event_id: z.string().min(1), event_type: z.string(), data: z.unknown() });

export function readPaddleEvent(raw: string): { eventId: string; eventType: string; transaction: PaddleTransaction | null } | null {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  const event = eventSchema.safeParse(body);
  if (!event.success) return null;
  const { event_id: eventId, event_type: eventType, data } = event.data;
  const transaction = eventType.startsWith("transaction.") ? transactionSchema.safeParse(data) : null;
  return { eventId, eventType, transaction: transaction?.success ? transaction.data : null };
}

export const signPaddleWebhook = (secret: string, timestamp: string, rawBody: string) => hmacHex(secret, `${timestamp}:${rawBody}`);

/** Header "ts=…;h1=…"; while a secret is being replaced there can be several h1. */
export async function verifyPaddleWebhook(secret: string | undefined, header: string | undefined, rawBody: string, nowIso: string): Promise<boolean> {
  const parts = (header ?? "").split(";").map((part) => part.split("=", 2));
  const timestamp = parts.find(([name]) => name === "ts")?.[1];
  if (!secret || !timestamp || !/^\d{1,12}$/.test(timestamp)) return false;
  if (Math.abs(Date.parse(nowIso) / 1000 - Number(timestamp)) > MAX_SKEW_SECONDS) return false;
  const expected = await signPaddleWebhook(secret, timestamp, rawBody);
  return parts.some(([name, value]) => name === "h1" && constantTimeEqual(expected, value ?? ""));
}
