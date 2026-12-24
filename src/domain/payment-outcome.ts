export type PaidInvoice = { id: string; externalId: string; status: string; totalAmount: number };
export type OrderForPayment = { providerRef: string; totalIdr: number; status: string };
export type PaymentOutcome = "fulfilled" | "ignored" | "mismatch";

/**
 * F-20: an order is paid only when the event is invoice.paid for our invoice, at the exact amount we billed.
 * An expired order that was paid anyway is still fulfilled: the money has arrived.
 */
export function paymentOutcome(event: string, invoice: PaidInvoice | null, order: OrderForPayment | undefined): PaymentOutcome {
  if (event !== "invoice.paid" || !invoice) return "ignored";
  if (!order || order.providerRef !== invoice.id || order.totalIdr !== invoice.totalAmount) return "mismatch";
  if (invoice.status !== "PAID" || order.status === "paid" || order.status === "refunded") return "ignored";
  return "fulfilled";
}

const RUPIAH = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatRupiah(amount: number): string {
  return RUPIAH.format(amount);
}
