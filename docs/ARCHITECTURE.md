# Arsitektur

## 1. Teknologi

Pilihan utama: **semua berjalan di Cloudflare** (Workers + D1 + R2). Alasannya ada di §2.

| Lapisan | Pilihan | Fungsi |
| --- | --- | --- |
| Hosting produksi | VPS, satu container Bun ([DEPLOY-VPS.md](DEPLOY-VPS.md)) | Paket gratis Workers membatasi CPU 10 ms per permintaan, kurang untuk hash kata sandi |
| Hosting alternatif, lokal, staging | Cloudflare Workers | Menjalankan aplikasi di edge, termasuk server di Jakarta |
| Database | Cloudflare D1 (SQLite) | Data utama |
| ORM & migrasi | Drizzle ORM + drizzle-kit | Skema bertipe, migrasi SQL |
| Penyimpanan file | Cloudflare R2 (binding `MEDIA`) | Foto halaman (`media/…`) dan pustaka musik (`music/…`) |
| Cache | Cloudflare Cache API | Cache halaman publik yang sudah terbit |
| Job terjadwal | Workers Cron Triggers | Arsip halaman kedaluwarsa, purge data, hapus sesi |
| Anti-spam | Cloudflare Turnstile | Form ucapan dan RSVP, tanpa CAPTCHA yang mengganggu |
| Framework HTTP | Hono | Routing, middleware; jalan di Workers dan Bun |
| Tampilan publik | `hono/jsx` (render di server) | Halaman undangan/kartu, login, daftar: cepat dibuka dari WhatsApp, tanpa bundle React |
| Dashboard | React 19 + Vite + React Router, disajikan di `/app` dari Workers Static Assets | Sidebar per role, layar interaktif; memanggil `/api/v1` |
| Komponen dashboard | shadcn/ui (Base UI, MIT), kode disalin ke `web/src/components/ui/`; blok `sidebar-07` dan `dashboard-01`. Semua kontrol di layar dashboard memakai komponen ini; `test/dashboard-components.test.ts` menolak `<input>`, `<button>`, dan sejenisnya yang ditulis langsung. Daftar memakai `ListCard` (cari, filter, urut, halaman; `components/data-list.tsx` dan `lib/use-list.ts`), form memakai `FormDialog`, dan aksi yang tidak bisa dibatalkan atau terasa oleh orang lain bertanya dulu lewat `useConfirm()` | Sidebar, tabel, dialog, kartu, toast. Mode gelap shadcn (`next-themes`, kelas `.dark`): ikuti sistem sampai pengguna mengklik tombol matahari/bulan, yang langsung berganti terang/gelap; `public/theme-init.js` memasang tema sebelum render agar tidak berkedip (CSP melarang skrip inline) |
| CSS | Tailwind CSS v4 (CLI build) | Satu file CSS kecil |
| Komponen UI server | daisyUI 5 (MIT, CSS saja) dibungkus komponen di `src/views/ui/` | Tombol, form, kartu, list, badge, statistik; tema merek dan tema per momen |
| Animasi | Motion (motion.dev, MIT), versi `motion/mini` + `inView` | Animasi sampul dan bagian yang muncul saat di-scroll di halaman publik; mati bila `prefers-reduced-motion` |
| JS di browser | Satu bundle `src/client/app.ts` (~12 KB) | Animasi, salin rekening |
| Validasi | Zod | Form, query, webhook |
| Auth | Better Auth (email + kata sandi, adapter Drizzle/D1) | Sesi, reset kata sandi, verifikasi email |
| Pembayaran | Nyecan (QRIS) lewat REST API | Invoice QRIS + webhook HMAC-SHA256 (P1) |
| Email | Resend | Verifikasi, reset, dan pemberitahuan (§4a) |
| Tooling | Bun (install, script, test), TypeScript strict | |
| Test | `bun test`: logika domain diuji murni; alur HTTP diuji end-to-end dengan D1 asli (Miniflare in-memory lewat `getPlatformProxy`) | |
| CI/CD | GitHub Actions: `CI` di setiap PR dan push ke `main`; `Deploy` manual per lingkungan | |
| Lint & format | oxlint + oxfmt | |

Semua versi dikunci persis di `package.json` (tanpa `^`).

## 2. Alasan memilih Cloudflare

| Kebutuhan | Kenapa Cloudflare cocok |
| --- | --- |
| Lonjakan Lebaran 20× (PRD §8) | Workers menyesuaikan kapasitas sendiri; halaman terbit disajikan dari cache edge |
| Penerima di seluruh Indonesia memakai 4G | Cloudflare punya PoP di Jakarta, jadi latensi rendah |
| Biaya awal mendekati nol | Paket gratis dan paket berbayar $5/bulan cukup untuk P0–P1 (keyakinan sedang; cek harga terbaru) |
| Tanpa mengurus server | Tidak ada VM, OS patch, atau backup manual; D1 punya Time Travel untuk pemulihan 30 hari |

**Keberatan terkuat:** D1 adalah SQLite dengan satu penulis per database dan tanpa transaksi interaktif. Penulisan berat bisa menjadi hambatan. Untuk produk ini hal itu tidak menjadi masalah, karena beban terbesar adalah membaca halaman (dilayani cache), sedangkan penulisan (RSVP, ucapan) kecil dan tersebar. Kalau suatu saat D1 tidak cukup, Drizzle memudahkan pindah ke PostgreSQL (mis. Neon lewat Hyperdrive) tanpa menulis ulang query.

**Alternatif yang dipertimbangkan:**
- **Next.js + Vercel + PostgreSQL:** ekosistem besar, tetapi lebih mahal saat lonjakan dan lebih berat untuk halaman yang seharusnya sangat ringan.
- **VPS + Bun + SQLite:** paling murah dan sederhana, tetapi kapasitasnya harus diatur sendiri menjelang Lebaran.

## 3. Struktur kode

```
src/
  index.ts              entry Worker: fetch + scheduled
  app.ts                susun Hono app + middleware
  config/brand.ts       nama, domain, warna, tagline (lihat §5)
  db/schema.ts          skema Drizzle
  auth/                 Better Auth, middleware role
  domain/               aturan murni: state machine, slug, nomor HP, teks WA (tanpa I/O)
  modules/
    pages/              buat, edit, terbit, halaman publik
    recipients/         CRUD, impor, link WA
    responses/          RSVP & ucapan
    billing/            pesanan, webhook (P1)
    admin/              ringkasan admin (T-009), panel admin (T-008)
    api/                API JSON /api/v1 untuk dashboard
    spa/                sajikan /app dari Static Assets
  views/
    layout.tsx
    templates/<kode>/   satu folder per template
web/                    dashboard React + shadcn/ui (workspace Bun); build ke public/app/
scripts/seed-local.ts   data dummy untuk D1 lokal
public/                 CSS hasil build, gambar statis
drizzle/                migrasi SQL hasil generate
docs/
```

## 4. Route

### Publik
| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/` | Landing: contoh undangan, momen, cara kerja, fitur, harga. Bahasa dari alamat (`/fr/…`), cookie `site_lang`, atau `Accept-Language` (semua halaman publik) |
| GET | `/pricing` | Paket Lengkap, harga per item dari `prices`, dan FAQ (T-033, T-133) |
| GET | `/wedding-planner` | Perencana pernikahan: penjelasan dan checklist lengkap tanpa perlu akun (T-122) |
| GET | `/catalog`, `/catalog/:occasion`, `/catalog/:occasion/:code` | Template aktif per momen dengan harga mulai; satu template dengan demo dan pilihan format (T-034) |
| GET, POST | `/demo/:momen/:tema/:format` | Halaman contoh lengkap dari `src/modules/demo/`, tanpa basis data; `POST …/rsvp` dan `…/wishes` tidak menyimpan apa pun. Satu-satunya halaman publik yang boleh dibingkai, dan hanya oleh domain sendiri (T-034) |
| GET | `/u/:slug` | Halaman publik tanpa nama penerima. Link lama `?to=KODE` dialihkan (301) ke link nama + kode |
| GET | `/u/:slug/:nama-kode` | Halaman personal, mis. `/u/budi-ani/pak-joko-k7p2q9xa`. Hanya 8 karakter terakhir (kode) yang menentukan penerima; nama hanya tampilan. Nama yang tidak cocok dialihkan (301) ke alamat yang benar; kode tidak dikenal dialihkan (302) ke `/u/:slug` |
| POST | `/u/:slug/rsvp` | Kirim / perbarui RSVP (undangan saja) |
| POST | `/u/:slug/wishes` | Kirim ucapan |
| GET | `/u/:slug/calendar.ics` | File kalender (P1) |

### Akun
| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/app/login`, `/app/register` | Layar masuk dan daftar di SPA (blok shadcn `login-03`, `signup-03`) |
| GET | `/login`, `/register` | Dialihkan ke layar SPA, query `?msg=` ikut dibawa |
| POST | `/api/v1/auth/login` | `{email, password}` → 200 + cookie sesi; 401 `login_failed`; 429 `login_locked` |
| POST | `/api/v1/auth/register` | `{name, email, password}` → 201 + cookie sesi; 409 `email_taken`; 429 `register_locked` |
| GET | `/api/v1/auth/providers` | Penyedia login sosial yang sudah dikonfigurasi (`google`, `apple`) |
| POST | `/api/v1/auth/social/:provider` | Mulai login Google/Apple: Better Auth memasang cookie `state` bertanda tangan, balasan `{url}` ke halaman persetujuan penyedia |
| GET/POST | `/api/auth/callback/:provider` | Callback OAuth Better Auth (Apple memakai `form_post` lintas situs; dikecualikan dari pemeriksaan CSRF form, dilindungi cookie `state`). Endpoint `/api/auth/*` lain tetap tertutup. Gagal → `/app/login?error=<kode>` |
| GET/POST | `/forgot-password`, `/reset-password`, `/verify-email` | Tetap render di server (dibuka dari link email) |
| POST | `/logout` | Keluar |

