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
  templates ||--o{ template_occasions : suits
  pages ||--o{ page_people : features
  pages ||--o{ page_events : schedules
  pages ||--o{ gift_accounts : has
  pages ||--o{ page_stories : tells
  pages ||--o{ media : has
  pages ||--o{ recipients : sends
  recipients ||--o| rsvps : answers
  pages ||--o{ rsvps : collects
  pages ||--o{ wishes : collects
  pages ||--o{ voices : has
  wishes ||--o| voices : says
  pages ||--o{ guest_photos : collects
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
| platform_role | TEXT | `customer` \| `marketing` \| `partner` \| `support_admin` \| `super_admin`, default `customer` |
| notices_seen_at | TEXT | Kabar terbaru di lonceng yang sudah dilihat; NULL = belum ada (T-063) |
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
| tier | TEXT | `free` \| `premium`; premium ditagih sebagai item `theme` (T-033) |
| theme | TEXT | Salah satu `PAGE_THEMES` di `src/domain/themes.ts` (mis. `roses`, `jawa`, `japan`); menentukan warna, gambar, dan animasi sampul |
| is_active | INTEGER | 0/1 |
| sort_order | INTEGER | |

Template dibuat oleh migrasi (id di bawah 1000) atau super admin dari panel (id mulai 1000). Template bawaan juga bisa diubah atau dihapus dari panel, jadi migrasi baru tidak boleh menganggap sebuah template masih ada.

### `template_occasions` (P0)
PK `(template_id, occasion)`. Momen yang paling cocok dengan template; dipakai untuk urutan di pemilih template. Setiap template bisa dipakai untuk semua momen dengan jenis yang sama (undangan atau kartu). Tiap jenis harus punya minimal satu template gratis yang aktif, karena halaman baru mulai di paket gratis.

### `prices` (T-033, T-144)
`code` PK mengikuti daftar item di `src/domain/billing.ts`. Super admin mengubah harga di `amount_idr`, `usd_mid`, `usd_high`, `myr`, `inr`, `krw`, dan `eur`. Semua angka memakai satuan terkecil mata uang masing-masing, termasuk rupiah dan won utuh.

### `plans` (dijual sebelum T-033)
Disimpan untuk pesanan lama yang membeli paket. Tidak lagi membatasi halaman baru.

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
| youtube_id | TEXT | NULL; id video YouTube (T-075) |
| name_font | TEXT | Huruf nama dan judul, default `classic` (T-080) |
| locale | TEXT | Bahasa halaman untuk tamu: `id`, `en`, `ms`, `es`, `pt`, `fr`, `de`, `ar` (RTL), `hi`, `zh`, `ja`, `ko`; default `id` (T-022) |
| rsvp_deadline | TEXT | NULL; hari terakhir RSVP `YYYY-MM-DD`, sampai akhir hari di zona acara pertama (T-025) |
| ask_food_note | INTEGER | 0/1, default 0; RSVP menanyakan catatan makanan/alergi (T-025) |
| music_track_id | INTEGER | FK → music_tracks, NULL; foto sampul ada di `media` (`kind = cover`) |
| checkin_pin_hash | TEXT | NULL; PIN meja penerima tamu, SHA-256 bergaram per halaman (T-007) |
| opens_at, opens_zone | TEXT | NULL, kartu saja; waktu dinding `YYYY-MM-DDTHH:mm` dan zona penerima saat kartu terbuka (T-092) |
| send_to | TEXT | NULL, kartu saja; email penerima tautan saat kartu terbuka, dihapus 30 hari setelah terkirim (T-097) |
| mailed_at | TEXT | NULL; kapan email itu masuk antrean, dikosongkan bila waktu atau alamat diganti (T-097) |
| sign_token | TEXT | UNIQUE NULL, kartu saja; alamat `/sign/<token>` untuk menulis bersama, NULL = tertutup (T-094) |
| suspended_reason | TEXT | NULL |
| published_at, expires_at, archived_at | TEXT | NULL |
| guest_data_purged_at | TEXT | NULL; kapan data tamu dihapus (BR-05, T-014) |
| lock_version | INTEGER | NOT NULL DEFAULT 0; update ditolak (409) bila beda |
| created_at, updated_at | TEXT | NOT NULL |

Index: `pages(status)`. Aturan `kind`–`occasion` dicek di kode dengan satu tabel konstanta, bukan CHECK, agar momen baru tidak butuh migrasi.

Kolom isi dan bentuk halaman:

- `details` (JSON, T-030): isi khas satu momen, misalnya kampus untuk wisuda atau permohonan maaf untuk Idulfitri. Daftar dan batasnya di `src/domain/occasion-content.ts`.
- `format` (T-031): bentuk halaman bagi tamu: `scroll`, `sheet`, `poster`, `envelope`, `fold`, `story`, `ticket`, atau `book`. Pilihan per momen ada di `src/domain/page-formats.ts`. Halaman yang dibuat sebelum T-031 tetap `scroll`.
- `hidden_parts` (T-032): daftar JSON bagian yang dimatikan pemilik, mis. `["quote","rsvp"]`. Bagian yang boleh ada di `src/domain/occasion-content.ts`. Isi bagian itu tidak dihapus.
- `extras` (T-033): daftar JSON tambahan yang dinyalakan pemilik: `checkin`, `recipients`.
- `granted_items` (T-033): item yang boleh dipakai tanpa pesanan: hak halaman dari sebelum T-033 dan item yang sedang gratis saat halaman terbit.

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
| latitude, longitude | REAL | NULL; pin di peta, keduanya atau tidak sama sekali (T-079) |
| dress_code | TEXT | NULL |
| note | TEXT | NULL, ≤ 300, mis. "Tamu pria dan wanita terpisah" (T-025) |
| is_private | INTEGER | 0/1, default 0; hanya tampil untuk penerima di `recipient_events` (T-025) |
| sort_order | INTEGER | |

### `gift_accounts` (P0)
`page_id` FK CASCADE, `kind` (`bank` \| `ewallet` \| `address` \| `link`), `provider` (mis. BCA, DANA), `account_number`, `holder_name`, `sort_order`. Untuk `link` (T-025), `account_number` berisi alamat `https://` (≤ 500) dan `holder_name` kosong.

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

Paling banyak 200 baris per halaman. Foto sampul atau foto orang yang diganti dihapus dari D1 dan R2. Menghapus orang ikut menghapus fotonya. Duplikat halaman tidak menyalin foto.

### `music_tracks` (T-004) — pustaka musik berlisensi (F-23)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| title, artist | TEXT | NOT NULL |
| license | TEXT | NOT NULL, mis. `CC BY 4.0` atau nomor lisensi |
| storage_key | TEXT | UNIQUE; objek R2 `music/<storage_key>`, `audio/mpeg` |
| bytes | INTEGER | |
| is_active | INTEGER | 0/1; lagu nonaktif tidak bisa dipilih atau diputar |

`pages.music_track_id` → `music_tracks` (ON DELETE SET NULL). Lagu ditambahkan admin (T-008), bukan diunggah pengguna.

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

### `recipient_events` (T-025)
`recipient_id` FK → recipients CASCADE, `event_id` FK → page_events CASCADE, PK keduanya. Index `recipient_events(event_id)`. Isinya hanya acara dengan `is_private = 1`; acara lain terbuka untuk semua tamu.

### `rsvps` (P0, undangan saja)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| page_id | INTEGER | FK CASCADE |
| recipient_id | INTEGER | FK → recipients ON DELETE SET NULL; NULL untuk tamu tanpa link |
| name | TEXT | 1–80 karakter |
| attendance | TEXT | `yes` \| `no` \| `maybe` |
| pax | INTEGER | 1–10 jika `yes`, selain itu 0 |
| food_note | TEXT | NULL, ≤ 200; bisa memuat data kesehatan, jadi hanya terlihat anggota halaman dan ikut terhapus bersama RSVP (T-025) |
| created_at, updated_at | TEXT | |

Index unik parsial `ON rsvps(recipient_id) WHERE recipient_id IS NOT NULL`.

### `wishes` (P0)
`page_id` FK CASCADE, `recipient_id` FK SET NULL NULL, `name` (1–80), `message` (0–500; boleh kosong bila ada rekaman), `sticker` NULL (T-076), `kind` `wish`\|`note` (tulisan di kartu bersama, T-094), `is_hidden` 0/1, `ip_hash` (SHA-256 + salt), `created_at`. Index `wishes(page_id, created_at DESC)`.

### `voices` (T-093)
`page_id` FK CASCADE, `wish_id` FK CASCADE UNIQUE NULL (NULL = rekaman pengirim kartu, satu per halaman), `storage_key` UNIQUE, `mime`, `bytes` (≤ 2 MB), `created_at`. Objek R2: `voice/<storage_key>`.

### `guest_photos` (T-095)
`page_id` FK CASCADE, `name` (0–80), `storage_key` UNIQUE, `mime`, `bytes` (≤ 5 MB), `is_shown` 0/1 default 0 (hanya pemilik yang melihat sampai disetujui), `ip_hash`, `created_at`. Maksimal 500 per halaman. Objek R2: `album/<storage_key>`.

## 6. Pembayaran dan audit

### `orders` (T-006)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| public_id | TEXT | UNIQUE, dikirim ke gateway sebagai order id |
| user_id | TEXT | FK → users ON DELETE SET NULL (pesanan disimpan untuk pajak) |
| page_id | INTEGER | FK → pages ON DELETE SET NULL |
| plan_id | INTEGER | FK → plans |
| items | TEXT | JSON rincian `{code, quantity, unitAmount}` saat pesan; `[]` untuk pesanan paket lama (T-033) |
| invoice_number | INTEGER | UNIQUE, nomor nota menurut urutan pembayaran masuk; NULL sampai lunas |
| amount | INTEGER | Jumlah tagihan saat pesan, dalam satuan terkecil mata uang pesanan |
| total_amount | INTEGER | Nominal penyedia pembayaran, termasuk kode unik untuk Nyecan |
| currency | TEXT | `IDR`, `USD`, `MYR`, `INR`, `KRW`, atau `EUR` |
| status | TEXT | Lihat §7 |
| provider | TEXT | `nyecan` atau `polar` |
| provider_ref | TEXT | UNIQUE, ID invoice Nyecan atau sesi checkout Polar |
| checkout_url | TEXT | Halaman bayar penyedia |
| qris | TEXT | Kode QRIS untuk layar bayar sendiri; NULL untuk kartu dan pesanan lama (T-087) |
| paid_at, expires_at | TEXT | |
| created_at, updated_at | TEXT | |

### `contacts` (T-089)
| Kolom | Tipe | Aturan |
| --- | --- | --- |
| user_id | TEXT | PK, FK → user ON DELETE CASCADE |
| stop_token | TEXT | UNIQUE, dipakai link berhenti langganan |
| news_since | TEXT | Kapan izin email promosi diberikan; NULL = tidak |
| whatsapp, whatsapp_since | TEXT | Nomor (angka wa.me) dan kapan izinnya diberikan; nomor dihapus saat izin dicabut |
| birthday | TEXT | `MM-DD`, tanpa tahun |
| updated_at | TEXT | |

### `payment_events` (T-006)
`order_id` FK SET NULL, `provider_event_id` UNIQUE (`X-Event-Id`; webhook ganda diabaikan), `event_type`, `outcome` (`fulfilled` \| `ignored` \| `mismatch`), `payload_json`, `received_at`. Hanya event bertanda tangan valid yang disimpan.

### `audit_logs` (T-008)
`actor_user_id` NULL (tanpa FK, supaya menghapus pengguna tidak terhalang trigger), `action` (`page.suspend`, `page.restore`, `user.role`, `order.reconcile`, `music.add`, `music.toggle`, `price.update`, `template.*`), `entity_type`, `entity_id`, `meta_json`, `created_at`. Hanya INSERT; trigger `BEFORE UPDATE` dan `BEFORE DELETE` menolak perubahan.

### `discounts` (T-098)
`code` (UNIQUE, huruf besar dan angka), `percent` 5–90, `first_day`, `last_day` (`YYYY-MM-DD`; jam mulai dan berakhirnya di `src/domain/discounts.ts`), `max_uses` NULL = tanpa batas (dihitung dari pesanan lunas), `is_public` 1 = promo untuk semua orang, `is_active`. Potongannya menjadi baris `discount` bernilai minus di `orders.items`, dan `orders.discount_id` serta `pages.discount_id` menunjuk ke sini (ON DELETE SET NULL).

### `reviews` (T-099)
Satu ulasan per pelanggan (`user_id` UNIQUE, ikut terhapus bersama akun): `name`, `text`, `locale`, `occasion`, `is_shown` (default 0; kembali 0 setiap kali tulisannya diubah).

### `page_designs` (T-103)
`page_id` (PK, FK → pages ON DELETE CASCADE), `design` (JSON berisi 1 sampai 10 lembar, diperiksa `cardSchema` di `src/domain/design/model.ts`), `lock_version` (simpan dari jendela lama ditolak), `updated_at`, `picture_key` (gambar pratinjau link di penyimpanan, `design/<key>`; salinan kartu memakai berkas yang sama sampai salah satunya diperbarui). Hanya dipakai kartu berformat `canvas`.

### `design_assets` (T-103)
Gambar yang diunggah di editor, milik akun dan bisa dipakai di banyak kartu: `user_id`, `storage_key` UNIQUE, `mime`, `bytes`, `width`, `height`, `created_at`, `last_used_at`. Maksimal 200 per akun. Yang tidak dipakai kartu mana pun dihapus 30 hari setelah `last_used_at`.

### `page_design_assets` (T-103)
`page_id` + `asset_id`, `added_at`: gambar mana dipakai kartu mana. Setiap baris dihitung satu `photo` di tagihan. Ditulis ulang setiap desain disimpan; gambar yang masih dipakai tidak bisa dihapus.

### `traffic_days` (T-105)
Hitungan per hari WIB: `day`, `kind` (`visitors`, `views`, `guest_visitors`, `guest_views`, `page`, `source`, `country`, `device`, `bot`), `name` (kosong untuk total), `count`. Kunci utama ketiganya. Halaman undangan dan kartu hanya dihitung sebagai satu total, tanpa slug; tautan pribadi (`/sign`, `/c`, `/photos`) tidak dihitung.

### `traffic_hours` (T-107)
Isi sama dengan `traffic_days`, tetapi per jam WIB (`hour`, "2026-12-26 13"), untuk tampilan 24 jam.

### `traffic_visitors` (T-105)
`day` + `hash` (SHA-256 bergaram dari hari, IP, dan browser), hanya untuk mengenali orang yang sama pada hari itu.

### `expenses` (T-106)
Pengeluaran yang diisi super admin: `day` (WIB), `category` (`server`, `domain`, `ads`, `fees`, `refund`, `other`), `note`, `amount` dalam satuan terkecil, `currency`. Pemasukan tidak disalin ke sini; dihitung dari `orders`.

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
| `recipients`, `recipient_events`, `rsvps`, `wishes`, `voices` milik tamu, `guest_photos` | File di R2 dihapus dulu, lalu barisnya. Dihapus cron harian 90 hari setelah `archived_at` (maks. 100 halaman per jalan), atau kapan saja oleh pemilik dengan konfirmasi; `pages.guest_data_purged_at` mencatat waktunya (T-014). Masa 90 hari masih [ASUMSI] |
| `traffic_visitors` | Dihapus harian, begitu harinya lewat menurut WIB |
| `traffic_hours` | Dihapus harian setelah 48 jam |
| `traffic_days` | Disimpan; hanya berisi jumlah, tanpa data pribadi |
| `expenses` | Sama dengan `orders`; hanya super admin yang bisa menghapus, dan tercatat di audit log |
| Akun dihapus owner | `deleted_at` diisi; purge permanen + objek R2 dalam 30 hari |
| `orders`, `payment_events` | 10 tahun untuk pajak/akuntansi [ASUMSI, cek dengan akuntan] |
| `audit_logs` | 2 tahun |

## 9. Transaksi dan migrasi

D1 tidak mendukung transaksi interaktif. Perubahan multi-tabel (impor penerima, terbit + audit, pembayaran) dikirim sebagai satu `db.batch([...])`, yang dijalankan D1 secara atomik. Validasi dilakukan sebelum batch dikirim. Migrasi memakai `drizzle-kit generate` lalu `wrangler d1 migrations apply`.
