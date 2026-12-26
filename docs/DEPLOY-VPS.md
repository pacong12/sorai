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
   ```
   Jangan mengganti `BETTER_AUTH_SECRET` dan `IP_HASH_SALT` setelah ada pengguna. Login Google/Apple: lihat README.
   Akun Nyecan dipakai bersama aplikasi lain milik perusahaan: API key dan webhook secret-nya sama, dan setiap tagihan membawa `callback_url` sendiri. Bila kunci diganti di dashboard Nyecan, ganti di semua aplikasi itu.
3. `deploy/release.sh v0.1.0`
4. Salin `deploy/nginx.conf` ke `/etc/nginx/sites-available/wrenletters.online`, aktifkan, `nginx -t`, muat ulang, lalu `certbot --nginx`. Hanya alamat Cloudflare yang boleh masuk (`cloudflare-only.conf`), karena batas percobaan login memercayai header `CF-Connecting-IP`.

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