### Dashboard (wajib login, role halaman dicek)
| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/dashboard` | Dialihkan ke `/app/` |
| GET | `/dashboard/p/:id/preview` | Pratinjau. `?template=<id>` mencoba template lain dan `?format=<nama>` mencoba format lain untuk momen yang sama tanpa menyimpan (T-028) |
| GET | `/dashboard/p/:id/image` | Kartu diam untuk disimpan sebagai gambar, `?shape=story`, `square`, `a5`, atau `a6`. Hanya anggota halaman; draft → 404 (T-053) |
| GET | `/dashboard/p/:id` dan tab lamanya | Dialihkan ke `/app/pages/:id[/recipients\|responses\|checkin\|bill]` |

### Dashboard SPA dan API JSON (T-009)

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/app/*` | SPA React; path tanpa ekstensi jatuh ke `index.html`. CSP sendiri (`style-src 'unsafe-inline'` untuk komponen React) |
| GET | `/api/v1/session` | Nama, email, status verifikasi, `platformRole` |
| GET/POST | `/api/v1/pages` | Daftar halaman milik pengguna; buat halaman `{occasion, slug}` → `{id}` |
| GET | `/api/v1/payments` | Semua pesanan milik pengguna dari semua halamannya, 200 terbaru (T-063) |
| GET, POST, PUT, DELETE | `/api/v1/planners`, `/:id/…`, `/join/:token` | Rencana pernikahan: tugas, anggaran, vendor, pembayaran, dan yang membantu (T-122) |
| GET, PUT | `/api/v1/notices`, `/seen` | Lonceng: 20 kabar terbaru (pembayaran, jawaban hadir, ucapan) dibaca langsung dari tabelnya, tidak disalin, jadi ikut hilang saat data tamu dihapus; `PUT /seen {until}` menandai sudah dibaca (T-063) |
| POST | `/api/v1/account/password` | Ganti kata sandi (sesi lain dicabut; ikut kunci `login_email`) |
| POST | `/api/v1/account/verification` | Kirim ulang link verifikasi (3 per jam) |
| GET | `/api/v1/admin/overview` | Ringkasan sistem; hanya `support_admin` dan `super_admin`, lainnya 404 |
| GET | `/api/v1/admin/traffic?days=1\|7\|30\|90` | Trafik (T-105); semua staf. `days=1` = 24 jam terakhir per jam (T-107). Dihitung oleh middleware `src/modules/traffic/count-traffic.ts` sesudah jawaban dikirim; satu `GET` HTML yang berhasil = satu kali dibuka, tanpa prefetch, bingkai, dan bot |
| GET, POST, PUT, DELETE | `/api/v1/admin/finance?year=`, `/finance/expenses/:id`, `/finance/book.csv` | Keuangan (T-106); hanya `super_admin` (lainnya 403). Perhitungan di `src/domain/finance.ts`; rupiah dan dolar tidak pernah dijumlahkan |
| GET | `/api/v1/admin/pages`, `/users`, `/orders`, `/audit`, `/music` | Daftar admin (500 terbaru; filter, urutan, dan halaman di browser), `?q=` untuk halaman dan pengguna (T-008) |
| POST | `/api/v1/admin/pages/:id/suspend` \| `/restore` | Tangguhkan (alasan 5–300 karakter) atau pulihkan ke draf; ditulis bersama audit log (BR-06) |
| POST | `/api/v1/admin/users/:id/role` | Ubah role; hanya `super_admin` (lainnya 403), tidak untuk akun sendiri |
| POST | `/api/v1/admin/orders/:publicId/reconcile` | Cek status invoice ke Nyecan bila webhook tidak sampai; pemenuhan memakai aturan yang sama dengan webhook |
| POST | `/api/v1/admin/music`, `/music/:id/active` | Unggah MP3 berlisensi (maks. 10 MB, dicek dari byte) dan aktif/nonaktifkan lagu (F-23) |
| GET, PUT | `/api/v1/admin/prices`, `/prices/:code` | Staf membaca harga per item untuk tujuh wilayah. Super admin dapat mengubahnya (T-033, T-144). |
| GET, POST, PUT, DELETE | `/api/v1/admin/templates`, `/templates/:id` | Baca template (staf); tambah, ubah, dan hapus (super admin). Tiap jenis (undangan, kartu) tetap punya template gratis yang aktif (422 `free_template_needed`). Template yang masih dipakai halaman tidak bisa dihapus (409 `template_in_use`), hanya dinonaktifkan (T-017, T-029) |
| GET | `/api/v1/templates/:occasion` | Template untuk satu momen sebelum halamannya dibuat (T-031) |
| PUT | `/api/v1/pages/:id/format` | Ganti format halaman; hanya format yang ditawarkan momennya (T-031) |
| PUT | `/api/v1/pages/:id/parts` | Nyalakan atau matikan bagian halaman, `{hidden, allowWishes}`; hanya bagian yang dimiliki momennya, dan bagian wajib ditolak (T-032) |
| PUT | `/api/v1/pages/:id/occasion-details` | Simpan isi khas momen (T-030) |
| GET | `/dashboard/themes/:theme` | Pratinjau sampul satu tema dengan nama contoh; hanya staf, selain itu 404 (T-029) |

Pengelolaan satu halaman (T-026) ada di `/api/v1/pages/:id`. Hanya anggota halaman; orang lain mendapat 404. Balasan sukses membawa `{ok}` atau data, balasan gagal `{error: <kode>}`; teksnya diterjemahkan di SPA.

| Metode | Path (setelah `/api/v1/pages/:id`) | Fungsi |
| --- | --- | --- |
| GET | `/` | Halaman, isi, foto, lagu, template, dan syarat terbit yang belum terpenuhi |
| PUT | `/details` | Teks utama, tenggat RSVP, dan pertanyaan makanan; `lockVersion` lama ditolak dengan 409 `conflict` |
| POST | `/publish`, `/unpublish`, `/duplicate` | Ubah status; salin menjadi draf |
| POST, PUT, DELETE | `/people`, `/events`, `/gifts`, `/stories` (`/:rowId`) | Isi halaman |
| POST, DELETE | `/media`, `/media/:id` | Unggah satu foto (multipart: `kind`, `personId`, `file`) dan hapus. Tipe dari magic bytes, ≤ 5 MB, maks. 200 per halaman sebagai pengaman; fotonya ditagih, bukan dibatasi (T-004, T-033) |
| PUT | `/name-font` | Huruf nama dan judul (T-080) |
| PUT | `/video` | Link YouTube; kosong = tanpa video (T-075) |
| POST | `/video/upload` | Minta alamat unggah untuk satu file (T-113) |
| PUT/DELETE | `/video/file` | Pasang video yang sudah sampai / hapus (T-113) |
| GET | `/members` | Yang mengelola halaman, dan undangan yang belum dijawab (T-114) |
| POST/DELETE | `/members/invites`, `/members/invites/:id`, `/members/:userId` | Undang, batalkan, keluarkan (T-114) |
| POST/DELETE | `/music/file` | Lagu sendiri (T-120) |
| GET/PUT/DELETE | `/domain` | Domain sendiri (T-119) |
| PUT | `/music`, `/template` | Lagu (`trackId`, `null` = tanpa musik) dan template. Tema premium di halaman yang sudah terbit ditolak sampai dibayar (T-018, T-033) |
| GET, POST | `/recipients`, `/recipients/import` | Daftar dan tambah; impor menyimpan baris yang sah dan mengembalikan baris yang dilewati |
| PUT | `/recipients/:rid` | Ubah nama, nomor, dan acara khusus (`eventIds`, T-025) penerima; kode link tetap. Tambah dan impor menerima `eventIds` yang sama |
| POST, DELETE | `/recipients/:rid/sent`, `/recipients/:rid` | Tandai terkirim; hapus |
| GET | `/recipients.csv` | Unduh daftar |
| GET, PUT | `/responses`, `/wishes/:wid` | Rekap RSVP; sembunyikan atau tampilkan ucapan |
| GET, PUT, DELETE | `/checkin`, `/checkin/pin` | Rekap kehadiran dan PIN meja (T-007); hash PIN tidak pernah dikirim |
| GET, POST | `/bill`, `/checkout` | Tagihan dan riwayat pesanan; buat invoice QRIS untuk total yang dilihat pemilik dan kembalikan `checkoutUrl` Nyecan (T-006, T-033) |
| PUT | `/extras` | Nyalakan atau matikan tambahan: undangan `bundle`, `checkin`, `album`, `recipients`; kartu `recipients`, `unbranded` (T-033, T-133) |
| GET | `/receipts/:publicId` | Isi nota satu pesanan lunas; dicetak dari `/app/pages/:id/receipts/:publicId` (T-033) |
| POST | `/guest-data/delete` | Hapus data tamu, wajib `{confirm: true}` |

Bahasa dashboard mengikuti cookie `site_lang` yang sama dengan landing. Katalognya di `src/i18n/dashboard/<kode>.ts`, dan browser hanya mengunduh bahasa yang dipakai. Panel admin tetap berbahasa Indonesia.

Semua `/api/v1` menjawab JSON: 401 tanpa sesi, 403 bila `Origin` bukan `BASE_URL` pada metode tulis, body tulis wajib `application/json` dan `z.strictObject`.

