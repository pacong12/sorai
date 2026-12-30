# PRD — Wrenletters

## 1. Masalah dan tujuan

Orang Indonesia mengabarkan momen bahagia lewat WhatsApp: undangan nikah, ulang tahun anak, aqiqah, sampai ucapan Lebaran. Gambar atau PDF tidak bisa dipersonalisasi per penerima, tidak mencatat siapa yang hadir, dan tidak mengumpulkan balasan di satu tempat. Undangan cetak mahal.

Wrenletters memberi:

- Halaman web yang rapi di HP, dengan nama penerima tercetak per link.
- RSVP untuk undangan dan ucapan balasan untuk semua halaman, langsung terekap.
- Pengiriman lewat WhatsApp yang praktis: teks + link personal siap kirim.

**Metrik keberhasilan [ASUMSI]:**

| Metrik | Target awal |
| --- | --- |
| Pendaftar yang menerbitkan halaman | ≥ 40% |
| Waktu dari daftar sampai terbit | ≤ 30 menit untuk undangan, ≤ 10 menit untuk kartu |
| Konversi gratis ke berbayar | ≥ 10% |
| Penerima undangan yang mengisi RSVP | ≥ 35% |
| Pemilik yang membuat halaman kedua dalam 12 bulan | ≥ 20% |

## 2. Jenis halaman dan momen

| Momen (`occasion`) | Jenis | Fase | Isi khas |
| --- | --- | --- | --- |
| `wedding` — Pernikahan | undangan | P0 | 2 mempelai + orang tua, akad/pemberkatan + resepsi, cerita, amplop digital |
| `birthday` — Ulang tahun | undangan | P0 | 1 orang (sering anak) + usia, 1 acara, tema/dress code |
| `eid_fitr` — Idulfitri | kartu | P0 | Pengirim (keluarga), pesan, mohon maaf lahir batin, THR digital opsional |
| `aqiqah`, `khitanan` | undangan | P1 (T-005) | 1 anak + orang tua, 1 acara |
| `syukuran`, `graduation`, `gathering` | undangan | P1 (T-005) | Tuan rumah (wisuda: wisudawan/wati + tuan rumah), 1 acara |
| `anniversary` | undangan | P1 (T-005) | 2 orang (peran "Pasangan"), tahun ke-N di judul. Versi kartu memakai `congratulations` |
| `christmas`, `lunar_new_year`, `new_year` | kartu | P1 (T-005) | Pengirim, pesan |
| `thank_you`, `congratulations`, `birthday_card` | kartu | P1 (T-005) | Pengirim, penerima (link personal), pesan |
| `corporate` | undangan | P2 | Perusahaan sebagai tuan rumah, banyak sesi |

**Perbedaan undangan dan kartu:**

| | Undangan | Kartu |
| --- | --- | --- |
| Acara (waktu, tempat, peta) | Wajib ≥ 1 | Tidak ada |
| RSVP | Ya | Tidak |
| Ucapan balasan | Ya | Ya (bisa dimatikan) |
| Amplop / THR digital | Opsional | Opsional |
| Link personal | Ya | Ya |
| QR check-in | P1 | Tidak |

## 3. Fase rilis

| Fase | Cakupan | Tujuan |
| --- | --- | --- |
| **P0 (MVP)** | Akun, 3 momen (nikah, ultah, Idulfitri), 1 template per momen, editor, halaman publik, link personal, RSVP, ucapan, daftar penerima, teks WhatsApp | Membuktikan model data generik dan alur kirim, tanpa pembayaran |
| **P1** | Pembayaran, paket & watermark, upload foto, musik, momen tambahan, lebih banyak template, QR check-in, panel admin | Mulai menghasilkan uang |
| **P2** | Kolaborator, partner/WO, domain kustom, multi-bahasa, undangan perusahaan | Skala lewat partner |

