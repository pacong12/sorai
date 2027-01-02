import { type BillLine, receiptNumber } from "../../domain/billing";
import type { CsvValue } from "../../domain/csv";
import { moneyValue } from "../../domain/money";
import { wibTime } from "../../domain/wib";
import type { listPaidOrders } from "../payments/payments.repository";

type PaidOrder = Awaited<ReturnType<typeof listPaidOrders>>[number];

const HEADER = ["Nomor urut", "Nomor nota", "Nomor pesanan", "Tanggal bayar (WIB)", "Status", "Pembeli", "Email", "Halaman", "Isi", "Harga", "Kode unik", "Total", "Mata uang", "Penyedia", "Referensi penyedia"];
const ITEM_NAMES: Record<BillLine["code"], string> = { minimum: "Tambahan minimum", discount: "Diskon", invitation: "Undangan", card: "Kartu ucapan", photo: "Foto", video: "Unggah video", music: "Musik", theme: "Tema premium", theme3d: "Tambahan tema 3D", recipients: "Lebih dari 300 penerima", checkin: "Check-in tamu", album: "Album foto tamu", domain: "Domain sendiri", bundle: "Paket Lengkap", unbranded: "Kartu tanpa nama Wrenletters", credit: "Sudah dibayar sebelumnya" };
const STATUS_NAMES: Partial<Record<PaidOrder["order"]["status"], string>> = { paid: "Lunas", refunded: "Dikembalikan" };

export const itemsText = (items: readonly BillLine[]) => items.map(({ code, quantity }) => `${ITEM_NAMES[code]}${quantity > 1 ? ` ${quantity}` : ""}`).join("; ");

/** T-088: one row for every payment that arrived. Dollars are written in dollars, not cents, and so is other money. */
export function paymentRows(paid: readonly PaidOrder[]): CsvValue[][] {
  const rows = paid.map(({ order, planName, buyerName, buyerEmail, pageSlug }): CsvValue[] => {
    const money = (amount: number) => moneyValue(amount, order.currency);
    const items = order.items.length === 0 ? `Paket ${planName}` : itemsText(order.items);
    return [order.invoiceNumber, receiptNumber(order.publicId), order.publicId, order.paidAt ? wibTime(order.paidAt) : "", STATUS_NAMES[order.status] ?? order.status, buyerName, buyerEmail, pageSlug ? `/u/${pageSlug}` : "", items, money(order.amount), money(order.totalAmount - order.amount), money(order.totalAmount), order.currency, order.provider === "nyecan" ? "Nyecan (QRIS)" : "Polar", order.providerRef];
  });
  return [HEADER, ...rows];
}
