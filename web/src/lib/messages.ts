import { hasMessage, messageText as customerMessage } from "@/lib/i18n"

/** Codes only staff can meet. The admin screens are internal and stay in Indonesian. */
const ADMIN_MESSAGES: Record<string, string> = {
  forbidden: "Hanya super admin yang boleh melakukan ini.",
  own_role: "Anda tidak bisa mengubah role akun sendiri.",
  music_too_large: "File musik maksimal 10 MB.",
  music_type: "File musik harus MP3.",
  free_plan_locked: "Paket gratis harus tetap Rp0 dan aktif.",
  price_out_of_range: "Harga paket berbayar harus antara Rp1.000 dan Rp99.999.000.",
  occasion_kind: "Momen harus sesuai jenis template (undangan atau kartu).",
  occasion_uncovered: "Setiap momen harus punya minimal satu template aktif.",
}

export const messageText = (code: string) => (hasMessage(code) ? customerMessage(code) : (ADMIN_MESSAGES[code] ?? customerMessage(code)))
