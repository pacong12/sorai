# Role dan Izin

Ada dua jenis role:

- **Role platform** (`users.platform_role`): berlaku di seluruh aplikasi.
- **Role halaman** (`page_members.role`): berlaku pada satu halaman (undangan atau kartu).

Penerima dan pengunjung tidak punya akun.

## 1. Daftar role

| Role | Jenis | Fase | Siapa | Kebutuhan utama |
| --- | --- | --- | --- | --- |
| Pengunjung | tanpa akun | P0 | Calon pelanggan | Melihat contoh template per momen dan harga, mendaftar |
| Penerima | tanpa akun | P0 | Tamu undangan atau penerima kartu | Membuka halaman di HP; undangan: tahu waktu & lokasi, RSVP; semua: ucapan, salin rekening |
| Pemilik (`owner`) | halaman | P0 | Pembuat halaman | Mengisi data, menerbitkan, mengelola penerima, mengirim via WA, melihat rekap |
| Kolaborator (`collaborator`) | halaman | P2 | Keluarga, panitia | Menambah penerima dan mengirim link tanpa mengubah data inti atau pembayaran |
| Penerima tamu (`receptionist`) | halaman | P1 | Petugas meja tamu (undangan saja) | Memindai QR, mencari tamu, menandai check-in |
| Pelanggan (`customer`) | platform | P0 | Semua akun biasa | Default untuk pendaftar baru |
| Marketing (`marketing`) | platform | P1 | Tim Wrenletters | Membuat kartu dan undangan contoh untuk promosi; terbit tanpa bayar |
| Partner (`partner`) | platform | P2 | WO / reseller / percetakan | Mengelola banyak halaman klien, tagihan grosir |
| Admin support (`support_admin`) | platform | P1 | Staf CS | Mencari pengguna, membantu kendala, melihat pesanan, moderasi |
| Super admin (`super_admin`) | platform | P1 | Pemilik bisnis | Semua izin admin + harga, template, manajemen admin |

## 2. Kebutuhan rinci per role

### Penerima
- Membuka link tanpa login dan tanpa install aplikasi.
- Melihat namanya sendiri di sampul (link personal).
- Undangan: membuka Google Maps dengan satu ketukan; mengisi RSVP dalam ≤ 3 ketukan dan bisa mengubahnya.
- Semua: mengirim ucapan balasan; menyalin nomor rekening dengan satu ketukan.
- (P1) Menyimpan acara ke kalender, menunjukkan QR saat datang.

### Pemilik
- Membuat undangan dari HP dalam satu sesi; kartu dalam ≤ 10 menit.
- Mengelola beberapa halaman dari satu dashboard.
- Pratinjau sebelum terbit.
- Menempel daftar penerima dari Excel/Google Sheets.
- Mengirim satu per satu lewat WA dengan teks yang bisa diedit.
- Undangan: melihat siapa sudah RSVP dan siapa belum.
- Menyembunyikan ucapan atau mematikan fitur ucapan.
- Menghapus halaman, akun, dan semua data (hak UU PDP).
- Mengekspor penerima ke CSV dan menduplikat halaman.
- (P1) Membayar, upload foto, mengundang penerima tamu.

### Penerima tamu (T-007)
- Masuk lewat link meja `/c/<slug>` dengan PIN 6 angka dari pemilik, tanpa akun. Sesi meja berlaku 12 jam dan berakhir saat pemilik mengganti atau menutup PIN.
- Memindai QR tamu dengan kamera HP (QR membuka halaman tamu di meja) atau mencari nama/kode; melihat jumlah orang dari RSVP.
- Menandai hadir dengan jumlah orang, atau membatalkan check-in.
- Melihat total tamu dan orang yang sudah hadir; tidak melihat nomor HP.
- Belum ada mode luring: check-in butuh koneksi (utang teknis).

### Marketing (T-102)
- Membuat dan mengelola halamannya sendiri lewat dashboard pelanggan yang sama. Semua item (foto, musik, tema premium, check-in, album) tanpa tagihan, tanpa pesanan, jadi tidak masuk rekap pembayaran.
- Hanya super admin yang memberi role ini. Bila dicabut, halamannya kembali mengikuti aturan bayar: yang belum dibayar tidak lagi terlihat tamu.
- Tidak punya akses admin dan tidak bisa membuka halaman orang lain.
- Isinya contoh: tidak boleh memakai data tamu asli.

