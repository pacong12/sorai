export type PaidInvoice = { id: string; externalId: string; status: string; totalAmount: number; currency: string };
export type OrderForPayment = { providerRef: string; totalAmount: number; currency: string; status: string };
export type PaymentOutcome = "fulfilled" | "ignored" | "mismatch";

/**
 * F-20: an order is paid only when our own invoice is paid, at the exact amount and in the currency we billed.
 * An expired order that was paid anyway is still fulfilled: the money has arrived.
 */
export function paymentOutcome(isPaymentEvent: boolean, invoice: PaidInvoice | null, order: OrderForPayment | undefined): PaymentOutcome {
  if (!isPaymentEvent || !invoice) return "ignored";
  if (!order || order.providerRef !== invoice.id || order.totalAmount !== invoice.totalAmount || order.currency !== invoice.currency) return "mismatch";
  if (invoice.status !== "PAID" || order.status === "paid" || order.status === "refunded") return "ignored";
  return "fulfilled";
}
