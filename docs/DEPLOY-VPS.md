# Menjalankan di VPS

Produksi berjalan di satu VPS sebagai satu container Bun. Kode aplikasinya sama dengan versi Cloudflare Workers; yang berbeda hanya `src/server/`:

| Di Cloudflare | Di VPS |
| --- | --- |
| D1 | Satu file SQLite, `/data/db.sqlite` (`sqlite-d1.ts`) |
| R2 | Folder `/data/files` (`file-bucket.ts`) |
| Static assets | Folder `public/`, dengan aturan cache dari `public/_headers` (`static-files.ts`) |
| Cron Triggers | Pengatur waktu di dalam proses (`main.ts`), jadwalnya di `src/crons.ts` |
| `wrangler d1 migrations apply` | Otomatis saat container mulai (`migrate.ts`) |

Jalankan **satu** container saja: jadwal dan SQLite tidak dirancang untuk dua proses.

`bun run test:server` menjalankan seluruh test di atas SQLite dan folder ini; CI menjalankannya bersama test D1.

## Pasang pertama kali

1. DNS di Cloudflare: rekaman `A` untuk `wrenletters.online` dan `www` ke alamat VPS, **Proxied**. Mode SSL/TLS: **Full (strict)**.
2. Di VPS, sebagai user `deploy`: clone repo ke folder tujuan, lalu buat `.env` (izin 600):
   ```bash
   BASE_URL=https://wrenletters.online
   SEARCH_INDEXING=on
   BETTER_AUTH_SECRET=   # openssl rand -hex 32
   IP_HASH_SALT=         # openssl rand -hex 32
   RESEND_API_KEY=
   NYECAN_API_KEY=
   NYECAN_WEBHOOK_SECRET=
   POLAR_ACCESS_TOKEN=
   POLAR_WEBHOOK_SECRET=
   POLAR_PRODUCT_ID=
   BACKUP_URL=
   BACKUP_TOKEN=
   BACKUP_KEY=
   VIDEO_R2_ACCESS_KEY_ID=
   VIDEO_R2_SECRET_ACCESS_KEY=
   VIDEO_R2_ENDPOINT=    # https://<account id>.r2.cloudflarestorage.com
   VIDEO_R2_BUCKET=
   PEXELS_API_KEY=       # opsional, https://www.pexels.com/api
   CUSTOM_DOMAIN_TOKEN=  # opsional, lihat Domain sendiri
   CUSTOM_DOMAIN_ZONE=
   CUSTOM_DOMAIN_TARGET=
   ```
   Jangan mengganti `BETTER_AUTH_SECRET` dan `IP_HASH_SALT` setelah ada pengguna. Login Google/Apple: lihat README.
   Akun Nyecan dipakai bersama aplikasi lain milik perusahaan: API key dan webhook secret-nya sama, dan setiap tagihan membawa `callback_url` sendiri. Bila kunci diganti di dashboard Nyecan, ganti di semua aplikasi itu.
3. `deploy/release.sh v0.1.0`
4. Salin `deploy/nginx.conf` ke `/etc/nginx/sites-available/wrenletters.online`, aktifkan, `nginx -t`, muat ulang, lalu `certbot --nginx`. Hanya alamat Cloudflare yang boleh masuk (`cloudflare-only.conf`), karena batas percobaan login memercayai header `CF-Connecting-IP`.

## Video

Unggah video (T-113) memakai bucket R2 privat dan token R2 dengan izin Object Read & Write **hanya untuk bucket itu**. Pasang CORS supaya browser boleh mengirim file: `bunx wrangler r2 bucket cors set <bucket> --file cors.json`, dengan `{"rules":[{"allowed":{"origins":["https://wrenletters.online"],"methods":["PUT"],"headers":["content-type"]},"maxAgeSeconds":3600}]}`. Video tidak ikut cadangan harian.

## Gambar Pinterest

Gambar untuk Pinterest (T-150) ada di `/var/www/wrenletters-pins` dan dilayani nginx di `/pin/<nama file>`, di luar aplikasi. Pinterest mengambil gambar dari alamat itu saat pin dibuat, dan jadwalnya sampai akhir 2029. Jadi blok `location ^~ /pin/` di `deploy/nginx.conf` dan folder itu harus tetap ada. Folder ini tidak ikut rilis maupun cadangan harian; di server baru, buat foldernya dan unggah ulang gambarnya dengan izin baca untuk semua (`644`).

