# Dokumentasi Wrenletters

Wrenletters adalah SaaS halaman digital untuk momen bahagia di Indonesia. Pengguna membuat **undangan acara** (pernikahan, ulang tahun, aqiqah, khitanan, syukuran, wisuda) atau **kartu ucapan** (Lebaran, Natal, Imlek, terima kasih, selamat), lalu membagikan link personal ke tiap penerima lewat WhatsApp.

Tagline kerja: **"Undangan & ucapan penuh suka cita."**

| Dokumen | Isi |
| --- | --- |
| [PRD.md](PRD.md) | Tujuan, fase rilis, jenis halaman dan momen, fitur, user story, acceptance criteria, aturan bisnis |
| [ROLES.md](ROLES.md) | Semua role, kebutuhan tiap role, matriks izin |
| [DATABASE.md](DATABASE.md) | ERD, tabel, constraint, index, state machine, retensi data |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Teknologi, struktur kode, route, konfigurasi merek, keamanan, pembayaran, deploy |
| [SPRINTS.md](SPRINTS.md) | Rencana sprint P1 dan definisi selesai |
| [COMPETITORS.md](COMPETITORS.md) | Peta pasar, cara kerja pesaing, harga, celah, ancaman, usulan perubahan PRD |

## Istilah

| Istilah | Arti |
| --- | --- |
| Halaman (`page`) | Satu undangan atau satu kartu ucapan yang punya link sendiri |
| Jenis (`kind`) | `invitation` (undangan acara) atau `card` (kartu ucapan) |
| Momen (`occasion`) | Alasan halaman dibuat: `wedding`, `birthday`, `eid_fitr`, dll. |
| Pemilik | Akun yang membuat dan mengelola halaman |
| Penerima (`recipient`) | Orang yang dikirimi link personal: tamu (undangan) atau penerima kartu |
| Ucapan (`wish`) | Pesan balasan dari penerima yang tampil di halaman |

## Keputusan

| Keputusan | Status |
| --- | --- |
| Nama produk: Wrenletters (sebelumnya Sorai) | Diputuskan 25 Des 2026 bersama fokus pasar internasional. Selalu ditulis lengkap; nama repo, Worker, database, dan bucket tetap `sorai` |
| Bahasa utama: Inggris | Diputuskan 25 Des 2026. Indonesia dan 10 bahasa lain tetap ada |
| Fokus momen bahagia; kartu duka cita di luar cakupan | Diputuskan bersama nama |
| Teknologi: Hono, Drizzle, SQLite (D1 di Cloudflare, file di VPS) | Lihat ARCHITECTURE.md §1 |
| Produksi di VPS milik sendiri | Diputuskan 25 Des 2026: hash kata sandi melewati batas CPU paket gratis Workers. Lihat DEPLOY-VPS.md |
| Domain `wrenletters.online` | Terdaftar 25 Des 2026, DNS di Cloudflare |
| Merek di PDKI (kelas 9, 35, 42) | **Belum dicek** |
| Harga per item, bayar sekali saat terbit, tanpa paket gratis | Diputuskan 24 Des 2026, PRD §7 |
| Halaman bisa dibuka selamanya; interaksi ditutup setelah masa aktif | Diputuskan 24 Des 2026, PRD BR-04 |
| Peluncuran menjelang Idulfitri 2027 lewat kartu ucapan | Diputuskan 24 Des 2026, PRD §3 |
| Pembayaran: QRIS lewat Nyecan (pola sama dengan API kelas Framix) | Diputuskan 24 Des 2026 |
| Email transaksional: Resend | Diputuskan 24 Des 2026 |
| Pengerjaan dalam sprint, satu PR per sprint | Diputuskan 24 Des 2026, lihat [SPRINTS.md](SPRINTS.md) |
| P2 (partner/WO, kolaborator) masuk roadmap | **Terbuka** |
| Masa simpan data penerima | **[ASUMSI]** 90 hari setelah arsip |
