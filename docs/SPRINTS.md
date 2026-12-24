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
| 17 | T-025 | Format undangan per negara | — | Selesai: tenggat RSVP, catatan makanan/alergi, hadiah berupa link, catatan per acara, dan acara khusus tamu terpilih yang hanya tampil di link personal mereka. Riset di `docs/GLOBAL-FORMATS.md` |
| 18 | T-026 | Dashboard multibahasa | — | Selesai: editor, penerima, rekap, check-in, dan paket pindah ke dashboard React di `/app/pages/:id` dengan API JSON; dashboard, masuk, dan daftar tersedia dalam 12 bahasa (Arab RTL). Alamat lama dialihkan. Panel admin tetap berbahasa Indonesia. Semua daftar punya cari, filter, urut, dan halaman; penerima bisa diubah; hapus, batal terbit, tangguhkan, dan sejenisnya meminta konfirmasi; skeleton saat memuat dan tombol coba lagi saat gagal |
| 19 | T-027 | Desain ulang landing dan masuk | — | Selesai: tema `site` (marigold, magenta, plum) dengan mode gelap yang pilihannya sama dengan dashboard; kipas 5 kartu undangan dalam 5 bahasa, galeri 15 momen berilustrasi SVG, contoh tiap langkah, FAQ, nav dan footer lengkap. Halaman masuk, daftar, lupa sandi, dan 404 memakai gaya yang sama. Favicon, ikon aplikasi, gambar pratinjau link, dan aturan cache. Testimoni masih contoh (`SAMPLE_TESTIMONIALS`, hanya lokal dan staging) sampai ada testimoni asli |
| 20 | T-028 | Template dari berbagai negara | F-02 | Selesai: 12 adegan sampul (2D: Wayang, Wau Bulan, Hanok, Azulejo, Papel Picado, Lavande; 3D pop-up: Gapura Bali, Sakura, Shuangxi, Mahal, Fanous, Winterdorf) menjadi 18 template baru (total 32). Pemilih template menampilkan gambar, negara, dan 2D/3D, dengan pratinjau tanpa menyimpan. Galeri di landing |
| 21 | T-029 | Tema beranimasi dan kelola template | F-02, F-30 | Selesai: tema yang hanya beda warna dihapus; 16 tema tersisa semuanya punya gambar dan animasi sendiri, termasuk 4 tema baru (Gerbang Mawar, Pesta Balon, Wisuda, Kembang Api). Halaman lama dipindah ke template baru yang sesuai momennya. Super admin menambah, mengubah, menduplikat, dan menghapus template; menu Tema menampilkan semua tema dengan pratinjau animasi |
| 22 | T-030 | Isi per momen | F-02 | Selesai: tiap jenis punya isi, urutan, dan posisi foto sendiri; semua tema bisa dipakai di semua jenis; teks contoh dalam 12 bahasa. Isi bergaya tema baru ada di Wayang Jawa; 15 tema lain menyusul satu per satu |
| 23 | T-031 | Format halaman dan pemisahan produk | F-02 | Selesai: 8 format (halaman panjang, satu lembar, poster, amplop, kartu lipat, story, tiket, buku) dengan animasi masing-masing; undangan dan kartu ucapan dipisah sejak halaman dibuat. Belum: unduhan gambar/PDF dan video |
| 24 | T-032 | Pembuatan halaman bertahap dan bagian yang bisa dimatikan | F-02 | Selesai: stepper dari pilih jenis sampai terbit dan bagikan; tiap bagian halaman bisa dimatikan sesuai momennya; balasan kartu bersifat pribadi |
| 25 | T-033 | Harga per item dan nota | F-20, F-21 | Selesai: paket diganti hitungan per item, foto tanpa batas, perkiraan biaya selama mengisi, terbit otomatis setelah lunas, nota bernomor yang bisa dicetak, harga diubah dari panel admin |
| 26 | T-034 | Katalog dan demo template | F-02 | Selesai: `/katalog` publik dan `/app/catalog` menampilkan tiap template per momen dengan harga mulai dan demo; demo hanya memakai data contoh dan tidak menyimpan jawaban. Pilihan template terbawa sampai pembuatan halaman, juga lewat login. Draf yang belum pernah terbit hanya dibuka di stepper, dan langkah wajib harus terisi sebelum lanjut |
| 27 | T-035 | Tampilan desktop dan pratinjau | F-02 | Selesai: kedelapan format punya tata letak sendiri untuk layar lebar; pratinjau di katalog, dialog demo, dan langkah Terbitkan bisa dilihat dalam ukuran HP atau desktop; isi demo ada dalam 12 bahasa |
| 28 | T-036 | Pertunjukan Wayang Jawa dan foto demo | F-02 | Selesai: tema Wayang Jawa punya tokoh bersendi dengan pembuka dan penutup, versi khidmat untuk pernikahan; halaman panjang, amplop, dan kartu lipat terkunci sampai dibuka; sampul pas satu layar; buku mengikuti ukuran perangkat; demo memakai foto CC0 |
| 29 | T-037 | Tema Gerbang Mawar | F-02 | Selesai: gerbang tumbuh dan mawar mekar berurutan, merpati untuk pasangan dan kupu-kupu untuk momen lain, versi khidmat untuk pernikahan; bingkai foto bunga, segel mawar, kartu acara, dan penutup taman sendiri |
| 30 | T-038 | Tema Pesta Balon | F-02 | Selesai: balon ditiup, kue bersusun, dan konfeti saat dibuka; pernikahan putih-emas dengan gerak pelan; bingkai foto balon, kartu acara berbentuk bendera, dan penutup pesta sendiri |
| 31 | T-039 | Tema Gapura Bali | F-02 | Selesai: gapura membelah saat matahari terbit, penjor, sawah, dan payung tedung; sepasang penari bersendi, dengan Barong untuk momen meriah; versi khidmat untuk pernikahan; bingkai foto, kartu acara, dan penutup pura di danau sendiri |
| 32 | T-040 | Susunan dan bingkai foto | F-02, F-22 | Selesai: pemilik memilih grid, mozaik, b-roll, sorotan, atau tumpukan di dashboard; setiap foto galeri memakai bingkai dan hiasan sudut dari temanya, juga di story dan buku; halaman lama tetap memakai grid |
| 33 | T-041 | Tema Wau Melayu | F-02 | Selesai: wau bulan diterbangkan sampai naik di pantai Kelantan saat fajar; dua wau bertemu dan bunga manggar untuk pasangan, rebana ubi untuk momen meriah, pelita untuk Lebaran; versi khidmat untuk pernikahan; bingkai foto, kartu acara berbentuk rumah, dan penutup sendiri |
| 34 | T-042 | Tema Jepang | F-02 | Selesai: kipas membuka dan Gunung Fuji muncul di atas danau sakura; pasangan di bawah payung kertas dengan dua bangau, maneki-neko dan koinobori untuk momen meriah, gadis berpayung untuk momen lain; torii dihapus karena gerbang kuil; versi khidmat untuk pernikahan; bingkai foto, kartu acara berbentuk gulungan, dan penutup sendiri |
| 35 | T-043 | Tema Tiongkok | F-02 | Selesai: bulan purnama naik, lampion menyala bergiliran, dan guntingan kertas terbuka di bulan; pasangan dengan naga dan feniks, barongsai dan petasan untuk Imlek, tari liong untuk momen meriah, anak-anak berlampion untuk momen lain; pagoda diganti paviliun taman karena pagoda bangunan ibadah; versi khidmat untuk pernikahan; bingkai foto, kartu acara berbentuk angpau, dan penutup sendiri |

## Definisi selesai (setiap sprint)

- Acceptance criteria terkait punya test (unit untuk aturan domain, HTTP end-to-end untuk alur).
- `bun run check` lolos lokal dan di CI.
- Dokumen di `docs/` diperbarui bila perilaku atau skema berubah.
- Migrasi D1 baru dibuat dengan `bun run db:generate`, tidak diedit setelah di-merge.