## Domain sendiri

Fitur ini (T-119) tersembunyi sampai ketiga `CUSTOM_DOMAIN_*` terisi. **Belum pernah diuji dengan domain sungguhan**; uji satu domain dulu sebelum membukanya untuk pelanggan.

1. Cloudflare → zona `wrenletters.online` → SSL/TLS → Custom Hostnames: aktifkan Cloudflare for SaaS (periksa kuota gratis dan biayanya di sana), dan buat record proxied, misalnya `pages.wrenletters.online`, sebagai *fallback origin*.
2. Buat token API dengan izin **Zone → SSL and Certificates → Edit** hanya untuk zona ini. Isi `CUSTOM_DOMAIN_TOKEN`, id zona di `CUSTOM_DOMAIN_ZONE`, dan `pages.wrenletters.online` di `CUSTOM_DOMAIN_TARGET`.
3. nginx: domain pelanggan datang dengan `Host` miliknya sendiri, jadi perlu blok `server` dengan `default_server` di port 443 yang memakai sertifikat yang sudah ada, `cloudflare-only.conf`, dan `location /` yang sama. Periksa dulu dengan `nginx -T | grep default_server` bahwa aplikasi lain di server ini tidak memakainya.

## Rilis berikutnya

Buat tag dan GitHub Release dari `main`, lalu di VPS: `deploy/release.sh <tag>`. Skrip menyalin database dulu, dan kembali ke versi sebelumnya bila versi baru tidak sehat. Migrasi yang sudah jalan tidak ikut mundur; salinannya ada di `/data/before-<tag>-*.sqlite` (dihapus otomatis setelah 14 hari, saat ada rilis baru).

## Cadangan

Setiap hari pukul 18.00 UTC database disalin ke `/data/backups/`, disimpan 14 hari. Salinan ini ada di disk yang sama.

Bila `BACKUP_URL`, `BACKUP_TOKEN`, dan `BACKUP_KEY` terisi, salinan itu beserta foto dan musik juga dikirim ke luar VPS (T-090):

- Isinya dikunci (AES-256-GCM) di server sebelum dikirim. **Tanpa `BACKUP_KEY` cadangan tidak bisa dibuka oleh siapa pun**, jadi simpan kunci itu juga di luar VPS.
- Tujuannya bucket R2 `wrenletters-backup`, lewat Worker kecil di `backup-worker/`. Kunci server hanya bisa menambah: tidak bisa membaca, menimpa, atau menghapus. Kunci baca (`BACKUP_READ_TOKEN`) tidak pernah ditaruh di server.
- Bucket menghapus sendiri: database setelah 14 hari, file setelah 30 hari. File yang masih ada dikirim ulang setiap 20 hari, jadi foto yang dihapus pelanggan hilang dari cadangan paling lama 30 hari kemudian.
- Bila gagal, email dikirim ke alamat bantuan.

Jalankan sekarang juga: `docker exec wrenletters-web-1 bun server.js backup`.

Memulihkan, dari laptop yang punya `BACKUP_URL`, `BACKUP_READ_TOKEN`, dan `BACKUP_KEY`: `bun run backup:restore <folder kosong>`. Skrip mengambil cadangan terbaru, memeriksa database, dan menyebut foto yang kurang. Hentikan aplikasi, salin isi folder itu ke volume `wrenletters_data` (`db.sqlite` dan `files/`, milik pengguna `bun`; hapus `db.sqlite-wal` dan `db.sqlite-shm` yang lama), lalu jalankan lagi. Data yang dihapus setelah cadangan itu dibuat akan muncul kembali dan harus dihapus lagi.

Memasang dari awal: buat bucket, aturan `lifecycle` untuk `db/` (14 hari) dan `files/` (30 hari), `bunx wrangler deploy --config backup-worker/wrangler.jsonc`, lalu `wrangler secret put` untuk `WRITE_TOKEN` (sama dengan `BACKUP_TOKEN`) dan `READ_TOKEN`.