**Target peluncuran:** menjelang Idulfitri 2027 (sekitar 10 Maret 2027 — tanggal pastinya menunggu penetapan pemerintah). Kartu Idulfitri gratis atau murah menjadi pintu masuk; pengguna kartu dikenalkan ke undangan. P0 harus siap dipakai publik paling lambat 4 minggu sebelum Idulfitri, dan pembayaran (P1) idealnya sudah aktif saat itu.

## 4. Fitur

### P0

| ID | Fitur | Role |
| --- | --- | --- |
| F-01 | Daftar, masuk, keluar dengan email + kata sandi | Pemilik |
| F-02 | Buat halaman: pilih jenis → momen → template; atur slug (`/u/budi-ani`) | Pemilik |
| F-03 | Satu akun bisa punya banyak halaman; dashboard menampilkan daftarnya | Pemilik |
| F-04 | Isi orang yang ditampilkan (mempelai, yang berulang tahun, keluarga pengirim): nama, panggilan, keterangan orang tua | Pemilik |
| F-05 | Undangan: isi acara (waktu, zona waktu IANA mana pun, tempat, alamat, link Google Maps) | Pemilik |
| F-06 | Kartu: isi nama pengirim dan pesan | Pemilik |
| F-07 | Isi cerita (opsional) dan teks pembuka/penutup | Pemilik |
| F-08 | Rekening/e-wallet untuk amplop atau THR digital, tombol salin nomor | Pemilik, Penerima |
| F-09 | Pratinjau, terbitkan, batalkan terbit | Pemilik |
| F-10 | Tambah penerima satu per satu atau tempel daftar (`nama,nomor HP` per baris) | Pemilik |
| F-11 | Link personal berbentuk nama + kode (`/u/budi-ani/pak-joko-k7p2q9xa`) + tombol "Kirim via WhatsApp" dengan teks sesuai momen. Kode yang menentukan penerima; nama di link hanya tampilan | Pemilik |
| F-12 | Halaman menampilkan "Kepada Yth. {nama}" (undangan) atau "Untuk {nama}" (kartu) | Penerima |
| F-13 | RSVP: hadir / tidak hadir / ragu, jumlah orang (undangan) | Penerima |
| F-14 | Kirim ucapan balasan, tampil di halaman | Penerima |
| F-15 | Rekap RSVP dan daftar ucapan; sembunyikan ucapan | Pemilik |

### P1

| ID | Fitur | Role |
| --- | --- | --- |
| F-20 | Bayar per halaman sesuai yang dipakai via QRIS, dengan nota | Pemilik |
| F-21 | Tagihan dihitung otomatis; halaman terbit setelah lunas | Sistem |
| F-22 | Upload foto sampul, foto orang, galeri | Pemilik |
| F-23 | Musik latar dari pustaka berlisensi | Pemilik |
| F-24 | Ganti template tanpa kehilangan data | Pemilik |
| F-25 | Hitung mundur dan file kalender `.ics` (undangan) | Penerima |
| F-26 | QR per tamu; penerima tamu memindai untuk check-in | Penerima tamu |
| F-27 | Status kirim dan buka per penerima | Pemilik |
| F-28 | Ekspor penerima + RSVP ke CSV | Pemilik |
| F-29 | Duplikat halaman (mis. kartu Lebaran tahun lalu → tahun ini) | Pemilik |
| F-30 | Panel admin: pengguna, halaman, pesanan, template, moderasi | Admin |
| F-31 | Lupa kata sandi, verifikasi email | Pemilik |

### P2

| ID | Fitur | Role |
| --- | --- | --- |
| F-40 | Undang kolaborator untuk mengisi halaman dan mengelola penerima (T-114, selesai) | Pemilik, Kolaborator |
| F-41 | Kode mitra (WO/vendor) dengan komisi (T-115, selesai); harga grosir belum | Partner |
| F-42 | Domain sendiri (T-119, selesai; menunggu kunci Cloudflare) | Pemilik |
| F-43 | Bahasa halaman ID/EN/Jawa | Pemilik |
| F-44 | Pilihan warna untuk tema (T-121, selesai) | Pemilik |
| F-45 | Perencana pernikahan: tugas, anggaran, vendor, pengingat pembayaran (T-122, selesai) | Pemilik, yang membantu |

