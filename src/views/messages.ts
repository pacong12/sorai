/** Messages on the server-rendered pages (sign-in help, check-in desk); the dashboard has its own catalogue. */
const MESSAGES: Record<string, string> = {
  ok_rsvp: "Terima kasih, konfirmasi Anda tersimpan.",
  ok_wish: "Terima kasih atas ucapannya.",
  invalid_input: "Periksa kembali isian Anda.",
  reset_locked: "Terlalu banyak permintaan atur ulang. Coba lagi dalam 1 jam.",
  token_invalid: "Link tidak valid atau sudah kedaluwarsa. Minta link baru.",
  ok_reset_sent: "Kalau email itu terdaftar, link atur ulang sudah dikirim. Periksa kotak masuk dan folder spam.",
  ok_password_reset: "Kata sandi sudah diganti. Silakan masuk.",
  ok_checked_in: "Tamu ditandai hadir.",
  ok_checkin_undone: "Check-in dibatalkan.",
  checkin_pin_wrong: "PIN salah.",
  checkin_locked: "Terlalu banyak percobaan PIN. Coba lagi 15 menit lagi.",
  checkin_guest_unknown: "Tamu tidak ditemukan.",
  pax_over_quota: "Jumlah orang melebihi kuota undangan Anda.",
  rate_limited: "Terlalu banyak ucapan. Coba lagi beberapa menit lagi.",
  closed: "Halaman ini sudah tidak menerima tanggapan.",
};

export function messageText(code: string): string | undefined {
  return MESSAGES[code];
}
