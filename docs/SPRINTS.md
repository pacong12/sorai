# Rencana Sprint

Setiap sprint punya satu ID tugas (`T-NNN`) = satu branch `feat/T-NNN-<slug>` + satu PR, mengikuti aturan `pr-hygiene` di `CONTRIBUTING.md`. PR berikutnya ditumpuk di atas PR sebelumnya; GitHub memindahkan base ke `main` setelah PR sebelumnya di-merge.

Urutan mengikuti prioritas peluncuran Idulfitri 2027 (PRD §3): backend dikerjakan lebih dulu di setiap sprint, lalu UI minimum agar fitur bisa dipakai.

| Sprint | Tugas | Topik | Fitur PRD | Isi |
| --- | --- | --- | --- | --- |
| 1 | T-001 | Hardening P0 | F-04–F-08, F-10, §6 | Ubah baris isi halaman (orang, acara, rekening, cerita); batas penerima per paket; rate limit login/daftar di D1; tutup endpoint `/api/auth/*` yang tidak dipakai |
| 2 | T-002 | Akun | F-31 | Kirim email lewat Resend; lupa & reset kata sandi; verifikasi email |
| 3 | T-003 | Penerima & halaman | F-25, F-27, F-28, F-29 | Status dibuka per penerima; ekspor CSV; file kalender `.ics`; duplikat halaman |
| 3b | T-009 | Dashboard | F-30 (sebagian), ROLES.md | Dashboard React + shadcn/ui di `/app` dengan sidebar per role (Pelanggan, Admin); API JSON `/api/v1`; data dummy lokal (`seed:local`). Editor, penerima, dan rekap masih SSR dan pindah ke SPA bertahap |
| 3c | T-010 | Link nama tamu | F-11, AC-03.1 | Link personal berbentuk nama + kode (`/u/budi-ani/pak-joko-k7p2q9xa`); link lama `?to=KODE` dialihkan |
| 3d | T-011 | Layar masuk & daftar | AC-01 | Masuk dan daftar pindah ke SPA memakai blok shadcn `login-03` dan `signup-03`, lewat API JSON `/api/v1/auth/*` dengan rate limit yang sama |
| 3e | T-012 | Login sosial | AC-01 | Masuk/daftar dengan Google dan Apple lewat Better Auth; tombol hanya tampil bila kredensial penyedia diisi |
| 3f | T-013 | Mode gelap | — | Mode gelap shadcn di dashboard dan layar masuk/daftar: satu tombol matahari/bulan, awalnya ikut sistem |
| 4 | T-004 | Media | F-22, F-23 | Foto sampul, foto orang, dan galeri ke R2 (cek magic bytes, batas per paket); musik dari pustaka berlisensi; tampil di halaman publik |
| 5 | T-005 | Momen tambahan | §2 (P1) | Aqiqah, khitanan, syukuran, wisuda, gathering, anniversary, Natal, Imlek, Tahun Baru, terima kasih, selamat, kartu ulang tahun; 4 template baru; tema `warm` dan `festive` |
| 6 | T-006 | Pembayaran | F-20, F-21 | Tab Paket, pesanan, invoice QRIS Nyecan, webhook HMAC dengan dedupe, naik paket otomatis, watermark per paket |
| 7 | T-007 | Check-in | F-26 | QR per tamu di undangan Premium, meja penerima tamu dengan PIN, cari tamu, tandai hadir + jumlah orang, rekap check-in |
| 8 | T-008 | Admin | F-30 | Panel admin (halaman, pengguna, pesanan, musik, audit), tangguhkan/pulihkan dengan alasan, ubah role (super admin), cek pesanan ke Nyecan, audit log append-only |
| 9 | T-014 | Retensi data tamu | BR-05 | Cron harian menghapus penerima, RSVP, dan ucapan 90 hari setelah arsip; pemilik melihat tenggatnya dan bisa menghapus lebih awal |
| 10 | T-015 | Cek pembayaran otomatis | F-20 | Cron 15 menit menanyakan pesanan pending ke Nyecan bila webhook tidak sampai; pesanan kedaluwarsa ditutup setelah 24 jam |
| 11 | T-016 | Halaman depan dan harga | — | Landing dengan hero confetti Three.js dan animasi Motion, halaman `/harga` dengan tabel paket dari database dan FAQ; `harga` dicadangkan sebagai slug |
| 12 | T-017 | Paket dan template dari panel | F-30 | Super admin mengubah harga, batas, fitur, dan status paket serta nama, tingkat, urutan, momen, dan status template; setiap perubahan masuk audit log |
| 13 | T-018 | Template dan tema tambahan | F-02 | 4 tema baru (Taman, Malam, Pastel, Sogan) dan 7 template baru (total 14); pemilik memilih template di editor sesuai paket; tema halaman mengikuti template |
| 14 | T-022 | Halaman undangan multibahasa | — | 12 bahasa untuk teks yang dilihat tamu, `lang`/`dir` (Arab RTL), tanggal dan jam sesuai bahasa, sapaan dengan akhiran (Jepang 様, Korea 님께) |
| 15 | T-023 | Halaman depan dan harga multibahasa | — | Selesai: 12 bahasa dari `?lang=`, cookie `sorai_lang`, lalu `Accept-Language`; pemilih bahasa dengan `hreflang`. Landing baru: hero gelap dengan contoh undangan yang menyapa tamu bergantian (Motion), dinding 6 undangan dalam 6 bahasa dan tema. Efek Three.js dicabut atas permintaan pemilik. Halaman masuk ikut T-026 (SPA) |
| 16 | T-024 | Zona waktu dan nomor global | — | Selesai: semua zona IANA dengan DST untuk hitung mundur dan `.ics`, dikelompokkan per wilayah di editor; nomor WhatsApp semua negara (`libphonenumber-js`) dengan pilihan negara untuk nomor tanpa `+` |
| 17 | T-025 | Format undangan per negara | — | Rencana dari riset `docs/GLOBAL-FORMATS.md`: tenggat RSVP, catatan makanan, hadiah berupa link (registry), tamu per acara |
| 18 | T-026 | Dashboard multibahasa | — | Selesai: editor, penerima, rekap, check-in, dan paket pindah ke dashboard React di `/app/pages/:id` dengan API JSON; dashboard, masuk, dan daftar tersedia dalam 12 bahasa (Arab RTL). Alamat lama dialihkan. Panel admin tetap berbahasa Indonesia |
| 19 | T-027 | Desain ulang landing dan masuk | — | Selesai: tema `site` (marigold, magenta, plum) dengan mode gelap yang pilihannya sama dengan dashboard; kipas 5 kartu undangan dalam 5 bahasa, galeri 15 momen berilustrasi SVG, contoh tiap langkah, FAQ, nav dan footer lengkap. Halaman masuk, daftar, lupa sandi, dan 404 memakai gaya yang sama. Favicon, ikon aplikasi, gambar pratinjau link, dan aturan cache. Testimoni masih contoh (`SAMPLE_TESTIMONIALS`, hanya lokal dan staging) sampai ada testimoni asli |
| 20 | T-028 | Template dari berbagai negara | F-02 | Selesai: 12 adegan sampul (2D: Wayang, Wau Bulan, Hanok, Azulejo, Papel Picado, Lavande; 3D pop-up: Gapura Bali, Sakura, Shuangxi, Mahal, Fanous, Winterdorf) menjadi 18 template baru (total 32). Pemilih template menampilkan gambar, negara, dan 2D/3D, dengan pratinjau tanpa menyimpan. Galeri di landing |

## Definisi selesai (setiap sprint)

- Acceptance criteria terkait punya test (unit untuk aturan domain, HTTP end-to-end untuk alur).
- `bun run check` lolos lokal dan di CI.
- Dokumen di `docs/` diperbarui bila perilaku atau skema berubah.
- Migrasi D1 baru dibuat dengan `bun run db:generate`, tidak diedit setelah di-merge.