## 5. User story dan acceptance criteria (P0)

**US-01 — Daftar dan buat halaman.**
- AC-01.1: Email unik tanpa beda huruf besar/kecil; kata sandi minimal 8 karakter.
- AC-01.2: Setelah daftar, pengguna masuk dan diarahkan ke pilihan jenis dan momen.
- AC-01.3: Slug hanya `a-z`, `0-9`, `-`; panjang 3–40; unik; kata terlarang (`admin`, `api`, `login`, `u`, dll.) ditolak.

**US-02 — Terbitkan.**
- AC-02.1: Undangan terbit hanya jika ≥ 1 orang dan ≥ 1 acara terisi. Kartu terbit hanya jika nama pengirim dan pesan terisi.
- AC-02.2: Halaman yang belum terbit mengembalikan 404 di URL publik.
- AC-02.3: Pemilik selalu bisa melihat pratinjau dari dashboard.

**US-03 — Kirim ke penerima.**
- AC-03.1: Tiap penerima mendapat kode acak 8 karakter yang tidak bisa ditebak.
- AC-03.2: Nomor dinormalisasi ke format internasional tanpa `+` (`08…` menjadi `628…`). Nomor tanpa `+` atau `00` dibaca sesuai negara yang dipilih (awalnya Indonesia); tombol membuka `wa.me/628…?text=…`.
- AC-03.3: Teks WhatsApp memakai templat per momen dan bisa diedit pemilik sebelum dikirim.
- AC-03.4: Tempel 500 baris selesai dalam satu kali simpan; baris invalid dilaporkan tanpa membatalkan baris valid.

**US-04 — RSVP (undangan).**
- AC-04.1: Penerima dengan link personal: satu RSVP; kirim ulang memperbarui RSVP lama.
- AC-04.2: Tanpa link personal, penerima tetap bisa RSVP dengan mengetik nama.
- AC-04.3: Jumlah orang 1–10 dan tidak melebihi kuota penerima jika kuota diatur.
- AC-04.4: Kartu tidak menampilkan form RSVP, dan server menolak RSVP ke kartu (404).

**US-05 — Ucapan.**
- AC-05.1: Nama 1–80 karakter, ucapan 1–500 karakter; ditampilkan ter-escape.
- AC-05.2: Maksimal 5 ucapan per IP per 10 menit.
- AC-05.3: Ucapan tersembunyi hilang dari halaman publik.
- AC-05.4: Jika pemilik mematikan ucapan, form dan daftar ucapan tidak tampil.

**US-06 — Rekap.**
- AC-06.1: Undangan: total hadir, tidak hadir, ragu, belum menjawab, total orang hadir.
- AC-06.2: Kartu: jumlah penerima dan jumlah ucapan.

## 6. Aturan bisnis

- BR-01: Satu akun bisa memiliki banyak halaman. Pembayaran melekat pada halaman, bukan akun.
- BR-02: Waktu acara disimpan sebagai waktu lokal + nama zona IANA (mis. `Asia/Jakarta`, `Europe/London`) dan ditampilkan apa adanya: "Sabtu, 14 Februari 2027 · 09.00 WIB". Hitung mundur dan file kalender memperhitungkan DST zona itu.
- BR-03: Semua link dari pengguna (Maps, musik) wajib `https://`.
- BR-04: Halaman bisa dibuka selamanya. Masa interaktif (RSVP dan ucapan terbuka) berlangsung sampai 1 tahun setelah acara terakhir (undangan) atau 90 hari setelah terbit (kartu) [ASUMSI]. Setelah itu halaman `archived`: tetap tampil dalam mode baca, form RSVP dan ucapan ditutup, dan nama penerima tidak lagi tampil di link personal.
- BR-05: Nama dan nomor HP penerima adalah data pribadi menurut UU PDP No. 27/2022. Data ini dihapus 90 hari setelah halaman diarsipkan [ASUMSI], atau lebih awal atas permintaan pemilik.
- BR-06: Admin bisa menangguhkan halaman yang melanggar ketentuan, dengan alasan yang terlihat oleh pemilik.
- BR-07: Template hanya bisa dipakai untuk momen yang didukungnya.

