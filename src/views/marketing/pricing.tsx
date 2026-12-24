import { brand } from "../../config/brand";
import type { PlanRow } from "../../modules/payments/payments.repository";
import { PricingTable, StartButtons } from "./pricing-table";
import { SiteShell } from "./site-shell";

const FAQ = [
  ["Bagaimana cara bayar?", "Lewat QRIS dari aplikasi bank atau e-wallet apa pun. Paket aktif otomatis setelah pembayaran diterima."],
  ["Apakah ini langganan?", "Tidak. Paket dibayar sekali untuk satu halaman."],
  ["Berapa lama halaman bisa dibuka?", "Selamanya. RSVP dan ucapan ditutup 1 tahun setelah acara terakhir untuk undangan, atau 90 hari setelah terbit untuk kartu."],
  ["Bisa naik paket belakangan?", "Bisa. Pilih paket di tab Paket halaman kapan saja; isi halaman tidak berubah."],
  ["Apa yang terjadi dengan data tamu?", "Nama, nomor WhatsApp, RSVP, dan ucapan dihapus 90 hari setelah halaman diarsipkan. Anda juga bisa menghapusnya lebih awal."],
] as const;

export function PricingPage({ plans }: { plans: PlanRow[] }) {
  return (
    <SiteShell title={`Harga · ${brand.name}`} description="Harga paket undangan digital dan kartu ucapan Sorai: mulai gratis, bayar sekali per halaman lewat QRIS.">
      <section class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">Harga</h1>
        <p class="opacity-70">Mulai gratis. Bayar sekali per halaman saat butuh lebih banyak penerima, foto, atau tanpa watermark.</p>
      </section>
      <PricingTable plans={plans} />
      <section class="flex flex-col gap-4">
        <h2 class="text-2xl font-semibold">Pertanyaan umum</h2>
        <dl class="flex flex-col gap-4">
          {FAQ.map(([question, answer]) => (
            <div class="flex flex-col gap-1">
              <dt class="font-semibold">{question}</dt>
              <dd class="opacity-70">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <StartButtons />
    </SiteShell>
  );
}
