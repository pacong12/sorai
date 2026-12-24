const MESSAGES: Record<string, string> = {
  ok_saved: "Tersimpan.",
  ok_published: "Halaman sudah terbit.",
  ok_unpublished: "Halaman kembali menjadi draf.",
  ok_imported: "Penerima ditambahkan.",
  ok_rsvp: "Terima kasih, konfirmasi Anda tersimpan.",
  ok_wish: "Terima kasih atas ucapannya.",
  invalid_input: "Periksa kembali isian Anda.",
  invalid_credentials: "Email atau kata sandi salah.",
  email_taken: "Email sudah terdaftar.",
  login_locked: "Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.",
  register_locked: "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.",
  slug_invalid_format: "Alamat hanya boleh huruf kecil, angka, dan tanda hubung (3–40 karakter).",
  slug_reserved: "Alamat ini tidak bisa dipakai.",
  slug_taken: "Alamat ini sudah dipakai.",
  conflict: "Halaman diubah di tempat lain. Muat ulang lalu simpan lagi.",
  needs_person: "Tambahkan minimal satu orang.",
  needs_event: "Tambahkan minimal satu acara.",
  needs_sender: "Isi nama pengirim.",
  needs_message: "Isi pesan ucapan.",
  transition_denied: "Status halaman tidak bisa diubah dengan cara ini.",
  maps_url_invalid: "Link peta harus diawali https://",
  datetime_invalid: "Format waktu tidak valid.",
  import_partial: "Sebagian baris tidak bisa dibaca dan dilewati.",
  import_empty: "Tidak ada baris yang bisa ditambahkan.",
  recipient_limit: "Jumlah penerima melebihi batas paket halaman ini.",
  pax_over_quota: "Jumlah orang melebihi kuota undangan Anda.",
  rate_limited: "Terlalu banyak ucapan. Coba lagi beberapa menit lagi.",
  closed: "Halaman ini sudah tidak menerima tanggapan.",
};

export function messageText(code: string): string | undefined {
  return MESSAGES[code];
}