## 7. Harga

Membuat dan melihat pratinjau gratis; pemilik membayar sekali saat terbit, sesuai yang dipakai (T-033), dengan nota rinci. Sejak T-133 ada satu paket untuk undangan dan kartu ucapan gratis. Patokannya: di bawah harga pasar. Harga bisa diubah super admin.

| Item | Harga |
| --- | --- |
| Paket Lengkap (satu undangan: halaman, foto sampai 200, video, musik, tema premium, penerima tanpa batas 300, check-in, album; tanpa domain) | Rp69.000 (T-133) |
| Halaman undangan | Rp25.000 (T-133, sebelumnya Rp35.000) |
| Halaman kartu ucapan | Gratis, dengan tulisan kecil nama Wrenletters (T-133) |
| Kartu tanpa nama Wrenletters | Rp15.000 (T-133) |
| Foto (pengaman 200 per halaman) | 15 pertama gratis, lalu Rp1.000 per foto (T-133) |
| Unggah video (1 per halaman, 2 menit, 100 MB) | Rp10.000; link YouTube gratis (T-113) |
| Musik | Gratis (T-108), juga lagu sendiri (T-120) |
| Domain sendiri | Rp50.000; domainnya dibeli pemilik di tempat lain (T-119) |
| Perencana pernikahan | Gratis (T-122) |
| Tema premium | Rp10.000 |
| Penerima di atas 300 | Rp15.000 |
| QR check-in | Rp30.000 |
| Album foto dari tamu | Rp30.000 |

Bila membeli satu-satu lebih mahal, tagihan memakai harga paket dengan sendirinya. Yang sudah dibayar untuk isi paket dipotong dari harga paket. Kartu yang sudah terbit atau dibayar sebelum T-133 tetap tanpa tulisan.

Tambahan setelah terbit ditagih terpisah; isi yang dihapus tidak dikembalikan uangnya. Halaman yang terbit atau dibayar sebelum T-033 tetap memakai haknya.

Kartu gratis karena musiman dan dikirim ke banyak orang: tulisan kecilnya membawa penerima ke situs. Akun yang belum pernah membayar mengirim paling banyak 5 email kartu per hari.

## 8. Kebutuhan non-fungsional

| Area | Kebutuhan |
| --- | --- |
| Performa | Halaman publik LCP < 1,5 detik di 4G; < 300 KB tanpa foto |
| Lonjakan musiman | Tahan 20× trafik normal pada H-7 sampai H+3 Lebaran |
| Perangkat | Mobile-first, lebar 360 px sampai desktop |
| Aksesibilitas | Kontras WCAG AA, musik baru berbunyi setelah tamu mengetuk pembuka atau tombol putar, dan bisa dijeda dari mana saja, dukung `prefers-reduced-motion` |
| Ketersediaan | 99,5% bulanan untuk halaman publik |
| Privasi | Halaman `noindex`; daftar penerima tidak pernah tampil publik |
| Bahasa UI | Bahasa Indonesia |
| Rebranding | Nama, domain, warna, logo, dan tagline diganti dari satu konfigurasi (ARCHITECTURE.md §5) |

## 9. Di luar cakupan

Kartu duka cita dan belasungkawa (tidak cocok dengan merek), aplikasi mobile native, undangan video, siaran langsung, pengiriman WhatsApp otomatis lewat API resmi (dipertimbangkan setelah P2).
