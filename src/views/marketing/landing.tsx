import { brand } from "../../config/brand";
import { OCCASIONS, type PageKind } from "../../domain/occasions";
import type { PlanRow } from "../../modules/payments/payments.repository";
import { PricingTable, StartButtons } from "./pricing-table";
import { SiteShell } from "./site-shell";

const LANDING_SCRIPT = "/assets/landing.js";

const DESCRIPTION = "Buat undangan digital dan kartu ucapan, lalu kirim link personal ke setiap tamu lewat WhatsApp. Bayar sekali pakai QRIS.";

const STEPS = [
  ["Pilih momen", "Pernikahan, ulang tahun, aqiqah, Idulfitri, dan momen lain. Isi nama, acara, foto, dan musik."],
  ["Tambah penerima", "Ketik atau tempel daftar nama dan nomor WhatsApp. Setiap orang mendapat link dengan namanya sendiri."],
  ["Kirim dan pantau", "Kirim lewat WhatsApp, lalu lihat siapa yang sudah membuka, konfirmasi hadir, dan memberi ucapan."],
] as const;

const FEATURES = [
  ["Link personal", "Halaman menyapa setiap tamu dengan namanya."],
  ["RSVP dan ucapan", "Tamu konfirmasi kehadiran dan jumlah orang, lalu menulis ucapan."],
  ["Hitung mundur dan kalender", "Tamu menyimpan acara ke kalender HP dengan satu ketukan."],
  ["Foto dan musik", "Foto sampul, galeri, dan musik latar berlisensi."],
  ["Hadiah digital", "Nomor rekening dan e-wallet bisa disalin tamu."],
  ["QR check-in", "Penerima tamu memindai QR di pintu masuk dan melihat rekap kehadiran."],
] as const;

function occasionsOf(kind: PageKind): string[] {
  return Object.values(OCCASIONS)
    .filter((spec) => spec.kind === kind)
    .map((spec) => spec.label);
}

function OccasionList({ title, labels }: { title: string; labels: string[] }) {
  return (
    <div class="flex min-w-0 flex-col gap-3">
      <h3 class="font-semibold">{title}</h3>
      <ul class="flex flex-wrap gap-2">
        {labels.map((label) => (
          <li class="rounded-full border border-base-300 bg-base-100 px-3 py-1 text-sm">{label}</li>
        ))}
      </ul>
    </div>
  );
}

function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div class="flex flex-col gap-2">
      <h2 class="text-2xl font-semibold text-balance">{title}</h2>
      {subtitle && <p class="opacity-70">{subtitle}</p>}
    </div>
  );
}

export function LandingPage({ plans }: { plans: PlanRow[] }) {
  return (
    <SiteShell title={`${brand.name} · ${brand.tagline}`} description={DESCRIPTION} scripts={[LANDING_SCRIPT]}>
      <section class="relative isolate flex min-h-[28rem] flex-col items-center justify-center overflow-hidden rounded-box px-4 py-16 text-center">
        <canvas data-hero-canvas aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 size-full"></canvas>
        <div data-cover class="flex flex-col items-center gap-6">
          <h1 class="text-4xl font-semibold text-balance sm:text-5xl">{brand.tagline}</h1>
          <p class="max-w-2xl text-lg opacity-80">{DESCRIPTION}</p>
          <StartButtons />
        </div>
      </section>

      <section data-reveal class="flex flex-col gap-6">
        <Heading title="Untuk setiap momen" />
        <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-6">
          <OccasionList title="Undangan" labels={occasionsOf("invitation")} />
          <OccasionList title="Kartu ucapan" labels={occasionsOf("card")} />
        </div>
      </section>

      <section data-reveal class="flex flex-col gap-6">
        <Heading title="Cara kerja" />
        <ol class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-6">
          {STEPS.map(([title, text], index) => (
            <li class="flex min-w-0 flex-col gap-2">
              <span class="text-sm font-semibold text-primary tabular-nums">{index + 1}</span>
              <h3 class="font-semibold">{title}</h3>
              <p class="text-sm opacity-70">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section data-reveal class="flex flex-col gap-6">
        <Heading title="Fitur" />
        <dl class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-6">
          {FEATURES.map(([title, text]) => (
            <div class="flex min-w-0 flex-col gap-1">
              <dt class="font-semibold">{title}</dt>
              <dd class="text-sm opacity-70">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section data-reveal class="flex flex-col gap-6">
        <Heading title="Harga" subtitle="Mulai gratis. Bayar sekali per halaman saat butuh lebih." />
        <PricingTable plans={plans} />
        <a href="/harga" class="link link-primary self-start text-sm">
          Detail harga dan pertanyaan umum
        </a>
      </section>

      <section data-reveal class="flex flex-col items-center gap-4 text-center">
        <h2 class="text-2xl font-semibold">Siap mengabari orang terdekat?</h2>
        <StartButtons />
      </section>
    </SiteShell>
  );
}