### Admin support (T-008)
- Mencari pengguna (nama, email) dan halaman (alamat, judul, email pemilik).
- Melihat 50 pesanan terbaru dan meminta status langsung ke Nyecan bila webhook tidak sampai.
- Melihat dan mengunduh kontak pelanggan yang memberi izin promosi: hanya super admin, unduhannya tercatat.
- Mengunduh rekap semua pembayaran (CSV, memuat nama dan email pembeli): hanya super admin, dan tercatat di riwayat.
- Menangguhkan atau memulihkan halaman dengan alasan tertulis; pemilik melihat alasannya di editor.
- Mengelola pustaka musik berlisensi.
- Melihat trafik situs (T-105): hanya jumlah, tanpa data orang.
- Membaca ulasan pelanggan dan menentukan mana yang tampil di beranda (T-099); isinya tidak bisa diubah admin.
- Setelah masuk langsung ke Ringkasan admin. Menu Halaman saya dan Akun milik pelanggan tidak tampil; ganti kata sandi lewat menu nama di bawah sidebar. Berlaku juga untuk super admin.
- Tidak bisa melihat kata sandi, tidak bisa mengubah harga atau role.
- Setiap tindakan tercatat di `audit_logs` (append-only) dan terlihat di layar Audit log.

### Super admin (T-008)
- Semua izin admin support, ditambah mengubah role pengguna lain (tidak untuk akun sendiri).
- Ubah harga dan template dari panel (T-017); admin support hanya melihat.
- Melihat keuangan, mencatat pengeluaran, dan mengunduh buku kas (T-106); admin support tidak melihat menunya. Setiap perubahan dan unduhan tercatat.
- Membuat, mengubah, menghentikan, dan menghapus kode diskon atau promo (T-098); admin support hanya melihat. Kode yang sudah dipakai membayar tidak bisa dihapus.
- Belum ada (menyusul): refund; metrik bisnis.

### Partner (P2)
- Membuat halaman atas nama klien, lalu menyerahkan kepemilikan ke klien.
- Branding partner di footer halaman (opsional).
- Tagihan bulanan berdasarkan jumlah halaman aktif.

## 3. Matriks izin

`✓` diizinkan · `–` ditolak · `S` hanya halaman miliknya / yang ia ikuti

| Aksi | Penerima | Owner | Kolab. | Resepsionis | Partner | Support | Super |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lihat halaman terbit | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pratinjau halaman belum terbit | – | S | S | – | S | ✓ | ✓ |
| Kirim RSVP (undangan) / ucapan | ✓ | ✓ | ✓ | – | – | – | – |
| Ubah orang, acara, pesan | – | S | – | – | S | – | – |
| Terbitkan / batal terbit | – | S | – | – | S | – | – |
| Kelola penerima | – | S | S | – | S | – | – |
| Lihat nomor HP penerima | – | S | S | – | S | ✓¹ | ✓¹ |
| Lihat rekap RSVP & ucapan | – | S | S | S² | S | ✓ | ✓ |
| Kirim foto ke album acara | ✓ | ✓ | ✓ | – | – | – | – |
| Setujui, sembunyikan, hapus, unduh foto tamu | – | S | S | – | S | – | – |
| Sembunyikan ucapan | – | S | S | – | S | ✓ | ✓ |
| Check-in tamu | – | S | S | S | S | – | – |
| Bayar tagihan halaman | – | S | – | – | S | – | – |
| Undang kolaborator / resepsionis | – | S | – | – | S | – | – |
| Hapus halaman & data | – | S | – | – | – | – | ✓ |
| Tangguhkan halaman | – | – | – | – | – | ✓ | ✓ |
| Refund | – | – | – | – | – | – | ✓ |
| Kelola harga, template | – | – | – | – | – | – | ✓ |
| Kelola admin | – | – | – | – | – | – | ✓ |

¹ Hanya saat menangani tiket support, dan tercatat di audit log.
² Hanya jumlah check-in serta nama dan jumlah orang; tanpa nomor HP.

## 4. Aturan penegakan

- Izin dicek di server pada setiap request; UI hanya menyembunyikan tombol.
- Akses ke halaman milik orang lain mengembalikan **404**, bukan 403, supaya keberadaan halaman tidak bocor.
- Role platform hanya bisa diubah oleh `super_admin`.
- Setiap halaman wajib punya tepat satu `owner`.
- Role `receptionist` hanya bisa diberikan pada halaman berjenis `invitation`.
