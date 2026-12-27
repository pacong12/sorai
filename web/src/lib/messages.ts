import { hasMessage, messageText as customerMessage } from "@/lib/i18n"

/** Codes only staff can meet. The admin screens are internal and stay in Indonesian. */
const ADMIN_MESSAGES: Record<string, string> = {
  ok_suspended: "Halaman ditangguhkan.",
  ok_restored: "Halaman dipulihkan sebagai draf.",
  ok_role: "Role diubah.",
  ok_track_added: "Lagu ditambahkan.",
  ok_track_on: "Lagu diaktifkan.",
  ok_track_off: "Lagu dinonaktifkan.",
  forbidden: "Hanya super admin yang boleh melakukan ini.",
  own_role: "Anda tidak bisa mengubah role akun sendiri.",
  music_too_large: "File musik maksimal 10 MB.",
  music_type: "File musik harus MP3.",
  price_out_of_range: "Harga harus Rp0 atau antara Rp1.000 dan Rp400.000.",
  discount_period: "Hari terakhir tidak boleh sebelum hari pertama.",
  sale_too_long: "Promo untuk semua orang paling lama 60 hari, supaya harga coretnya tetap jujur.",
  partner_public: "Kode mitra tidak bisa jadi promo untuk semua orang.",
  partner_missing: "Isi nama mitranya dulu untuk memberi komisi.",
  ok_paid_out: "Komisi dicatat sebagai pengeluaran.",
  discount_taken: "Kode ini sudah ada. Pakai kode lain.",
  discount_used: "Kode ini sudah pernah dipakai. Nonaktifkan saja.",
  ok_template_added: "Template ditambahkan.",
  template_in_use: "Template ini masih dipakai halaman pelanggan. Nonaktifkan saja agar tidak bisa dipilih lagi.",
  occasion_kind: "Momen harus sesuai jenis template (undangan atau kartu).",
  free_template_needed: "Undangan dan kartu masing-masing harus punya minimal satu template gratis yang aktif.",
}

export const messageText = (code: string) => (hasMessage(code) ? customerMessage(code) : (ADMIN_MESSAGES[code] ?? customerMessage(code)))
