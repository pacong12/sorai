# Arsitektur

## 1. Teknologi

Pilihan utama: **semua berjalan di Cloudflare** (Workers + D1 + R2). Alasannya ada di §2.

| Lapisan | Pilihan | Fungsi |
| --- | --- | --- |
| Hosting | Cloudflare Workers | Menjalankan aplikasi di edge, termasuk server di Jakarta |
| Database | Cloudflare D1 (SQLite) | Data utama |
| ORM & migrasi | Drizzle ORM + drizzle-kit | Skema bertipe, migrasi SQL |
| Penyimpanan file | Cloudflare R2 (binding `MEDIA`) | Foto halaman (`media/…`) dan pustaka musik (`music/…`) |
| Cache | Cloudflare Cache API | Cache halaman publik yang sudah terbit |
| Job terjadwal | Workers Cron Triggers | Arsip halaman kedaluwarsa, purge data, hapus sesi |
| Anti-spam | Cloudflare Turnstile | Form ucapan dan RSVP, tanpa CAPTCHA yang mengganggu |
| Framework HTTP | Hono | Routing, middleware; jalan di Workers dan Bun |
| Tampilan publik | `hono/jsx` (render di server) | Halaman undangan/kartu, login, daftar: cepat dibuka dari WhatsApp, tanpa bundle React |
| Dashboard | React 19 + Vite + React Router, disajikan di `/app` dari Workers Static Assets | Sidebar per role, layar interaktif; memanggil `/api/v1` |
| Komponen dashboard | shadcn/ui (Base UI, MIT), kode disalin ke `web/src/components/ui/`; blok `sidebar-07` dan `dashboard-01` | Sidebar, tabel, dialog, kartu, toast. Mode gelap shadcn (`next-themes`, kelas `.dark`): ikuti sistem sampai pengguna mengklik tombol matahari/bulan, yang langsung berganti terang/gelap; `public/theme-init.js` memasang tema sebelum render agar tidak berkedip (CSP melarang skrip inline) |
| CSS | Tailwind CSS v4 (CLI build) | Satu file CSS kecil |
| Komponen UI server | daisyUI 5 (MIT, CSS saja) dibungkus komponen di `src/views/ui/` | Tombol, form, kartu, list, badge, statistik; tema merek dan tema per momen |
| Animasi | Motion (motion.dev, MIT), versi `motion/mini` + `inView` | Animasi sampul dan bagian yang muncul saat di-scroll di halaman publik; mati bila `prefers-reduced-motion` |
| JS di browser | Satu bundle `src/client/app.ts` (~12 KB) | Animasi, salin rekening |
| Validasi | Zod | Form, query, webhook |
| Auth | Better Auth (email + kata sandi, adapter Drizzle/D1) | Sesi, reset kata sandi, verifikasi email |
| Pembayaran | Nyecan (QRIS) lewat REST API | Invoice QRIS + webhook HMAC-SHA256 (P1) |
| Email | Resend | Verifikasi dan reset (P1) |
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
| GET | `/` | Landing: contoh undangan, momen, cara kerja, fitur, harga. Bahasa dari `?lang=`, cookie `sorai_lang`, atau `Accept-Language` (juga `/harga`) |
| GET | `/harga` | Tabel paket aktif dari `plans` + FAQ |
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
| GET | `/dashboard/p/:id/preview` | Pratinjau. `?template=<id>` mencoba template lain untuk momen yang sama tanpa menyimpan (T-028) |
| GET | `/dashboard/p/:id` dan tab lamanya | Dialihkan ke `/app/pages/:id[/recipients\|responses\|checkin\|plan]` |

