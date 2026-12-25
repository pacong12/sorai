# Wrenletters

Undangan acara dan kartu ucapan digital dengan link personal untuk setiap penerima. Produksi berjalan di satu VPS (Bun + SQLite, lihat docs/DEPLOY-VPS.md); kode yang sama juga berjalan di Cloudflare Workers + D1.

Dokumentasi produk dan teknis ada di [docs/](docs/README.md).

## Kebutuhan

- [Bun](https://bun.sh) 1.4.5 (lihat `.bun-version`)

## Menjalankan secara lokal

```bash
bun install --frozen-lockfile
cp .dev.vars.example .dev.vars        # lalu isi dengan nilai acak
bun run db:migrate:local
bun run dev                           # http://localhost:8787, dashboard di /app/
bun run seed:local                    # opsional: akun dan halaman contoh (server harus jalan)
```

`seed:local` membuat `pelanggan@sorai.test`, `admin@sorai.test` (super admin), dan `support@sorai.test` (admin support), plus undangan nikah, undangan ulang tahun, dan kartu Idulfitri dengan penerima, RSVP, dan ucapan. Kata sandinya acak dan dicetak di terminal; menjalankannya lagi menghapus lalu membuat ulang data contoh. Script ini menolak URL selain `localhost` (atur `SEED_BASE_URL` bila port lain).

Undangan contoh `budi-ani` sudah dianggap lunas, jadi foto dan musiknya langsung terlihat tamu. Pustaka musik awalnya kosong; lagu ditambahkan lewat panel admin.

Untuk menjadikan akun Anda sendiri super admin di lokal:

```bash
bunx wrangler d1 execute DB --local --command "UPDATE user SET platform_role = 'super_admin' WHERE email = 'anda@contoh.com';"
```

Isi `.dev.vars`:

| Variabel | Isi |
| --- | --- |
| `BETTER_AUTH_SECRET` | Minimal 32 byte acak, mis. `openssl rand -hex 32` |
| `IP_HASH_SALT` | String acak, mis. `openssl rand -hex 16` |
| `RESEND_API_KEY` | Opsional di lokal. Tanpa key, email (link verifikasi dan atur ulang kata sandi) dicetak di terminal `bun run dev` |
| `EMAIL_FROM` | Opsional. Default `Wrenletters <hello@wrenletters.online>`; domainnya harus sudah diverifikasi di Resend |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional. Tombol "Masuk dengan Google" muncul bila keduanya diisi |
| `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` | Opsional. Tombol "Masuk dengan Apple" muncul bila keduanya diisi |
| `NYECAN_API_KEY`, `NYECAN_WEBHOOK_SECRET` | Opsional. Tombol bayar QRIS muncul bila keduanya diisi. Key sandbox diawali `nyc_test_`, live `nyc_live_` |
| `NYECAN_BASE_URL` | Opsional. Default `https://pay.nyecan.store` |

### Login Google dan Apple

Redirect URI untuk kedua penyedia adalah `<BASE_URL>/api/auth/callback/<google|apple>`, mis. `https://wrenletters.online/api/auth/callback/google`.

**Google** (gratis):
1. Buka Google Cloud Console → APIs & Services → OAuth consent screen. Isi nama aplikasi, email dukungan, dan domain.
2. Credentials → Create credentials → OAuth client ID → tipe *Web application*.
3. *Authorized JavaScript origins*: `BASE_URL`. *Authorized redirect URIs*: `<BASE_URL>/api/auth/callback/google`. Untuk lokal tambahkan `http://localhost:8799` dan `http://localhost:8799/api/auth/callback/google`.
4. Salin Client ID dan Client secret ke `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`.

**Apple** (butuh Apple Developer Program berbayar; tidak bisa dicoba di `localhost`, Apple mewajibkan domain HTTPS):
1. Certificates, Identifiers & Profiles → Identifiers → buat *App ID* dengan kemampuan *Sign in with Apple*.
2. Buat *Services ID* (mis. `online.wrenletters.web`), aktifkan Sign in with Apple, isi domain dan Return URL `<BASE_URL>/api/auth/callback/apple`. Services ID ini adalah `APPLE_CLIENT_ID`.
3. Keys → buat key dengan Sign in with Apple, unduh file `.p8`, catat Key ID dan Team ID.
4. Buat client secret: JWT ES256 yang ditandatangani key `.p8` (iss = Team ID, sub = Services ID, aud = `https://appleid.apple.com`, berlaku maksimal 6 bulan). Isi ke `APPLE_CLIENT_SECRET` dan perbarui sebelum kedaluwarsa.

R2: buat bucket `sorai-media-staging` dan `sorai-media` (`bunx wrangler r2 bucket create <nama>`) sebelum deploy pertama. Di lokal, `wrangler dev` memakai R2 tiruan.

Di staging/production, simpan keempat nilai ini sebagai secret Worker (`wrangler secret put GOOGLE_CLIENT_SECRET --env staging`, dst.), bukan di `wrangler.jsonc`.

### Pembayaran Nyecan (QRIS)

1. Dashboard Nyecan → Developer (atau Sandbox untuk uji): salin API key dan webhook secret ke `NYECAN_API_KEY` dan `NYECAN_WEBHOOK_SECRET`.
2. Callback URL webhook di dashboard Nyecan: `<BASE_URL>/api/payments/webhook/nyecan`, mis. `https://staging.wrenletters.online/api/payments/webhook/nyecan`. URL ini harus publik dan HTTPS, jadi `localhost` tidak bisa menerima webhook. Untuk uji lokal pakai tunnel, mis. `bunx wrangler dev` + `cloudflared tunnel --url http://localhost:8799`, lalu isi URL tunnel + path di atas.
3. Di staging/production simpan keduanya dengan `wrangler secret put NYECAN_API_KEY --env staging`, dst.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `bun run dev` | Build CSS/JS dan dashboard, lalu jalankan `wrangler dev` |
| `bun run dev:web` | Vite dev server untuk dashboard (proxy API ke `localhost:8799`) |
| `bun run seed:local` | Isi D1 lokal dengan data dummy lewat dev server |
| `bun run check` | Typecheck, semua test, build aset. Wajib lolos sebelum merge |
| `bun test` | Unit test domain + test HTTP end-to-end di D1 (Miniflare, in-memory) |
| `bun run db:generate` | Buat migrasi baru dari `src/db/schema.ts` |
| `bun run db:migrate:local` | Terapkan migrasi ke D1 lokal |

## Struktur

```
src/
  config/brand.ts   nama, tagline, watermark (satu-satunya tempat merek)
  domain/           aturan murni tanpa I/O
  db/               skema Drizzle
  auth/             Better Auth
  modules/          route + repository per fitur (pages, recipients, responses, auth)
  views/ui/         komponen UI reusable halaman server (pembungkus daisyUI)
  views/            editor dan halaman publik (render di server)
  client/           JS browser: animasi Motion, tombol salin
  styles.css        Tailwind + tema daisyUI (merek dan per momen)
web/                dashboard React + shadcn/ui di /app (sidebar per role)
scripts/            seed-local.ts
drizzle/            migrasi SQL
test/               test domain dan HTTP
```

## Deploy

Produksi: [docs/DEPLOY-VPS.md](docs/DEPLOY-VPS.md). Bagian di bawah ini untuk Cloudflare Workers.

Deploy berjalan manual lewat GitHub Actions → **Deploy** → pilih `staging` atau `production`.

Persiapan sekali per lingkungan:

1. Buat database: `bunx wrangler d1 create sorai-staging` (atau `sorai-prod`), lalu salin `database_id` ke `wrangler.jsonc` pada `env.staging` / `env.production`.
2. Ganti `BASE_URL` di `wrangler.jsonc` dengan domain sebenarnya.
3. Simpan secret Worker:
   ```bash
   bunx wrangler secret put BETTER_AUTH_SECRET --env staging
   bunx wrangler secret put IP_HASH_SALT --env staging
   bunx wrangler secret put RESEND_API_KEY --env staging
   ```
   Verifikasi domain pengirim di Resend (rekaman DNS SPF dan DKIM) sebelum deploy. Di luar `localhost`, tanpa `RESEND_API_KEY` email gagal dikirim dan error-nya tercatat di log Worker.
4. Di GitHub → Settings → Environments, buat `staging` dan `production` dengan secret `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`. Beri `production` aturan *required reviewers*.

Better Auth memakai scrypt untuk hash kata sandi. Proses ini bisa melewati batas CPU 10 ms di paket gratis Workers, jadi gunakan paket Workers Paid.
