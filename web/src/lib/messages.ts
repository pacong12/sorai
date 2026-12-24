const MESSAGES: Record<string, string> = {
  ok_email_verified: "Email Anda sudah dikonfirmasi.",
  ok_verification_sent: "Link konfirmasi sudah dikirim ke email Anda.",
  ok_password_changed: "Kata sandi sudah diganti. Sesi di perangkat lain sudah keluar.",
  invalid_input: "Periksa kembali isian Anda.",
  invalid_credentials: "Kata sandi saat ini salah.",
  login_locked: "Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.",
  verify_locked: "Link konfirmasi sudah dikirim beberapa kali. Coba lagi dalam 1 jam.",
  already_verified: "Email Anda sudah dikonfirmasi.",
  slug_invalid_format: "Alamat hanya boleh huruf kecil, angka, dan tanda hubung (3–40 karakter).",
  slug_reserved: "Alamat ini tidak bisa dipakai.",
  slug_taken: "Alamat ini sudah dipakai.",
  login_failed: "Email atau kata sandi salah.",
  email_taken: "Email sudah terdaftar. Silakan masuk.",
  register_locked: "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.",
  password_mismatch: "Konfirmasi kata sandi tidak sama.",
  ok_password_reset: "Kata sandi sudah diganti. Silakan masuk.",
  token_invalid: "Link tidak valid atau sudah kedaluwarsa. Minta link baru.",
  social_failed: "Masuk dengan Google atau Apple gagal. Coba lagi atau pakai email.",
  account_not_linked: "Email ini sudah terdaftar dengan kata sandi tetapi belum dikonfirmasi. Masuk dengan kata sandi, konfirmasi email Anda, lalu coba lagi.",
  unexpected: "Terjadi kesalahan. Coba lagi.",
};

export const messageText = (code: string) => MESSAGES[code] ?? MESSAGES.unexpected ?? code;