### Dashboard SPA dan API JSON (T-009)

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/app/*` | SPA React; path tanpa ekstensi jatuh ke `index.html`. CSP sendiri (`style-src 'unsafe-inline'` untuk komponen React) |
| GET | `/api/v1/session` | Nama, email, status verifikasi, `platformRole` |
| GET/POST | `/api/v1/pages` | Daftar halaman milik pengguna; buat halaman `{occasion, slug}` → `{id}` |
| POST | `/api/v1/account/password` | Ganti kata sandi (sesi lain dicabut; ikut kunci `login_email`) |
| POST | `/api/v1/account/verification` | Kirim ulang link verifikasi (3 per jam) |
| GET | `/api/v1/admin/overview` | Ringkasan sistem; hanya `support_admin` dan `super_admin`, lainnya 404 |
| GET | `/api/v1/admin/pages`, `/users`, `/orders`, `/audit`, `/music` | Daftar admin (maks. 50; audit 100), `?q=` untuk halaman dan pengguna (T-008) |
| POST | `/api/v1/admin/pages/:id/suspend` \| `/restore` | Tangguhkan (alasan 5–300 karakter) atau pulihkan ke draf; ditulis bersama audit log (BR-06) |
| POST | `/api/v1/admin/users/:id/role` | Ubah role; hanya `super_admin` (lainnya 403), tidak untuk akun sendiri |
| POST | `/api/v1/admin/orders/:publicId/reconcile` | Cek status invoice ke Nyecan bila webhook tidak sampai; pemenuhan memakai aturan yang sama dengan webhook |
| POST | `/api/v1/admin/music`, `/music/:id/active` | Unggah MP3 berlisensi (maks. 10 MB, dicek dari byte) dan aktif/nonaktifkan lagu (F-23) |
| GET, PUT | `/api/v1/admin/plans`, `/plans/:id` | Baca paket (staf); ubah nama, harga, batas, fitur, aktif (super admin). Paket gratis tetap Rp0 dan aktif; harga berbayar Rp1.000–Rp99.999.000 (T-017) |
| GET, PUT | `/api/v1/admin/templates`, `/templates/:id` | Baca template (staf); ubah nama, tingkat, urutan, aktif, dan momen (super admin). Momen harus sesuai jenis, dan setiap momen tetap punya template aktif (T-017) |

Pengelolaan satu halaman (T-026) ada di `/api/v1/pages/:id`. Hanya anggota halaman; orang lain mendapat 404. Balasan sukses membawa `{ok}` atau data, balasan gagal `{error: <kode>}`; teksnya diterjemahkan di SPA.

| Metode | Path (setelah `/api/v1/pages/:id`) | Fungsi |
| --- | --- | --- |
| GET | `/` | Halaman, isi, foto, lagu, template, dan syarat terbit yang belum terpenuhi |
| PUT | `/details` | Teks utama; `lockVersion` lama ditolak dengan 409 `conflict` |
| POST | `/publish`, `/unpublish`, `/duplicate` | Ubah status; salin menjadi draf |
| POST, PUT, DELETE | `/people`, `/events`, `/gifts`, `/stories` (`/:rowId`) | Isi halaman |
| POST, DELETE | `/media`, `/media/:id` | Unggah satu foto (multipart: `kind`, `personId`, `file`) dan hapus. Tipe dari magic bytes, ≤ 5 MB, jumlah ≤ `plans.max_photos` (T-004) |
| PUT | `/music`, `/template` | Lagu (`trackId`, `null` = tanpa musik) dan template; yang di atas paket ditolak (T-018) |
| GET, POST | `/recipients`, `/recipients/import` | Daftar dan tambah; impor menyimpan baris yang sah dan mengembalikan baris yang dilewati |
| POST, DELETE | `/recipients/:rid/sent`, `/recipients/:rid` | Tandai terkirim; hapus |
| GET | `/recipients.csv` | Unduh daftar |
| GET, PUT | `/responses`, `/wishes/:wid` | Rekap RSVP; sembunyikan atau tampilkan ucapan |
| GET, PUT, DELETE | `/checkin`, `/checkin/pin` | Rekap kehadiran dan PIN meja (T-007); hash PIN tidak pernah dikirim |
| GET, POST | `/plan`, `/checkout` | Paket dan pesanan; buat invoice QRIS dan kembalikan `checkoutUrl` Nyecan (T-006) |
| POST | `/guest-data/delete` | Hapus data tamu, wajib `{confirm: true}` |

Bahasa dashboard mengikuti cookie `sorai_lang` yang sama dengan landing. Katalognya di `src/i18n/dashboard/<kode>.ts`, dan browser hanya mengunduh bahasa yang dipakai. Panel admin tetap berbahasa Indonesia.

Semua `/api/v1` menjawab JSON: 401 tanpa sesi, 403 bila `Origin` bukan `BASE_URL` pada metode tulis, body tulis wajib `application/json` dan `z.strictObject`.

### Media (T-004)

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/media/:uuid` | Foto. Halaman terbit/arsip: publik, `Cache-Control: public, immutable`. Draf/ditangguhkan: hanya anggota halaman, `private, no-store`. Selalu `nosniff` dan `CSP: sandbox` |
| GET | `/music/:uuid` | Lagu aktif dari pustaka, `audio/mpeg`. Pemutar di halaman publik tidak autoplay |

### Lain
| Metode | Path | Fungsi |
| --- | --- | --- |
| POST | `/api/payments/webhook/nyecan` | Notifikasi Nyecan; dikecualikan dari CSRF form, diautentikasi tanda tangan (T-006) |
| GET, POST | `/c/:slug`, `/c/:slug/login`, `/c/:slug/:code` | Meja penerima tamu: masuk dengan PIN, cari tamu, tandai hadir (T-007) |
| GET | `/c/:slug/:code/qr` | QR tamu (SVG) yang membuka meja untuk tamu itu (T-007) |
| GET | `/app/admin/*` | Panel admin di SPA: halaman, pengguna, pesanan, pustaka musik, audit log (T-008) |
| GET | `/health` | Cek hidup |

### Adegan sampul (T-028)

Tema negara di `src/domain/themes.ts` (`SCENES`) punya gambar sampul di `src/views/scenes/`: beberapa lembar SVG bertumpuk pada panggung 900 × 520. Adegan `3d` memberi setiap lembar jarak sendiri dengan CSS 3D (tanpa WebGL atau pustaka), berdiri seperti kartu pop-up, dan miring mengikuti penunjuk atau guliran. Pengaturan "kurangi gerakan" mematikan animasinya. `scripts/render-art.ts` membuat gambar diamnya untuk pemilih template dan landing. Menambah negara: tambah tema di `themes.ts` dan `themes.css`, gambar adegannya, lalu migrasi template.

## 4b. Cache

- `/assets/*` dan `/app/assets/*`: 1 tahun, `immutable` (`public/_headers`). URL `/assets` diberi `?v=<id deploy>` lewat `assetUrl()`, jadi deploy baru langsung terlihat.
- Landing dan `/harga`: HTML disimpan di edge 60 detik per bahasa dan per deploy (`edgeCachedHtml`), dan browser memvalidasi dengan ETag. Perubahan harga dari panel admin tampil paling lambat 1 menit kemudian; checkout selalu membaca database.
- Respons lain tanpa aturan sendiri: `private, no-cache`.

## 5. Konfigurasi merek (rebranding)

Nama produk boleh berganti. Supaya rebranding murah:

- Nama, domain, tagline, warna utama, logo, alamat email pengirim, dan teks WhatsApp default hanya didefinisikan di `src/config/brand.ts` (dan `public/brand/` untuk logo).
- Kode, nama tabel, route, dan nama paket tidak memakai kata "sorai".
- Domain dibaca dari variabel lingkungan `BASE_URL`.
- Teks UI yang menyebut nama produk memanggil `brand.name`.

Rebranding = ganti `brand.ts`, logo, dan `BASE_URL`, lalu arahkan domain lama ke domain baru dengan redirect 301 supaya link yang sudah tersebar tetap jalan.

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

1. Owner memilih paket di tab Paket. Hanya paket aktif berbayar untuk jenis halaman yang sama (atau `any`) yang bisa dipilih.
2. Server membuat invoice QRIS di Nyecan (`POST /api/v1/invoices`, `external_id` = `orders.public_id`), lalu menyimpan `orders` berstatus `pending` dengan harga snapshot, total tagihan, dan `provider_ref`, dan mengarahkan owner ke `checkout_url`. Nominal yang dibayar = harga + kode unik Rp1–899 dari Nyecan. Yang dikirim ke Nyecan hanya nominal, nomor pesanan, nama paket, dan URL kembali; tidak ada nama, email, atau judul halaman.
3. Webhook masuk: server memverifikasi `X-Signature` = HMAC-SHA256(secret, `X-Timestamp.body`) dengan selisih waktu ≤ 5 menit, mencocokkan `id` invoice dengan `provider_ref` dan `total_amount` dengan total tagihan, menyimpan `payment_events` (idempoten lewat `provider_event_id`), lalu mengubah order ke `paid` dan `pages.plan_id` dalam satu `db.batch`.
4. URL kembali dari Nyecan adalah tab Paket, yang hanya membaca status. Pesanan `pending` yang lewat `expires_at` ditampilkan sebagai kedaluwarsa; invoice kedaluwarsa yang tetap dibayar tetap dipenuhi.
5. Respons webhook: 401 untuk tanda tangan salah atau timestamp basi, 200 untuk event yang diproses atau sengaja diabaikan (`ping`, nominal tidak cocok), 5xx bila gagal disimpan sehingga Nyecan mengulang.
6. Watermark mengikuti `plans.has_watermark` paket halaman (F-21).
7. Jaring pengaman (T-015): cron tiap 15 menit menanyakan ke Nyecan pesanan `pending` yang berumur lebih dari 10 menit (maks. 20 per jalan), memenuhi yang sudah PAID dengan aturan yang sama dengan webhook, dan menandai `expired` bila Nyecan bilang EXPIRED dan sudah lewat 24 jam dari `expires_at`. Admin tetap bisa menekan "Cek ke Nyecan".

## 8. Lingkungan dan deploy

| Lingkungan | Database | Perintah |
| --- | --- | --- |
| local | D1 lokal (Miniflare) | `bun run dev` → `wrangler dev` |
| test | SQLite sementara per test | `bun test` |
| staging | D1 `sorai-staging` | Manual: Actions → Deploy → `staging` |
| production | D1 `sorai-prod` + R2 | Manual: Actions → Deploy → `production`, dengan persetujuan reviewer |

Rahasia lokal disimpan di `.dev.vars` (tidak di-commit; contoh di `.dev.vars.example`).

Variabel lingkungan dan secret: `BASE_URL`, `BETTER_AUTH_SECRET` (≥ 32 byte), `IP_HASH_SALT`, `TURNSTILE_SECRET` (P1), `NYECAN_API_KEY`, `NYECAN_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` (opsional). Tanpa `RESEND_API_KEY` di `localhost`, email dicetak ke terminal. Binding: `DB` (D1), `MEDIA` (R2).
