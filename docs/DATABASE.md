# Database

Cloudflare D1 (SQLite) di semua lingkungan; lokal memakai D1 emulasi dari `wrangler dev`. Skema ditulis dengan Drizzle ORM. Semua tabel memakai `id INTEGER PRIMARY KEY`, kecuali disebut lain. Waktu sistem disimpan sebagai teks ISO-8601 UTC. Uang disimpan sebagai bilangan bulat Rupiah (`*_idr`).

Kolom **Fase** menandai kapan tabel dibutuhkan.

## 1. ERD

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ page_members : joins
  pages ||--o{ page_members : has
  templates ||--o{ pages : styles
  templates ||--o{ template_occasions : supports
  plans ||--o{ pages : limits
  pages ||--o{ page_people : features
  pages ||--o{ page_events : schedules
  pages ||--o{ gift_accounts : has
  pages ||--o{ page_stories : tells
  pages ||--o{ media : has
  pages ||--o{ recipients : sends
  recipients ||--o| rsvps : answers
  pages ||--o{ rsvps : collects
  pages ||--o{ wishes : collects
  recipients ||--o{ wishes : writes
  users ||--o{ orders : places
  pages ||--o{ orders : for
  plans ||--o{ orders : sells
  orders ||--o{ payment_events : logs
  users ||--o{ audit_logs : acts
```

## 2. Akun dan akses

Tabel akun mengikuti skema bawaan Better Auth (`user`, `session`, `account`, `verification`), ditambah kolom berikut di `user`:

| Kolom | Tipe | Aturan |
| --- | --- | --- |
| platform_role | TEXT | `customer` \| `partner` \| `support_admin` \| `super_admin`, default `customer` |
| deleted_at | TEXT | NULL; soft delete sebelum purge |

Di dokumen ini tabel tersebut disebut `users` dan `sessions`.

### `page_members` (P0)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK → pages ON DELETE CASCADE |
| user_id | TEXT | FK → users ON DELETE CASCADE |
| role | TEXT | `owner` \| `collaborator` \| `receptionist` |
| created_at | TEXT | NOT NULL |

PK `(page_id, user_id)`. Index unik parsial `ON page_members(page_id) WHERE role = 'owner'` menjamin tepat satu owner.

### `auth_attempts` (P0)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| id | INTEGER | PK |
| scope | TEXT | `login_email` \| `login_ip` \| `register_ip` |
| key_hash | TEXT | SHA-256 dengan salt dari email atau IP; nilai aslinya tidak disimpan |
| created_at | TEXT | NOT NULL |

Index `(scope, key_hash, created_at)`. Login gagal mencatat baris `login_email` dan `login_ip`; setiap percobaan daftar mencatat `register_ip`.

## 3. Katalog

### `templates` (P0)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| code | TEXT | UNIQUE, mis. `wedding-klasik` |
| name | TEXT | NOT NULL |
| kind | TEXT | `invitation` \| `card` |
| tier | TEXT | `free` \| `basic` \| `premium`. Gratis: semua paket; basic: paket berbayar; premium: Undangan Premium |
| theme | TEXT | Tema daisyUI di `src/themes.css` (mis. `wedding`, `garden`, `midnight`, `blush`, `sogan`); default `brand` |
| is_active | INTEGER | 0/1 |
| sort_order | INTEGER | |

### `template_occasions` (P0)
PK `(template_id, occasion)`. Menentukan momen yang didukung template (BR-07). Setiap momen harus punya minimal satu template gratis yang aktif, karena halaman baru mulai di paket gratis.

### `plans` (P1; P0 memakai baris `free`)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| code | TEXT | UNIQUE: `free`, `card`, `invitation_basic`, `invitation_premium` |
| kind | TEXT | `invitation` \| `card` \| `any` |
| price_idr | INTEGER | ≥ 0 |
| max_recipients | INTEGER | NULL = tanpa batas |
| max_photos | INTEGER | NOT NULL |
| active_days | INTEGER | Masa aktif setelah acara terakhir / terbit |
| has_watermark, has_music, has_checkin | INTEGER | 0/1; `has_checkin` hanya Undangan Premium (T-007) |
| is_active | INTEGER | 0/1 |

## 4. Halaman

### `pages` (P0)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| slug | TEXT | NOT NULL, UNIQUE, `^[a-z0-9-]{3,40}$` |
| kind | TEXT | `invitation` \| `card` |
| occasion | TEXT | Lihat PRD §2; harus cocok dengan `kind` |
| template_id | INTEGER | FK → templates |
| plan_id | INTEGER | FK → plans |
| status | TEXT | Lihat §7, default `draft` |
| title | TEXT | Judul sampul, mis. "The Wedding of Budi & Ani" |
| sender_name | TEXT | Kartu: "Keluarga Besar Budi"; undangan: opsional ("Yang berbahagia") |
| message | TEXT | Kartu: pesan utama (≤ 1000); undangan: opsional |
| opening_text, closing_text | TEXT | Salam, kutipan, penutup |
| allow_wishes | INTEGER | 0/1, default 1 |
| locale | TEXT | Bahasa halaman untuk tamu: `id`, `en`, `ms`, `es`, `pt`, `fr`, `de`, `ar` (RTL), `hi`, `zh`, `ja`, `ko`; default `id` (T-022) |
| music_track_id | INTEGER | FK → music_tracks, NULL; foto sampul ada di `media` (`kind = cover`) |
| checkin_pin_hash | TEXT | NULL; PIN meja penerima tamu, SHA-256 bergaram per halaman (T-007) |
| suspended_reason | TEXT | NULL |
| published_at, expires_at, archived_at | TEXT | NULL |
| guest_data_purged_at | TEXT | NULL; kapan data tamu dihapus (BR-05, T-014) |
| lock_version | INTEGER | NOT NULL DEFAULT 0; update ditolak (409) bila beda |
| created_at, updated_at | TEXT | NOT NULL |

Index: `pages(status)`. Aturan `kind`–`occasion` dicek di kode dengan satu tabel konstanta, bukan CHECK, agar momen baru tidak butuh migrasi.

### `page_people` (P0) — orang yang ditampilkan
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| role | TEXT | `groom` \| `bride` \| `celebrant` \| `child` \| `host` \| `sender` \| `partner` \| `graduate` (per momen, lihat `src/domain/occasions.ts`) |
| full_name | TEXT | NOT NULL |
| nickname | TEXT | NULL |
| parents_text | TEXT | NULL, mis. "Putra pertama Bpk. Ahmad & Ibu Siti" |
| birth_order_text | TEXT | NULL |
| age | INTEGER | NULL, untuk ulang tahun |
| (foto) | | Di `media` dengan `kind = person` dan `person_id` |
| sort_order | INTEGER | |

### `page_events` (P0, undangan saja)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| title | TEXT | mis. "Akad Nikah", "Pesta Ulang Tahun" |
| starts_at | TEXT | Waktu lokal `YYYY-MM-DDTHH:MM` |
| ends_at | TEXT | NULL = "sampai selesai" |
| timezone | TEXT | Nama zona IANA, mis. `Asia/Jakarta`, `Europe/London`; default formulir `Asia/Jakarta` (T-024) |
| venue_name, address | TEXT | NOT NULL |
| maps_url | TEXT | NULL, wajib `https://` |
| dress_code | TEXT | NULL |
| sort_order | INTEGER | |

### `gift_accounts` (P0)
`page_id` FK CASCADE, `kind` (`bank` \| `ewallet` \| `address`), `provider` (mis. BCA, DANA), `account_number`, `holder_name`, `sort_order`.

### `page_stories` (P0)
`page_id` FK CASCADE, `title`, `happened_on` NULL, `body` (≤ 1000), `media_id` NULL, `sort_order`.

### `media` (T-004)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| kind | TEXT | `cover` (satu per halaman) \| `person` (satu per orang) \| `gallery` |
| person_id | INTEGER | FK → page_people CASCADE; wajib untuk `person` |
| storage_key | TEXT | UNIQUE; UUID acak. Objek R2: `media/<storage_key>` |
| mime | TEXT | `image/jpeg` \| `image/png` \| `image/webp`, ditentukan dari magic bytes |
| bytes | INTEGER | ≤ 5 MB |
| created_at | TEXT | |

Jumlah baris per halaman ≤ `plans.max_photos`. Foto sampul atau foto orang yang diganti dihapus dari D1 dan R2. Menghapus orang ikut menghapus fotonya. Duplikat halaman tidak menyalin foto.

### `music_tracks` (T-004) — pustaka musik berlisensi (F-23)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| title, artist | TEXT | NOT NULL |
| license | TEXT | NOT NULL, mis. `CC BY 4.0` atau nomor lisensi |
| storage_key | TEXT | UNIQUE; objek R2 `music/<storage_key>`, `audio/mpeg` |
| bytes | INTEGER | |
| is_active | INTEGER | 0/1; lagu nonaktif tidak bisa dipilih atau diputar |

`pages.music_track_id` → `music_tracks` (ON DELETE SET NULL). Hanya paket dengan `plans.has_music = 1`. Lagu ditambahkan admin (T-008), bukan diunggah pengguna.

## 5. Penerima, RSVP, ucapan

### `recipients` (P0)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| name | TEXT | 1–80 karakter |
| phone | TEXT | NULL, format internasional tanpa `+`, mis. `628…`, `659…` (T-024) |
| group_label | TEXT | NULL, mis. "Keluarga", "Kantor" |
| code | TEXT | NOT NULL, UNIQUE, 8 karakter acak |
| pax_quota | INTEGER | NULL = default 2 (undangan) |
| sent_at | TEXT | NULL; terakhir kali pemilik menekan "Kirim WA" (F-27) |
| opened_at | TEXT | NULL; pertama kali link personal dibuka (F-27) |
| checked_in_at | TEXT | NULL; waktu tamu ditandai hadir di meja (T-007) |
| checked_in_pax | INTEGER | NULL; jumlah orang yang datang, 1–20 (T-007) |
| created_at | TEXT | NOT NULL |

Index: `recipients(page_id, name)`.

### `rsvps` (P0, undangan saja)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| recipient_id | INTEGER | FK → recipients ON DELETE SET NULL; NULL untuk tamu tanpa link |
| name | TEXT | 1–80 karakter |
| attendance | TEXT | `yes` \| `no` \| `maybe` |
| pax | INTEGER | 1–10 jika `yes`, selain itu 0 |
| created_at, updated_at | TEXT | |

Index unik parsial `ON rsvps(recipient_id) WHERE recipient_id IS NOT NULL`.

### `wishes` (P0)
`page_id` FK CASCADE, `recipient_id` FK SET NULL NULL, `name` (1–80), `message` (1–500), `is_hidden` 0/1, `ip_hash` (SHA-256 + salt), `created_at`. Index `wishes(page_id, created_at DESC)`.

## 6. Pembayaran dan audit

### `orders` (T-006)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| public_id | TEXT | UNIQUE, dikirim ke gateway sebagai order id |
| user_id | TEXT | FK → users ON DELETE SET NULL (pesanan disimpan untuk pajak) |
| page_id | INTEGER | FK → pages ON DELETE SET NULL |
| plan_id | INTEGER | FK → plans |
| amount_idr | INTEGER | Snapshot harga saat pesan |
| total_idr | INTEGER | Yang ditagih Nyecan: harga + kode unik |
| status | TEXT | Lihat §7 |
| provider | TEXT | `nyecan` |
| provider_ref | TEXT | UNIQUE, id invoice Nyecan |
| checkout_url | TEXT | Halaman bayar Nyecan |
| paid_at, expires_at | TEXT | |
| created_at, updated_at | TEXT | |

### `payment_events` (T-006)
`order_id` FK SET NULL, `provider_event_id` UNIQUE (`X-Event-Id`; webhook ganda diabaikan), `event_type`, `outcome` (`fulfilled` \| `ignored` \| `mismatch`), `payload_json`, `received_at`. Hanya event bertanda tangan valid yang disimpan.

### `audit_logs` (T-008)
`actor_user_id` NULL (tanpa FK, supaya menghapus pengguna tidak terhalang trigger), `action` (`page.suspend`, `page.restore`, `user.role`, `order.reconcile`, `music.add`, `music.toggle`), `entity_type`, `entity_id`, `meta_json`, `created_at`. Hanya INSERT; trigger `BEFORE UPDATE` dan `BEFORE DELETE` menolak perubahan.

## 7. State machine

**`pages.status`**

| Dari | Ke | Pemicu |
| --- | --- | --- |
| `draft` | `published` | Owner menerbitkan; syarat AC-02.1 terpenuhi |
| `published` | `draft` | Owner membatalkan terbit |
| `published` | `archived` | `expires_at` lewat (cron harian). Halaman tetap bisa dibuka dalam mode baca; RSVP dan ucapan ditutup (BR-04) |
| `draft`, `published` | `suspended` | Admin, wajib alasan |
| `suspended` | `draft` | Admin memulihkan |
| `archived` | `published` | Owner memperpanjang (bayar) |

**`orders.status`**

| Dari | Ke | Pemicu |
| --- | --- | --- |
| `pending` | `paid` | Webhook sukses + tanda tangan valid |
| `pending` | `expired` | Batas bayar lewat |
| `pending` | `failed` | Webhook gagal |
| `paid` | `refunded` | Super admin |

## 8. Retensi dan penghapusan

| Data | Aturan |
| --- | --- |
| Sesi kedaluwarsa | Dihapus harian |
| `auth_attempts` | Dihapus harian setelah lewat jendela terpanjang (1 jam) |
| `recipients`, `rsvps`, `wishes` | Dihapus cron harian 90 hari setelah `archived_at` (maks. 100 halaman per jalan), atau kapan saja oleh pemilik dengan konfirmasi; `pages.guest_data_purged_at` mencatat waktunya (T-014). Masa 90 hari masih [ASUMSI] |
| Akun dihapus owner | `deleted_at` diisi; purge permanen + objek R2 dalam 30 hari |
| `orders`, `payment_events` | 10 tahun untuk pajak/akuntansi [ASUMSI, cek dengan akuntan] |
| `audit_logs` | 2 tahun |

## 9. Transaksi dan migrasi

D1 tidak mendukung transaksi interaktif. Perubahan multi-tabel (impor penerima, terbit + audit, pembayaran) dikirim sebagai satu `db.batch([...])`, yang dijalankan D1 secara atomik. Validasi dilakukan sebelum batch dikirim. Migrasi memakai `drizzle-kit generate` lalu `wrangler d1 migrations apply`.
