import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { paymentOutcome, type PaidInvoice } from "../../domain/payment-outcome";
import { sendEmailsSoon } from "../notifications/send-soon";
import { verifyWebhook } from "./nyecan";
import { eventSeen, findOrderByPublicId, recordPaymentEvent } from "./payments.repository";

const MAX_WEBHOOK_BYTES = 64 * 1024;

type Envelope = { event: string; eventId: string | null; invoice: PaidInvoice | null };

function readEnvelope(raw: string): Envelope | null {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;
  const { event, event_id: eventId, data } = body as { event?: unknown; event_id?: unknown; data?: unknown };
  if (typeof event !== "string") return null;
  const d = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  const invoice =
    typeof d.id === "string" && typeof d.external_id === "string" && typeof d.total_amount === "number"
      ? { id: d.id, externalId: d.external_id, status: String(d.status ?? ""), totalAmount: d.total_amount }
      : null;
  return { event, eventId: typeof eventId === "string" ? eventId : null, invoice };
}

export const webhookRoutes = new Hono<AppEnv>();

/**
 * Nyecan payment notifications. 401 = bad signature or stale timestamp; 200 = handled or deliberately ignored;
 * a thrown error becomes 500 so Nyecan retries. Only this path may change an order to paid.
 */
webhookRoutes.post("/nyecan", async (c) => {
  if (Number(c.req.header("content-length") ?? 0) > MAX_WEBHOOK_BYTES) return c.json({ error: "too_large" }, 413);
  const raw = await c.req.text();
  const now = c.get("now")();
  const valid = await verifyWebhook(c.env.NYECAN_WEBHOOK_SECRET, { timestamp: c.req.header("x-timestamp"), signature: c.req.header("x-signature") }, raw, now);
  if (!valid) return c.json({ error: "invalid_signature" }, 401);

  const envelope = readEnvelope(raw);
  if (!envelope) return c.json({ result: "ignored" });
  const eventId = c.req.header("x-event-id") ?? envelope.eventId;
  if (!eventId) return c.json({ result: "ignored" });
  const db = c.get("db");
  if (await eventSeen(db, eventId)) return c.json({ result: "duplicate" });

  const order = envelope.invoice ? await findOrderByPublicId(db, envelope.invoice.externalId) : undefined;
  const outcome = paymentOutcome(envelope.event, envelope.invoice, order);
  await recordPaymentEvent(
    db,
    { providerEventId: eventId, eventType: envelope.event, outcome, orderId: order?.id ?? null, payloadJson: raw, receivedAt: now },
    outcome === "fulfilled" ? order : undefined,
  );
  if (outcome === "fulfilled") await sendEmailsSoon(c);
  return c.json({ result: outcome });
});
