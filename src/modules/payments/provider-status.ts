import type { PaidInvoice } from "../../domain/payment-outcome";
import type { Nyecan } from "./nyecan";
import { type Paddle, paddlePayment } from "./paddle";
import type { OrderRow } from "./payments.repository";

export type Gateways = { nyecan: Nyecan | null; paddle: Paddle | null };
export type ProviderAnswer = { payment: PaidInvoice; raw: unknown };

export const hasGateway = (order: Pick<OrderRow, "provider">, gateways: Gateways): boolean => gateways[order.provider] !== null;

/** What the order's own gateway says about it now; null when it does not answer. */
export async function askGateway(order: Pick<OrderRow, "provider" | "providerRef">, { nyecan, paddle }: Gateways): Promise<ProviderAnswer | null> {
  if (order.provider === "paddle") {
    const answer = await paddle?.getTransaction(order.providerRef);
    return answer?.ok ? { payment: paddlePayment(answer.transaction), raw: answer.transaction } : null;
  }
  const answer = await nyecan?.getInvoice(order.providerRef);
  if (!answer?.ok) return null;
  const { id, external_id, status, total_amount } = answer.invoice;
  return { payment: { id, externalId: external_id, status, totalAmount: total_amount, currency: "IDR" }, raw: answer.invoice };
}