### Media (T-004)

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/media/:uuid` | Foto. Halaman terbit/arsip: publik, `Cache-Control: public, immutable`. Draf/ditangguhkan: hanya anggota halaman, `private, no-store`. Selalu `nosniff` dan `CSP: sandbox` |
| GET | `/music/:uuid` | Lagu aktif dari pustaka, `audio/mpeg`. Lagu mulai saat tamu membuka undangan atau kartu (T-133); halaman tanpa pembuka menunggu tombol putar |

### Lain
| Metode | Path | Fungsi |
| --- | --- | --- |
| POST | `/api/payments/webhook/nyecan` | Notifikasi Nyecan; dikecualikan dari CSRF form, diautentikasi tanda tangan (T-006) |
| GET, POST | `/c/:slug`, `/c/:slug/login`, `/c/:slug/:code` | Meja penerima tamu: masuk dengan PIN, cari tamu, tandai hadir (T-007) |
| GET | `/c/:slug/:code/qr` | QR tamu (SVG) yang membuka meja untuk tamu itu (T-007) |
| GET | `/app/admin/*` | Panel admin di SPA: halaman, pengguna, pesanan, pustaka musik, audit log (T-008) |
| GET | `/health` | Cek hidup |

### Adegan sampul (T-028)

Setiap tema di `src/domain/themes.ts` (`PAGE_THEMES`) punya gambar sampul dan animasi sendiri di `src/views/scenes/`; tidak ada tema yang hanya beda warna. Gambarnya beberapa lembar SVG bertumpuk pada panggung 900 × 520. Adegan `3d` memberi setiap lembar jarak sendiri dengan CSS 3D (tanpa WebGL atau pustaka), berdiri seperti kartu pop-up, dan miring mengikuti penunjuk atau guliran. Pengaturan "kurangi gerakan" mematikan animasinya. Animasi khas tema (kelopak jatuh, balon terbang, kembang api, dan lainnya) ada di `motion.tsx`, dan posisinya di `src/styles.css` karena CSP melarang atribut `style`. `scripts/render-art.ts` membuat gambar diamnya untuk pemilih template dan landing. Menambah tema: tambahkan di `themes.ts` dan `themes.css`, buat gambar adegan dan animasinya, lalu jalankan `scripts/render-art.ts`. Tema itu langsung muncul di menu admin "Tema" (hanya lihat), dan super admin membuat template darinya tanpa migrasi.

**Tur rumah Jawa (T-134).** Tema `gebyok` dengan format `scroll` adalah rumah yang dimasuki tamu. `src/views/public/formats/tour.tsx` menyusun isi halaman menjadi ruang (`data-room`): tirai batik untuk teks dan formulir, dinding untuk potret mempelai, foto gantung untuk lima foto galeri pertama, dan pelaminan di akhir. Tanpa skrip, hasilnya halaman panjang biasa. Setelah halaman selesai dimuat, `src/client/tour.ts` mengambil `tour-gebyok.js` (three.js, terpisah dari `app.js`) yang membangun rumah sebanyak ruang itu dan menggerakkan kamera mengikuti guliran `#inside`. Halaman tetap biasa bila tidak ada WebGL2, gerakan dikurangi, hemat data, memori 2 GB ke bawah, atau 3D belum siap dalam 9 detik; bila grafiknya hilang di tengah jalan, tamu kembali ke halaman biasa pada bagian yang sama. Ukirannya dibuat `src/views/scenes/carving.ts`: digambar datar untuk format lain, dan dijadikan gambar relief di `public/assets/gebyok` oleh `scripts/render-gebyok.ts` (merah dan hijau arah permukaan, biru tinggi, hampir nol berarti lubang). Jalankan skrip itu lagi bila ukirannya diubah.

**Tur lain (T-138).** Tema dengan tur tercantum di `TOUR_THEMES` (`src/domain/themes.ts`). Bagian bersama ada di `src/client/tours/walk.ts` (gulir, foto, tombol, perangkat lambat), `finish.ts` (cahaya dan warna akhir), dan `kit.ts`. Bangunan, jalur kamera, dan cahaya tiap tema ada di berkasnya sendiri, `src/client/tours/<tema>.ts`, yang dibangun menjadi `tour-<tema>.js`. Karena ini tema premium, dua tur tidak boleh sama jalan ceritanya: `gebyok` berjalan maju menembus tirai pada malam hari, `minang` adalah sehari di nagari, dari pagi sampai malam, dan setiap ruangnya tempat lain (`Scenery`): rumah gadang, sawah berundak, lorong songket, dermaga, foto di bawah payung yang melayang, lumbung, tari piring, danau lilin, lalu pelaminan di atas air; `bali` (T-140) adalah pendakian ke pura gunung, dari candi bentar saat matahari terbenam, lewat jalan penjor, mata air, air terjun, kolam teratai, dan hutan beringin, sampai bale di atas lautan awan dengan bulan purnama. Waktu di `DAY` mengikuti urutan ruang, jadi undangan dengan ruang sedikit pun berakhir malam.

**Pop-up 3D (T-139).** Untuk tema di `POP_UP_THEMES`, format amplop, buku, kartu lipat, dan lembar memakai gambar 3D di belakang isi halaman (`data-pops` pada `<main>`). `src/client/popup.ts` memuat `popup-<tema>.js` setelah halaman selesai; isi, formulir, dan tombol tetap bagian halaman, dan `src/client/formats.ts` tetap yang membuka amplop atau membalik halaman. Gambarnya hanya mengikuti `data-opens` dan `data-turned`. Bagian bersama ada di `src/client/popups/stage.ts`: kanvas, kertas yang berdiri (`PopUp`), dan `viewOf`, yang menaruh kamera supaya benda muat di satu bagian layar. Kotak teks buku dan kartu dihitung dari gambar itu (`wordsOn`), jadi kata selalu jatuh di atas halaman. Gaya ada di `src/popups.css`, semuanya di bawah `main[data-popup="on"]`. Tanpa skrip, tanpa WebGL2, di perangkat lemah, atau dengan gerakan dikurangi, format 2D biasa yang tampil. Bangunan Minang dipakai bersama oleh tur dan pop-up lewat `src/client/tours/minang-kit.ts`. Tiap format punya gerak dan suasana sendiri: amplop pada malam hari, buku dari pagi sampai malam dengan tempat lain di tiap halaman, kartu lipat pada pagi hari, dan kain yang terbentang di dinding berukir.

**Pop-up Bali (T-140)** membuka dengan cara yang lain dari Minang: amplop kain prada mengapung di kolam pada malam hari, terbuka ke empat sisi seperti teratai, dan pura muncul dari bunganya sementara bulan terbit; buku adalah layar lipat yang berdiri dan terbuka ke samping, dengan panggung kecil di tiap panel dan kamera yang berjalan di depannya; kartu lipat adalah dua daun pintu candi bentar dengan pagi berlapis di belakangnya; lembar adalah lamak daun lontar yang muncul dari dalam air, dengan ikan koi di bawahnya. Bangunannya ada di `src/client/tours/bali-kit.ts`, tempat-tempat di buku di `src/client/popups/bali-scenes.ts`. Yang dipakai semua tema ada di `src/client/tours/tools.ts` (bahan, kain, nyala api) dan `src/client/popups/paper.ts` (langit, kertas, ruangan). Warna tiap tema di sekitar gambar ada di variabel `--pop-*` pada `src/popups.css`.

**Harga tema 3D (T-141).** Tema di `TOUR_THEMES` atau `POP_UP_THEMES` (`is3D` di `src/domain/themes.ts`) membayar dua item: `theme` dan `theme3d`, dalam semua format. `themeItems` dan `themePrice` (`src/domain/billing.ts`) dipakai tagihan, katalog, halaman desain, dan dashboard, jadi angkanya selalu sama. Paket Lengkap sudah mencakup keduanya. Migrasi `0044_theme_3d_price.sql` memberi `theme3d` kepada halaman yang sudah terbit atau sudah dibayar dengan tema itu; tema 3D baru yang sebelumnya dijual sebagai tema biasa perlu migrasi yang sama.

**Mihrab, taman cahaya (T-142).** Tema `mihrab` dibangun dari pola bintang, pantulan, dan cahaya. `src/client/tours/mirror.ts` menggambar air yang benar-benar memantulkan isi ruang (gambar kedua, lebih kecil). `src/client/tours/mihrab-kit.ts` berisi pola, lengkung, dan bahan yang menyala saat gelombang cahaya lewat; warnanya dibaca dari `--d-*`, jadi semua warna tema berlaku. Tiap format membuka dengan caranya sendiri: tur dengan bintang kuningan yang membuka seperti bukaan lensa, amplop segi delapan yang menjadi bintang di tepi kolam, buku berupa rumah segi enam yang berputar di atas air, kartu lipat yang menutup menjadi lentera, dan lembar yang tergantung di pelataran bertingkat sampai ke air. Bahan disiapkan untuk target gambar yang dipakai (`walk.ts`, `popups/stage.ts`); tanpa itu setiap ruang baru berhenti satu detik atau lebih di HP.

**Gebyok di amplop, buku, lipat, dan lembar (T-143).** Turnya tetap; empat format lain memakai kerajinan Jawa yang berbeda supaya tidak mengulang isi tur. `src/client/popups/gebyok.ts` berisi peti dalang dengan pertunjukan bayangan (amplop), gulungan wayang beber di antara dua rol (buku), joglo yang merakit dirinya (lipat), dan batik tulis yang malamnya digambar canting lalu diberi warna mengikuti guliran (lembar). Gambar dan pola ada di `popups/gebyok-scenes.ts`; bahan yang juga dipakai tur ada di `tours/gebyok-kit.ts`. Buku membuat ulang halaman yang sedang terbuka setiap kali layar diputar, karena meja disusun berbeda untuk layar tegak dan melebar.

### Produk, momen, format, dan tema (T-030, T-031)

Empat hal ini terpisah, supaya undangan dan kartu ucapan tidak tercampur:

1. **Produk** (`kind`): undangan punya orang, acara, cerita, dan RSVP. Kartu ucapan punya pengirim dan pesan; bagian orang, acara, dan cerita ditolak dengan 404, begitu juga hadiah kecuali untuk Idulfitri, Imlek, dan ucapan ulang tahun.
2. **Momen** (`occasion`): menentukan isi khas dan urutannya (`src/domain/occasion-content.ts`).
3. **Format**: bentuk halaman bagi tamu (`src/domain/page-formats.ts`, tampilan di `src/views/public/formats/`, gaya dan animasi di `src/formats.css`, gerak buka/geser/balik di `src/client/formats.ts`). Ganti format tidak mengubah isi.
4. **Tema**: gambar, warna, dan animasi. Tema tidak pernah mengubah isi atau format.

Halaman panjang, amplop, dan kartu lipat tidak bisa digulir sebelum tamu menekan tombol bukanya (`src/client/formats.ts`). Kartu lipat mengambil lebar dan tinggi dari layar (`--fold` di `src/formats.css`), di semua tema. Semua format tetap terbaca tanpa JavaScript, dan animasinya mati untuk tamu yang meminta gerak minimal. Setelah tamu mengirim jawaban, amplop, kartu lipat, dan buku langsung terbuka supaya konfirmasinya terlihat. Tema dengan gaya isi sendiri (saat ini Wayang Jawa, Gerbang Mawar, Pesta Balon, dan Gapura Bali) diatur di `src/views/scenes/body.tsx` dan `src/bodies.css`.

**Bagian halaman (T-032).** `partsOf()` di `src/domain/occasion-content.ts` menentukan bagian apa saja yang dimiliki tiap momen. Pemilik bisa mematikan bagian yang tidak wajib (wajib: orang, acara, dan pesan kartu). Bagian yang mati hilang dari editor dan halaman tamu, tetapi isinya tetap tersimpan. Ucapan tamu awalnya mati untuk kartu dan gathering; pada kartu, balasan tamu hanya terlihat oleh pengirim.

**Pembuatan langkah demi langkah (T-032).** `/app/pages/new` (jenis, lalu tampilan) berlanjut ke `/app/pages/:id/setup/:step`. Langkahnya mengikuti produk: kartu tidak punya langkah orang dan acara. Tombol Lanjut, Kembali, dan nomor langkah menyimpan isian lebih dulu. Bagian formulirnya sama dengan yang ada di tab halaman. Selama `publishedAt` kosong dan statusnya draf, `/app/pages/:id` selalu kembali ke langkah yang belum lengkap; layar tab untuk mengelola baru ada setelah halaman pernah terbit (T-034). Langkah yang isinya wajib menahan tombol lanjut.

**Demo (T-034).** Isinya mengikuti bahasa pengunjung di 12 bahasa (`src/i18n/demo/`); nama orang dan alamat sama di semua bahasa. Fotonya berlisensi CC0 di `public/assets/photos`; sumbernya dicatat di [DEMO-PHOTOS.md](DEMO-PHOTOS.md).

**Pertunjukan Wayang Jawa.** Tokohnya digambar bersendi di `src/views/scenes/wayang.tsx` dan digerakkan CSS di `src/wayang.css`: lampu menyala, gunungan ditancapkan, lalu dua tokoh masuk dan bercakap (ksatria dan putri untuk pernikahan dan anniversary, punakawan untuk momen lain). Pernikahan memakai versi khidmat (`rite-*`, dipilih lewat `data-occasion`): gerak pelan, sembah bersama, dan melati. `src/client/app.ts` memberi `data-seen` pada bagian yang masuk layar supaya animasi isinya mulai saat dilihat. Semuanya diam untuk tamu yang meminta gerak minimal.

**Gerbang Mawar.** Gambarnya di `src/views/scenes/rose-garden.tsx`, gaya dan gerakannya di `src/rose-garden.css`: gerbang tumbuh dari tanah, mawar mekar berurutan (`bloom-*`), lalu sepasang merpati hinggap untuk pernikahan dan anniversary, atau kupu-kupu terbang untuk momen lain. Pernikahan mekar lebih pelan dengan kelopak lebih sedikit. Bingkai foto memakai `over`, gambar yang diletakkan di atas foto.

**Pesta Balon.** Gambarnya di `src/views/scenes/party.tsx`, gaya dan gerakannya di `src/party.css`: balon ditiup, kue disusun per tingkat, lalu konfeti ditembakkan. Semua warnanya variabel `--party-*`, sehingga pernikahan memakai gambar yang sama dalam putih-emas dengan gerak pelan dan cincin di puncak kue. `src/client/formats.ts` memberi `data-celebrate` pada `main` saat tamu membuka halaman; tema boleh menggambar `burst` untuk momen itu.

**Gapura Bali.** Gambarnya di `src/views/scenes/bali.tsx`, gaya dan gerakannya di `src/bali.css`: matahari terbit di belakang Gunung Agung, gapura yang tertutup membelah, lalu payung tedung mekar. Tamu disambut sepasang penari bersendi: membawa mangkuk bunga dengan sesaji dan dupa untuk pernikahan dan anniversary, membawa kipas untuk momen lain. Barong hanya muncul di momen meriah (`MERRY`), tidak di pernikahan atau hari raya agama lain. Kain prada di atas sampul adalah `valance` di `src/views/scenes/index.tsx`. Pernikahan bergerak lebih pelan. Urutan gerak antarbagian memakai `.step-*` di `src/styles.css`, yang dipakai bersama tema lain.

**Wau Melayu.** Gambarnya di `src/views/scenes/melayu.tsx`, gaya dan gerakannya di `src/melayu.css`. Wau dan talinya satu grup yang berputar dan membesar dari tangan penerbangnya (`Flying`), jadi tali tidak pernah lepas. Pernikahan dan anniversary mendapat dua wau yang bertemu; momen lain satu wau besar, ditemani rebana ubi (`MERRY`), pelita (Lebaran), atau seorang teman.

**Jepang.** Gambarnya di `src/views/scenes/japan.tsx`, gaya dan gerakannya di `src/japan.css`. Bilah kipas bersarang (`Blades`): setiap bilah membawa bilah berikutnya, jadi satu putaran kecil yang sama membuka seluruh kipas. Di jembatan berdiri pasangan dengan dua bangau (pernikahan, anniversary), maneki-neko (`MERRY`), atau gadis berpayung. Tidak ada torii, karena itu gerbang kuil dan tema ini dipakai untuk semua momen.

**Tiongkok.** Gambarnya di `src/views/scenes/china.tsx`, gaya dan gerakannya di `src/china.css`. Bulan purnama naik, lampion menyala bergiliran, lalu guntingan kertas di bulan terbuka dari lipatannya: 囍 hanya untuk pasangan (`SIGN_OCCASIONS`), bunga peoni untuk yang lain. Di bawahnya ada pasangan dengan naga dan feniks (pernikahan, anniversary), barongsai dan petasan (Imlek), tari liong (`MERRY`), atau anak-anak berlampion. Bangunannya paviliun taman, bukan pagoda, karena pagoda bangunan ibadah dan tema ini dipakai untuk semua momen. Kartu Imlek tidak menyebut shio.

**Korea.** Gambarnya di `src/views/scenes/korea.tsx`, gaya dan gerakannya di `src/korea.css`. Di balai hanok terbentang penyekat lipat (`Leaves`): setiap lembar membawa lembar berikutnya, jadi satu gerakan yang sama membuka semuanya. Lukisannya bunga peoni untuk pasangan (pernikahan, anniversary) dan matahari, bulan, serta lima puncak untuk yang lain. Di depannya ada pasangan yang saling membungkuk, rombongan musik tani dengan penari pita (`MERRY`), atau dua gadis di jungkat-jungkit berdiri.

**India.** Gambarnya di `src/views/scenes/india.tsx`, gaya dan gerakannya di `src/india.css`. Rangoli terbentuk cincin demi cincin di belakang paviliun istana, jendela kota menyala, lalu tirai bunga marigold menyibak. Di dalamnya ada pasangan yang saling berkalung bunga dengan dua merak (pernikahan, anniversary), anak yang naik gajah (`MERRY`), atau merak yang membuka ekornya; setiap bulu membawa bulu berikutnya (`Tail`). Bangunan bermenara pada gambar lama dihapus karena menyerupai Taj Mahal, yaitu makam, dan tema ini dipakai untuk semua momen. Lengkung istana dihitung oleh `cusped()`.

**Arab.** Gambarnya di `src/views/scenes/arab.tsx`, gaya dan gerakannya di `src/arab.css`. Ubin bintang delapan naik dari tanah dan terpasang satu per satu menjadi gapura di gurun malam; tempat setiap ubin dihitung oleh `along()`. Di gapura ada pasangan di atas permadani (pernikahan, anniversary), dua anak di permadani terbang (`MERRY`), atau unta dengan pemandunya. Masjid dan anak-anak berlampion hanya untuk Idulfitri, aqiqah, dan khitanan (`MUSLIM`), karena tema ini juga dipakai untuk Natal, Imlek, dan momen lain.

**Portugal.** Gambarnya di `src/views/scenes/portugal.tsx`, gaya dan gerakannya di `src/portugal.css`. Panel azulejo di teras pandang Lisbon tertutup 64 ubin polos (`.ubin-polos`) yang berbalik satu per satu dan memperlihatkan lukisan Sungai Douro. Ubin polos itu ditandai `visibility="hidden"` dan hanya ditampilkan di dalam `prefers-reduced-motion: no-preference`, sehingga gambar diam dan pengunjung yang mengurangi gerak langsung melihat lukisannya. Di depan panel ada pasangan di bawah hati Viana (pernikahan, anniversary), trem berisi anak-anak (`MERRY`), atau ayam jago Barcelos. Dinding ubin digambar sebagai satu `path` per dinding agar halaman tetap ringan. Kapal penjelajah sengaja tidak dipakai karena bisa mengingatkan pada masa penjajahan.

**Meksiko.** Gambarnya di `src/views/scenes/mexico.tsx`, gaya dan gerakannya di `src/mexico.css`. Lembar papel picado di gapura hacienda mula-mula polos; lubangnya (`CUTS`) digunting dari tengah ke tepi dan potongannya jatuh (`.guntingan`, tersembunyi dengan `visibility="hidden"` di gambar diam dan saat pengunjung mengurangi gerak). Di gapura ada pasangan dengan dua kolibri (pernikahan, anniversary), piñata keledai dengan dua anak (`MERRY`), atau penari Jalisco dengan pemain vihuela. Gereja bersalib di gambar lama dihapus dan tengkorak Hari Arwah tidak dipakai, karena tema ini ditawarkan untuk semua momen.

**Prancis.** Gambarnya di `src/views/scenes/france.tsx`, gaya dan gerakannya di `src/france.css`. Menara Eiffel terdiri dari empat bagian (`.menara-1` sampai `.menara-4`) yang tumbuh berurutan dari bawah; `--storey` mengatur lamanya. Balon udara mengembang di balik gedung lalu naik, dan tenda kafe bergaris terbuka di atas sampul. Di depan menara ada pasangan di bawah lengkung mawar (pernikahan, anniversary), komidi putar (`MERRY`), atau anak bersepeda dengan keranjang lavender. Kilau di menara hanya bintang kecil, bukan tiruan pertunjukan lampu malamnya, yang dilindungi hak cipta.

**Desa Salju.** Gambarnya di `src/views/scenes/alpine.tsx`, gaya dan gerakannya di `src/alpine.css`. Bola kaca (`.bola-salju`) digambar utuh dalam satu lapisan agar isi dan kacanya tetap sejajar: ia digoyang sekali, saljunya berputar (`.pusaran-salju`) lalu turun terus (`.turun-salju`). `--shake` dan `--whirl` mengatur lamanya; untuk pernikahan bola hanya diangkat pelan. Isinya pasangan berbusana Alpen (pernikahan, anniversary), pohon hias (hanya Natal), manusia salju dan anak-anak (`MERRY`), atau rusa untuk momen lain, sehingga kartu Idulfitri tidak memuat pohon Natal.

**Wisuda.** Gambarnya di `src/views/scenes/campus.tsx`, gaya dan gerakannya di `src/campus.css`. Buku raksasa terbuka (`.buka-buku`), tiga lembarnya berbalik (`.balik-halaman`, tersembunyi pada gambar diam), lalu gedung kampus berdiri dari dalamnya (`.gedung-pop`). `--open-book` dan `--stand-up` mengatur lamanya. Toga hanya untuk wisuda dan ucapan selamat: `Emblem` memuat toga dan buku terbuka, dan CSS memilih salah satunya menurut `data-occasion`.

**Kembang Api.** Gambarnya di `src/views/scenes/fireworks.tsx`, gaya dan gerakannya di `src/fireworks.css`. Percik api menyusuri sumbu (`.sumbu-malam`, `.percik-malam`), tiga roket melesat (`.roket-malam`), lalu letupan (`.letus-malam`) berulang di atas bianglala. Sumbu dan roket hanya ada untuk momen `MERRY` dan tersembunyi pada gambar diam. Bianglala (`.bianglala`) dan kabinnya (`.kabin-malam`) berputar berlawanan arah dengan lama yang sama (`--ride`), sehingga kabin tetap tegak; `--burst` mengatur jeda letupan. Pasangan berada di perahu berlampu, momen lain melepas lampion dari dermaga.

**Delapan tema baru dan pilihan warna (T-121).** Tirai Beludru, Surat Bersegel, Lorong Mihrab, Bunga Cat Air, Desa Piksel, Piringan Hitam, Rumah Gadang, dan Ruma Bolon masing-masing punya gambar dan animasi sendiri di `src/views/scenes/`. Warnanya daftar di `src/domain/theme-tints.ts`: gambar meminta warna menurut nama (`tone()`), `scripts/render-tints.ts` menulis `src/theme-tints.css`, dan `scripts/render-art.ts` serta `render-share.ts` membuat satu gambar per warna. `pages.tint` menyimpan pilihannya (kosong = warna asli); `?tint=` berlaku di demo, katalog, dan pembuatan halaman. `test/theme-tints.test.ts` menjaga kontras setiap warna minimal 4,5.

**Kartu kue (T-110).** Format `cake` (`src/views/public/formats/cake.tsx`, `src/cake.css`, `src/client/cake.ts`) hanya untuk kartu ulang tahun. `data-cake` berpindah dari `lit` ke `out`, `cut`, lalu `open`; `--blow` (0 sampai 1) mengikuti lamanya layar ditahan. Tanpa skrip isi kartu tetap terbaca di bawah kuenya. Tombolnya melakukan hal yang sama lewat keyboard.

**Kunci kartu (T-111).** `pages.lock_hash` menyimpan SHA-256 bergaram dari jawaban yang sudah dirapikan (`src/domain/card-lock.ts`), `lock_question` pertanyaannya. Selama terkunci `GET /u/:slug` hanya mengirim halaman pertanyaan. Jawaban yang benar memberi cookie bertanda tangan selama 30 hari (`src/lib/page-pass.ts`, dipakai juga meja check-in) yang terikat pada hash itu, jadi jawaban baru membatalkan semua cookie lama. Alamat berkas foto dan suara tidak ikut dikunci, tetapi baru diketahui setelah kartu terbuka.

**Kartu sebagai gambar (T-053).** Browser pemilik yang menggambar, jadi server tidak menanggung biaya. `GET /dashboard/p/:id/image` (`src/views/public/card-image.tsx`, `src/card-image.css`) berisi satu kartu diam berukuran tetap. `src/client/card-image.ts` menyalinnya ke canvas: SVG dengan warna hasil hitungan, foto menurut bentuk bingkainya, lalu teks baris demi baris; berkas PNG dikirim ke dashboard dengan `postMessage`. `web/src/screens/page/image-section.tsx` memuat halaman itu dalam iframe tersembunyi dan menampilkan hasilnya (`blob:`, hanya diizinkan di CSP dashboard). Kartu hanya boleh memakai yang bisa disalin skrip itu: SVG, foto, warna latar, dan teks; gradien atau bayangan CSS tidak ikut. Acara khusus tamu undangan tidak pernah tampil di gambar.

**PDF cetak (T-054).** Bentuk `a5` dan `a6` memakai kartu dan canvas yang sama, lalu `src/domain/pdf.ts` membungkus pikselnya (RGB, tanpa kompresi yang merusak) menjadi PDF satu halaman tanpa pustaka tambahan. Ukuran di `IMAGE_SIZES` sudah termasuk lebihan 3 mm (`BLEED_MM`); `CropBox` dan `TrimBox` menandai kertas setelah dipotong, jadi pembaca PDF menampilkan ukuran jadi. Karena `<img>` tidak bisa menampilkan PDF, iframe juga mengirim PNG `preview`. Kode QR hanya ada di undangan cetak.

**Video (T-075).** Hanya id video YouTube yang disimpan (`pages.youtube_id`, dibaca dari link oleh `src/domain/youtube.ts`). Halaman menampilkan tombol putar di atas foto sampul; `src/client/video.ts` baru memasang pemutar `youtube-nocookie.com` setelah tamu menekannya, dan mencabutnya saat slide atau lembar buku ditinggalkan. CSP `frame-src` hanya mengizinkan alamat itu.

**Kelola bersama (T-114).** `page_members.role` = `owner` atau `collaborator`. `loadMemberPage` memuat perannya, `ownerOnly` (`src/modules/pages/page-access.ts`) menjaga pembayaran, terbit, nota, domain, dan data tamu. Undangan (`page_invites`) hanya bisa diterima akun dengan alamat email yang diundang, dan barisnya dihapus setelah 14 hari.

**Kode mitra (T-115).** `discounts.partner` dan `commission_percent`. Komisi dihitung dari jumlah yang dibayar dan disimpan di pesanan (`orders.partner_discount_id`, `commission`), juga bila promo yang lebih besar yang akhirnya dipakai. Yang sudah dibayarkan adalah `expenses` berkategori `commission`.

**Foto gratis (T-116).** `src/modules/stock/pexels.ts` memanggil Pexels dari server; pencarian yang sama disimpan 1 jam (batas Pexels 200 per jam). Hanya alamat `images.pexels.com` yang diikuti. Foto yang dipilih disimpan sebagai aset akun, jadi kartu tidak bergantung pada Pexels.

**Photobox (T-117).** `src/client/photobox.ts` menggambar hasilnya di canvas menurut `src/domain/photobox.ts`. Tidak ada yang dikirim sebelum tamu menekan kirim; jalurnya sama dengan foto album.

**Rangkuman (T-118).** Format `wrapped` memakai `StoryFormat` ditambah satu layar per baris `page_numbers`. Tanpa skrip atau dengan gerak dikurangi, angkanya langsung utuh.

**Domain sendiri (T-119).** `src/server/server.ts` menaruh nama host pengunjung di `x-page-host` (kiriman pengunjung selalu dibuang). `servePageDomain` mencari halamannya di `page_domains` dan hanya melayani halaman itu, albumnya, dan file yang tersimpan; alamat lain dialihkan ke situs utama. Domain baru didaftarkan ke Cloudflare setelah lunas dan terbit, lalu diperiksa tiap 15 menit sampai aktif. Domain yang belum dibayar tidak menghalangi orang lain.

**Lagu sendiri (T-120).** `music_tracks.page_id` terisi untuk lagu milik satu halaman; kosong untuk pustaka.

**Cara dibaca dan pembuka (T-130).** `flow` pada kartu adalah `swipe`, `scroll`, `book`, atau `fold`; `opening` (boleh kosong) adalah `envelope` atau `cake`. Pada `scroll` dan `fold` lembar tersusun ke bawah dan boleh punya tinggi sendiri (`hasOwnSizes`); pada yang lain semua setinggi lembar pertama. `canvas.tsx` memilih kerangkanya dan memakai ulang `EnvelopeStage` serta `CakeStage`; gerakannya di `src/client/formats.ts`, gayanya di `src/design.css`. `openingOf` mengabaikan kue di luar kartu ulang tahun. Setelah pembuka, tombol `open` pada halaman yang digulir tidak ditampilkan (`hasOpener`). Buku dan kartu lipat dengan satu lembar tampil sebagai gambar biasa. Tanpa skrip semua lembar tersusun ke bawah. Demo menerima `?flow=` dan `?opening=`.

**Desain per negara (T-131).** Gambarnya di `src/domain/design/country-looks.ts`. `ownSamplesIn` menaruh desain yang akrab bagi suatu bahasa di urutan depan katalog.

**Contoh desain di katalog (T-129).** `ownSamples` di `src/domain/design/samples.ts` menentukan contoh milik tiap momen; gambarnya di `moment-looks.ts` dan `moment-art.ts`. `src/modules/demo/design-demo.tsx` menggambarnya untuk katalog dan demo dengan id tetap. Katalog disimpan di edge untuk semua orang, jadi gayanya diambil dari `/demo/designs/<momen>.<bahasa>.css`, bukan ditulis di halaman dengan nonce. `OF_ONE_MOMENT` hanya ditawarkan di momennya sendiri, dan hanya itu yang masuk sitemap.

**Musik demo (T-127).** Halaman contoh memakai file di `public/assets/music/`, dipilih `demoMusic` di `src/modules/demo/samples.ts`. Alamat lagu yang diawali "/" dipakai apa adanya; yang lain dibaca dari pustaka di `/music/`.

**Perencana pernikahan (T-122).** Berdiri sendiri (`planners` dan lima tabel `planner_*`), gratis, dan tidak perlu halaman. `src/domain/planner.ts` menghitung tugas mundur dari hari pernikahan; kalau waktunya kurang dari setahun, jaraknya dirapatkan. Tanggal disimpan sebagai `YYYY-MM-DD`, jadi zona waktu tidak menggesernya. Mengubah tanggal menggeser tugas yang belum selesai. Siapa pun yang punya link bisa bergabung (maksimal 8); server mengosongkan nominal, catatan vendor, dan pembayaran untuk yang belum diizinkan pemilik (`moneyOnly`, `ownerOnly`). Rencana bisa dihubungkan ke undangan milik sendiri untuk menghitung tamu yang hadir. Job harian mengantre email `plan_payment` 7, 3, dan 1 hari sebelum jatuh tempo; isinya dibaca lagi saat dikirim, jadi yang sudah lunas, dipindah, atau dimatikan tidak terkirim.

**Unggah video (T-113).** Satu file MP4/MOV per halaman, maksimal 2 menit dan 100 MB (`src/domain/video.ts`), di bucket R2 privat sendiri (`VIDEO_R2_*`), kunci `video/<uuid>`. File tidak pernah lewat server kita:

1. `POST /video/upload` mencatat baris `page_videos` (`is_ready = 0`) dan memberi alamat PUT bertanda tangan (30 menit). Ukuran dan jenis file ikut ditandatangani (`src/lib/s3-sign.ts`), jadi R2 menolak file yang lebih besar dari yang disebut. Maksimal 10 unggahan per pengguna per hari.
2. Browser mengirim file langsung ke R2. CORS bucket hanya mengizinkan PUT dari situs ini.
3. `PUT /video/file` memeriksa ukuran dan awal file, lalu memasangnya; video lama dihapus.

Tamu membuka `/video/<uuid>`: setelah status halaman, jadwal buka kartu, dan pembayaran dicek, ia dialihkan ke alamat R2 yang berlaku 6 jam. Lama dan bentuk video diukur browser pemilik, jadi hanya ukuran yang benar-benar dijamin. HEVC ditolak di browser karena tidak bisa diputar di banyak perangkat. Selama video unggahan belum dibayar, tamu melihat link YouTube bila ada. Pekerjaan harian menghapus unggahan yang tidak selesai (1 hari) dan video di draf yang tidak diubah 30 hari dan belum pernah dibayar. Video tidak ikut dicadangkan dan tidak ikut disalin saat halaman digandakan. Tanpa `VIDEO_R2_*` hanya link YouTube yang ditawarkan.

**Pratinjau link (T-083).** `bun run build:share` menyiapkan gambar template, huruf, dan resvg.wasm di `dist/share`; `src/server/share-picture.ts` menggambar `GET /share/:slug/card.png` satu per satu dan menyimpan 80 yang terakhir di memori. Alamatnya memuat sidik isi kartu, jadi perubahan nama, tanggal, atau template memberi gambar baru. Tanpa berkas itu (Cloudflare), route mengalihkan ke `/brand/share.png`.

**Foto HEIC (T-084).** `web/src/lib/read-heic.ts` memakai pembaca bawaan browser, dan baru mengambil `heic-to/csp` bila perlu. Pustaka itu memulai worker dari `blob:`, jadi CSP dashboard mengizinkannya.

**Pustaka yang jarang dipakai (T-077 sampai T-079).** Konfeti, penampil foto, dan peta adalah berkas terpisah di `public/assets`, diambil `src/client/lazy.ts` saat pertama dibutuhkan, jadi kunjungan biasa tidak mengunduhnya. Halaman tamu boleh memuat gambar peta dari `tile.openstreetmap.org` (CSP `img-src`), dan dashboard boleh memanggil pencarian `nominatim.openstreetmap.org` (`connect-src`), satu permintaan setiap tombol cari ditekan.

**Susunan foto.** Lima susunan galeri ada di `src/domain/gallery.ts` dan disimpan di `pages.gallery_layout` (halaman lama `grid`, halaman baru mengikuti jenis momen). `src/views/public/gallery.tsx` menggambar setiap foto sebagai `.photo-card`: alas, garis dalam, dan dua hiasan sudut dari `src/views/scenes/corners.tsx`; tema tanpa hiasan sendiri memakai benda yang bergerak di sampulnya. Warna alas per tema adalah variabel `--mat-*` di `src/gallery.css`. Story dan buku memakai susunan yang sama: grid dan mozaik sampai empat foto per halaman, b-roll satu halaman, sorotan dan tumpukan satu foto per halaman. `src/client/gallery.ts` menggerakkan sorotan dan tumpukan; tanpa skrip fotonya berderet dan bisa digeser. Contoh: `/demo/wedding/bali/scroll?gallery=reel`.

**Layar lebar (T-035).** Mulai lebar 56rem setiap format memakai tata letak desktop di satu blok `@media` dalam `src/formats.css`, dan ukuran huruf ikut membesar dengan jendela. Buku mengikuti arah layar: tegak di layar tegak, mendatar di layar lebar, selalu muat bersama tombolnya. Pratinjau (`web/src/components/screen-preview.tsx`, `/catalog/:occasion/:code?view=phone`) menampilkan halaman pada ukuran aslinya, tidak diperkecil; pilihan HP/Desktop hanya muncul di jendela yang cukup lebar.

## 4a. Email pemberitahuan (T-055)

- Kejadian menulis satu baris ke tabel `emails`; untuk pembayaran, dalam batch yang sama dengan pelunasannya. `dedupe_key` unik, jadi webhook yang datang dua kali tetap menghasilkan satu email.
- `sendEmailsSoon()` mengirim setelah respons keluar (`waitUntil`). Yang gagal dicoba lagi oleh cron 15 menit: jeda 15 menit yang berlipat dua, paling banyak 9 kali (sekitar 2,5 hari), lalu `failed`. Kunci yang sama dikirim ke Resend sebagai `Idempotency-Key`.
- Tabel tidak menyimpan alamat atau isi email. Keduanya dibaca saat mengirim; email yang sudah tidak relevan (halaman ditarik, data tamu sudah dihapus) menjadi `skipped`. Baris yang selesai dihapus setelah 90 hari.
- Bahasa mengikuti `user.locale`, yang dicatat setiap dashboard dibuka. Teks ada di `src/i18n/email-messages.ts`. Negara pengguna tidak dicatat.
- Email "halaman terbit" memuat judul buatan pengguna, jadi hanya dikirim ke alamat yang sudah dikonfirmasi.
- Kartu terjadwal (T-097): cron setiap menit mencari kartu terbit yang baru terbuka dan punya `send_to`, lalu mengantrekan email `card`. Dari tulisan pemilik, email itu hanya memuat nama pengirim, dan nama yang mirip alamat web diganti kalimat umum. Batasnya 3 email per kartu dan 50 per akun dalam 24 jam; pemilik harus sudah mengonfirmasi emailnya sendiri. Aturannya di `src/modules/cards/card-mail.ts`.

## 4b. Cache

- `/assets/*` dan `/app/assets/*`: 1 tahun, `immutable` (`public/_headers`). URL `/assets` diberi `?v=<id deploy>` lewat `assetUrl()`, jadi deploy baru langsung terlihat.
- Landing dan `/pricing`: HTML disimpan di edge 60 detik per bahasa dan per deploy (`edgeCachedHtml`), dan browser memvalidasi dengan ETag. Perubahan harga dari panel admin tampil paling lambat 1 menit kemudian; checkout selalu membaca database.
- Respons lain tanpa aturan sendiri: `private, no-cache`.

## 5. Konfigurasi merek (rebranding)

Nama produk boleh berganti. Supaya rebranding murah:

- Nama, warna utama, logo, alamat email pengirim, dan teks WhatsApp default hanya didefinisikan di `src/config/brand.ts` (dan `public/brand/` untuk logo). Induk logo adalah `public/brand/logo.svg` (PNG di `public/brand/` dibuat darinya); versi sederhana untuk tab browser adalah `public/favicon.svg` (dan `favicon.ico`); versi tanpa latar ada di `Wordmark` (`src/views/marketing/site-shell.tsx`).
- Kode, nama tabel, route, dan nama paket tidak memakai nama produk.
- Domain dibaca dari variabel lingkungan `BASE_URL`.
- Teks UI yang menyebut nama produk memanggil `brand.name`.

Rebranding = ganti `brand.ts`, logo, dan `BASE_URL`, lalu arahkan domain lama ke domain baru dengan redirect 301 supaya link yang sudah tersebar tetap jalan.

**Halaman hukum (T-057).** `/terms`, `/privacy`, dan `/refund` memakai teks di `src/i18n/legal/` (Indonesia yang berlaku, Inggris terjemahan; bahasa lain membaca versi Inggris). Nama dan alamat usaha diisi di `brand.company`, alamatnya hanya sampai kabupaten karena situs dan repo ini publik; selama kosong, halaman menampilkan tanda yang jelas. Ubah `brand.legalDate` setiap teksnya berubah. **Setiap penyedia atau data baru (misalnya pembayaran luar negeri atau analitik) harus ditulis dulu di kebijakan privasi**; analitik atau iklan juga butuh persetujuan cookie.

**Demo di dalam kartu (T-100).** Elemen dengan `data-demo` memuat halaman `/demo/...` aslinya di `iframe` kecil di atas gambarnya (`src/client/card-demo.ts`): sampul dibuka, halaman digulir atau dibalik, lalu tamu memilih hadir; paling banyak satu demo berjalan, tiga putaran. Adegan kecil di beranda (`data-mini`, gaya di `src/landing.css`) hanya bergerak selama terlihat. Keduanya mati bila pengunjung meminta sedikit gerak, dan demo tidak dimuat bila browser menghemat data.

**Mesin pencari dan AI (T-058).** Alamat tetap sebuah halaman adalah path polos untuk Inggris (`DEFAULT_LOCALE`) dan awalan kode bahasa untuk yang lain, misalnya `/fr/pricing` (`sitePath` di `src/lib/languages.ts`; semua tautan di halaman publik harus lewat fungsi ini). Alamat lama `?lang=` dialihkan 301 (`languageAddress`), dan menu bahasa masih memakai `?lang=en` karena path polos mengikuti bahasa browser; `SiteShell` menulis `canonical` dan `hreflang` dari situ. Kata kunci judul ada di `src/i18n/search-texts.ts`, data schema.org di `structured-data.ts` (tanpa rating atau testimoni contoh), dan `/sitemap.xml`, `/robots.txt`, `/llms.txt` di `search.routes.ts`, semuanya dari harga dan template di database. Hanya produksi yang memasang `SEARCH_INDEXING: "on"`; tanpa itu setiap jawaban Worker membawa `X-Robots-Tag: noindex`. Halaman tamu dan demo selalu `noindex`. Halaman satu template hanya masuk pencarian dalam bahasa yang punya teks sendiri (`src/i18n/template-texts.ts`) dan untuk momen yang cocok; selebihnya `noindex, follow`. `brand.siteDate` mengisi `lastmod` di sitemap: ubah saat isi halaman publik berubah. Setelah rilis, `deploy/indexnow.sh` memberi tahu Bing dan mesin lain (bukan Google).

**Panduan (T-069).** `/docs` dan `/docs/<topik>` memakai teks di `src/i18n/help-guides/` (Inggris dan Indonesia; bahasa lain membaca versi Inggris). Nama tombol diambil dari pesan dashboard, dan kata di antara `*bintang*` ditebalkan sebagai nama di layar. Jawaban soal cara bayar sama dengan halaman harga. **Ubah panduannya setiap alur dashboard berubah**; test menjaga kedua bahasa tetap berisi poin yang sama.

**Tentang kami dan blog (T-136, T-137).** `/about`, `/blog`, dan `/blog/<slug>` memakai teks di `src/i18n/articles/` (Indonesia dan Inggris; bahasa lain membaca versi Inggris). Setiap artikel punya tanggal terbit: sebelum hari itu alamatnya 404 dan tidak ada di `/blog`, `/sitemap.xml`, maupun `/llms.txt` (`publishedPosts`). Hari berganti pukul 07.00 WIB (00.00 UTC). Artikel tahun 2027 ada di `src/i18n/articles/2027/<bulan>.ts`, satu `post(slug, tanggal, tampilan, teksIndonesia, teksInggris)` per artikel, dengan format teks yang dijelaskan di `post.ts`. `tampilan` adalah momen, boleh dengan kode template (`wedding/invitation-wayang`): dari situ diambil tiga gambar template yang menuju demonya, gambar untuk dibagikan, dan gambar kecil di daftar. Artikel baru: tambahkan satu `post(...)`; rute, sitemap, dan `/llms.txt` mengikuti. Tautkan hanya ke artikel yang sudah terbit pada tanggalnya (diperiksa `test/articles.test.ts`). Ubah `brand.aboutDate` bila isi `/about` berubah.

**Editor kanvas (T-103).** Satu kartu berisi 1 sampai 10 lembar seukuran (`CardDesign`); tiap lembar adalah daftar elemen selebar 1080 (`src/domain/design/model.ts`); yang terakhir paling depan. Fungsi penyunting bekerja pada satu lembar (`Design`), dan `src/domain/design/sheets.ts` mengambil dan mengembalikan lembar itu ke kartunya. Di editor semua lembar bersusun ke bawah dan yang terdekat ke tengah layar menjadi lembar aktif (`stage.tsx`); bar di atas kanvas (`toolbar.tsx`) berisi alat untuk yang dipilih; di bawah 48rem bar itu menggantikan deretan tab di bawah. Menu *Desain* (`web/src/screens/designs-screen.tsx`, `GET /api/v1/designs`) menampilkan kartu berformat `canvas` milik pengguna dengan lembar pertamanya saja. Di halaman tamu lembar berjejer dan digeser dengan `scroll-snap`; `setupSheets` di `src/client/formats.ts` menambah tombol dan memulai gerakan lembar saat terlihat. Lembar yang kosong atau fotonya belum dibayar tidak dikirim ke tamu. `src/domain/design/style.ts` mengubahnya menjadi CSS, dan dipakai editor (`web/src/screens/design/`, sebagai atribut `style`) maupun halaman tamu (`src/views/public/formats/canvas.tsx`, sebagai `<style nonce>` karena CSP melarang atribut `style`). Karena HTML dan CSS-nya sama, baris teks, huruf Arab, dan gerakannya sama di keduanya; itu sebabnya tidak memakai pustaka `<canvas>` seperti Konva atau Fabric. Ukuran memakai `cqw`, jadi kartu mengecil tanpa skrip. Nilai CSS hanya berasal dari skema (angka, warna heksadesimal, nama dari daftar kita), tidak pernah dari teks bebas. Nama tamu yang panjang mengecilkan hurufnya (`fittedSize`), dengan perkiraan lebar karena server tidak bisa mengukur huruf. Font, hiasan (Fluent Emoji, MIT), dan `design.css` disalin `scripts/build-design.ts` ke `public/assets`; tiap font punya berkas CSS sendiri supaya tamu hanya mengunduh yang dipakai. Gambar dari `/asset/:key` bisa dibuka umum hanya bila dipakai halaman yang terbit. SVG ditolak. Yang ditagih adalah foto yang terpasang di kanvas, sekali per foto, bukan yang diunggah; pada kartu yang sudah terbit, foto tambahan baru terlihat tamu setelah dibayar (`added_at` menentukan urutannya). Teks melengkung dan coretan digambar sebagai SVG di dalam HTML yang sama; gerakan latar 24 elemen kosong yang disebar `src/design.css`. Bidang baru di skema selalu punya nilai bawaan, dan desain dibaca lewat skema, jadi desain lama tetap terbuka. Gambar pratinjau link dibuat browser pemilik (`card-picture.tsx`: HTML kartu di dalam SVG, digambar ke JPEG 1200×630) saat ia menekan "Selesai" atau "Perbarui", karena server tidak punya browser; kartu terjadwal memakai gambar umum sampai terbuka, dan foto yang belum dibayar tidak ikut. Tugas harian menghapus unggahan yang 30 hari tidak dipakai kartu mana pun. Tiga contoh di beranda dibuat `scripts/shoot-own-design.tsx`. Kartu draf tersimpan sendiri; kartu yang sudah terbit baru berubah setelah pemilik menekan "Perbarui".

**Desain sendiri untuk undangan (T-112).** Undangan memakai editor yang sama dengan tab tambahan *Acara*. Nama pemilik acara, tanggal, jam, dan tempat disimpan sebagai penanda (`{{people}}`, `{{date}}`, `{{time}}`, `{{place}}`) dan diisi `src/domain/design/event.ts` dari acara pertama yang boleh dilihat tamu itu, jadi desain tidak pernah ketinggalan dan acara khusus tamu undangan tidak bocor. Ada dua elemen baru: `button` (konfirmasi hadir, peta, kalender, hadiah, ucapan), yaitu tautan biasa ke bagian di bawah desain atau ke luar, dan `countdown`, yang dihitung skrip hitung mundur yang sudah ada. Tombol tanpa tujuan dan hitung mundur yang sudah lewat tidak dikirim ke tamu; di editor muncul peringatan `dead_button`. Elemen lain di lembar bertombol tidak menangkap ketukan (`data-through`). Bagian di bawah desain, di kartu maupun undangan, tidak lagi memakai hiasan template: `src/domain/design/palette.ts` menurunkan warnanya dari latar, huruf, dan tombol desain dengan kontras minimal 4,5:1. Karena gambar pratinjau link memuat nama dan tanggal, mengubah orang atau acara menghapus gambar itu; sampai editor mengirim yang baru, chat memakai gambar buatan server.

**Undangan panjang (T-128).** `flow` pada kartu menentukan cara dibaca: `swipe` (bawaan, jadi desain lama tidak berubah) atau `scroll`. Pada `scroll`, tiap lembar boleh punya `size` sendiri dan lembar pertama adalah sampul: `src/client/formats.ts` menahan sisanya sampai tombol `open` ditekan; tanpa skrip semuanya langsung tampil. Bagian siap pakai disusun `src/domain/design/sections.ts` dari gaya contoh yang dipilih (`look`), dengan ornamen dari `src/domain/design/ornaments.ts` yang digambar `scripts/ornaments.ts` dari templat kita. Nama tiap mempelai dan orang tuanya disimpan sebagai penanda (`{{name1}}`, `{{parents1}}`, dan seterusnya). Galeri tanpa foto tidak tampil bagi tamu. Foto dan bingkai gambarnya satu grup: ketukan memilih fotonya, geseran membawa keduanya (`withFrame`). Bagian Acara di bawah desain tidak tampil bila satu-satunya acara sudah lengkap di desain (nama, tanggal, jam, tempat, alamat, tombol peta dan kalender) dan tidak punya dress code, catatan, atau pin peta. Di layar yang lebih lebar dari lembarnya, latar, pita, dan pemandangan yang membentang penuh diteruskan sampai kedua tepi (`isAcross`); isinya tetap satu kolom selebar paling banyak 36rem, dan sampul tidak lebih tinggi dari layar.

**File daftar tamu (T-071).** `src/domain/guest-sheet.ts` membuat template Excel dan membaca `.xlsx`/`.csv` di browser (`fflate` untuk zip, dimuat saat dipakai). File tidak pernah dikirim ke server; hanya baris "nama<tab>nomor" yang sudah dilihat pemilik yang masuk lewat `/recipients/import`, maksimal 500 baris sekali kirim. Kolom nama dan nomor dicari dari isinya, jadi daftar tanpa template juga terbaca.

## 6. Keamanan

| Ancaman | Kontrol |
| --- | --- |
| Pencurian sesi | Cookie `HttpOnly`, `Secure`, `SameSite=Lax` dari Better Auth |
| CSRF | Cek header `Origin` pada semua POST (`hono/csrf`) |
| XSS | JSX meng-escape semua teks; tanpa `dangerouslySetInnerHTML`; URL pengguna hanya `https://`; header CSP |
| Tebak link penerima | Kode 8 karakter dari 31 simbol ≈ 8,5 × 10¹¹ kombinasi |
| Spam ucapan / RSVP | Turnstile + rate limit per IP-hash + batas panjang teks |
| Brute-force login | Tabel D1 `auth_attempts` (kunci di-hash dengan salt): 10 gagal per email dan 30 gagal per IP dalam 15 menit, 5 pendaftaran per IP per jam, jawab 429. Endpoint HTTP Better Auth `/api/auth/*` tidak dipasang. Pesan error sama untuk email dan kata sandi salah |
| Akses halaman orang lain | Query selalu difilter keanggotaan; selain itu 404 |
| Webhook palsu | Verifikasi tanda tangan; status order hanya berubah dari webhook |
| Upload berbahaya | Cek magic bytes, hanya JPEG/PNG/WebP/MP3, nama acak, `nosniff` |
| Indeks mesin pencari | `noindex` di halaman publik |
| Cache bocor | Hanya `/u/:slug` (tanpa segmen penerima) yang boleh di-cache; halaman personal dirender per request |
| Akun diambil alih lewat login sosial | Akun Google/Apple hanya ditautkan otomatis ke akun email yang sudah dikonfirmasi (`requireLocalEmailVerified`, default Better Auth); kalau belum, login sosial ditolak dengan `account_not_linked` |
| Nama tamu dipalsukan di link | Nama di link tidak dipercaya: sapaan dan RSVP selalu memakai nama dari database untuk kode itu, dan alamat dengan nama lain dialihkan ke nama yang benar |

## 7. Pembayaran (P1)

0. **Tagihan (T-033).** `src/domain/billing.ts` menghitung item yang dipakai halaman (halaman, foto yang tampil setelah 15 pertama, musik, tema premium, penerima > 300, check-in), mengurangi yang sudah dibayar, lalu mengalikan sisanya dengan `prices`. Yang sudah dibayar = `pages.granted_items` + item semua pesanan lunas, jadi satu pembayaran tidak mungkin terhitung dua kali. Halaman hanya bisa terbit bila tagihannya Rp0.
1. Owner menekan Bayar di layar checkout (`/app/pages/:id/checkout`), yang dibuka dari tab Biaya, kepala halaman, atau langkah terakhir stepper. Total yang terlihat ikut dikirim; bila isi halaman sudah berubah, server menolak dengan `bill_changed`. Draf harus lengkap dulu. Invoice yang masih terbuka dengan isi sama dipakai ulang.
2. Server membuat invoice QRIS di Nyecan (`POST /api/v1/invoices`, `external_id` = `orders.public_id`, `callback_url` = webhook Wrenletters, `app` = `wrenletters`), lalu menyimpan `orders` berstatus `pending` dengan rincian item dan harga saat itu, total tagihan, dan `provider_ref`, lalu layar checkout menampilkan `orders.qris` sebagai kode QR (T-087); `checkout_url` milik Nyecan hanya cadangan. Nominal yang dibayar = harga + kode unik Rp1–899 dari Nyecan. Yang dikirim ke Nyecan hanya nominal, nomor pesanan, jenis halaman, dan URL kembali; tidak ada nama, email, atau judul halaman.
3. Webhook masuk: server memverifikasi `X-Signature` = HMAC-SHA256(secret, `X-Timestamp.body`) dengan selisih waktu ≤ 5 menit, mencocokkan `id` invoice dengan `provider_ref` dan `total_amount` dengan total tagihan, menyimpan `payment_events` (idempoten lewat `provider_event_id`), lalu mengubah order ke `paid` dan memberi nomor nota dalam satu `db.batch`. Setelah itu draf yang lengkap dan tidak punya tagihan lain langsung terbit.
4. URL kembali dari Nyecan dan Polar adalah layar checkout, yang hanya membaca status. Pesanan `pending` yang lewat `expires_at` ditampilkan sebagai kedaluwarsa; invoice kedaluwarsa yang tetap dibayar tetap dipenuhi.
5. Respons webhook: 401 untuk tanda tangan salah atau timestamp basi, 200 untuk event yang diproses atau sengaja diabaikan (`ping`, nominal tidak cocok), 5xx bila gagal disimpan sehingga Nyecan mengulang.
6. Tambahan di halaman yang sudah terbit (foto, musik, check-in) baru terlihat tamu setelah dibayar. Watermark hanya ada di pratinjau halaman yang belum lunas. Menghapus isi tidak mengembalikan uang.
7. Jaring pengaman (T-015): cron tiap 15 menit menanyakan ke Nyecan pesanan `pending` yang berumur lebih dari 10 menit (maks. 20 per jalan), memenuhi yang sudah PAID dengan aturan yang sama dengan webhook, dan menandai `expired` bila Nyecan bilang EXPIRED dan sudah lewat 24 jam dari `expires_at`. Admin tetap bisa menekan "Cek ke Nyecan".
8. **Harga per negara (T-061, T-144).** Negara dibaca dari header `CF-IPCountry`. Harga publik dan tagihan memakai IDR di Indonesia, MYR di Malaysia, INR di India, KRW di Korea Selatan, EUR di negara pengguna euro yang tercakup, dan USD di negara lain. Checkout menawarkan IDR, USD, serta mata uang lokal yang sesuai. Pilihan disimpan di cookie `site_currency`. Jika pembeli memilih USD, Malaysia dan India memakai harga `mid`; Indonesia, Korea Selatan, dan negara euro memakai harga `high`. Tabel `prices` menyimpan harga dalam satuan terkecil setiap mata uang. Item gratis berlaku di semua wilayah. Tagihan berbayar mengikuti batas minimum per mata uang di `MINIMUM_BILL`.
9. **Pembayaran lewat Polar (T-067, T-144).** Checkout selain rupiah aktif bila `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, dan `POLAR_PRODUCT_ID` terisi. Jika Polar belum dikonfigurasi, tagihan memakai rupiah. Checkout Polar memakai harga per pesanan yang sudah termasuk pajak. Untuk mata uang lokal, permintaan juga menyertakan harga USD sebagai mata uang akun Polar dan menetapkan mata uang tagihan untuk sesi itu. Polar menampilkan metode sesuai mata uang, negara, nominal, dan perangkat pembeli. Pesanan menjadi lunas melalui webhook `order.paid` di `/api/payments/webhook/polar` (tanda tangan Standard Webhooks) atau pemeriksaan berkala, setelah nominal dan mata uang cocok. Data pembeli di pesan Polar tidak disimpan. Pengembalian dana belum otomatis mengubah status pesanan. `POLAR_SANDBOX=on` memakai akun sandbox terpisah. [Metode pembayaran Polar](https://polar.sh/docs/features/checkout/payment-methods) · [Checkout Sessions](https://polar.sh/docs/features/checkout/session) · [API Checkout 2026-10](https://polar.sh/docs/api-reference/2026-10/checkouts/create-checkout-session)

## 8. Lingkungan dan deploy

| Lingkungan | Database | Perintah |
| --- | --- | --- |
| local | D1 lokal (Miniflare) | `bun run dev` → `wrangler dev` |
| test | SQLite sementara per test | `bun test` |
| staging | D1 `sorai-staging` | Manual: Actions → Deploy → `staging` |
| production | SQLite di VPS | Tag rilis, lalu `deploy/release.sh <tag>` ([DEPLOY-VPS.md](DEPLOY-VPS.md)) |

Rahasia lokal disimpan di `.dev.vars` (tidak di-commit; contoh di `.dev.vars.example`).

Variabel lingkungan dan secret: `BASE_URL`, `BETTER_AUTH_SECRET` (≥ 32 byte), `IP_HASH_SALT`, `TURNSTILE_SECRET` (P1), `NYECAN_API_KEY`, `NYECAN_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` (opsional). Tanpa `RESEND_API_KEY` di `localhost`, email dicetak ke terminal. Binding: `DB` (D1), `MEDIA` (R2).
