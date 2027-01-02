import type { LegalTexts } from "../legal-texts";

export const id: LegalTexts = {
  updated: "Berlaku mulai",
  contact: "Hubungi kami",
  missingName: "[nama usaha belum diisi]",
  missingAddress: "[alamat usaha belum diisi]",
  languageNote: "",
  terms: ({ brand, company, address, email }) => ({
    title: "Syarat layanan",
    intro: `Syarat ini mengatur pemakaian ${brand}, aplikasi online berbayar untuk membuat undangan digital dan kartu ucapan. Dengan membuat akun atau membayar, Anda menyetujuinya.`,
    sections: [
      ["Siapa kami", [`${brand} dikelola oleh ${company}, beralamat di ${address}. Anda bisa menghubungi kami di ${email}.`]],
      ["Akun", ["Anda bisa mengundang orang lain untuk mengisi halaman bersama. Mereka melihat isi dan daftar tamunya, jadi undang hanya orang yang Anda percaya. Pembayaran dan penerbitan tetap pada pemilik halaman.", "Anda harus berusia minimal 18 tahun, atau memakai layanan ini dengan izin orang tua atau wali.", "Isi data yang benar dan jaga kata sandi Anda. Beri tahu kami kalau akun Anda dipakai orang lain."]],
      [
        "Harga dan pembayaran",
        [
          "Membuat halaman dan melihat pratinjaunya gratis. Anda membayar sekali untuk setiap halaman saat menerbitkannya, sesuai isi yang dipakai. Tidak ada langganan.",
          "Kode diskon atau promo menurunkan harga sampai hari terakhirnya, atau sampai kuotanya habis. Diskon tidak digabung, tidak bisa ditukar uang, dan tidak mengubah yang sudah dibayar. Harga yang dicoret adalah harga normal kami.",
          "Harga yang berlaku adalah yang tampil saat Anda membayar. Nominal QRIS memuat tambahan kecil sebagai kode unik supaya pembayaran Anda dikenali; rinciannya ada di nota.",
          "Pembayaran rupiah memakai QRIS lewat Nyecan. Untuk pembayaran dalam mata uang lain, penjual resminya (merchant of record) adalah mitra kami Polar Software, Inc.: Polar menjual kepada Anda, memungut pajak yang berlaku, dan mengirim tanda terimanya sendiri. Syarat pembeli dari Polar juga berlaku.",
          "Isi yang ditambahkan setelah halaman terbit ditagih terpisah. Ketentuan uang kembali ada di halaman Pengembalian dana.",
        ],
      ],
      [
        "Masa aktif halaman",
        [
          "RSVP dan ucapan terbuka sampai 1 tahun setelah acara terakhir untuk undangan, atau 90 hari setelah terbit, atau setelah terbuka bila Anda mengatur waktunya, untuk kartu ucapan. Setelah itu halaman diarsipkan: tetap bisa dibuka, tetapi tidak menerima jawaban baru.",
          `Halaman bisa dibuka selama layanan ${brand} berjalan. Kalau layanan ini dihentikan, kami memberi tahu Anda lewat email paling lambat 90 hari sebelumnya.`,
        ],
      ],
      [
        "Isi yang Anda unggah",
        [
          "Foto, teks, dan data yang Anda masukkan tetap milik Anda. Anda mengizinkan kami menyimpan dan menampilkannya hanya untuk menjalankan layanan ini.",
          "Pastikan Anda berhak memakai isi tersebut, termasuk izin dari orang yang ada di foto dan dasar yang sah untuk memasukkan nama serta nomor tamu.",
          "Lagu yang Anda unggah sendiri hanya boleh lagu yang berhak Anda pakai di halaman yang bisa dibuka orang lain. Pemegang hak bisa menulis kepada kami, dan lagunya kami hapus bila keberatannya benar.",
          "Desain dan musik yang kami sediakan boleh dipakai di halaman Anda, tetapi tidak boleh diambil untuk dijual atau dipakai di luar layanan ini.",
        ],
      ],
      ["Yang tidak boleh dilakukan", [["Menipu, menyamar sebagai orang lain, atau mengumpulkan uang dengan alasan palsu.", "Mengunggah isi yang melanggar hukum, hak cipta, atau privasi orang lain, serta isi pornografi, kebencian, atau kekerasan.", "Mengirim pesan massal yang tidak diinginkan penerimanya.", "Mengganggu, membobol, atau membebani sistem kami."], "Halaman yang melanggar bisa kami tangguhkan, dan alasannya kami tampilkan kepada pemiliknya."]],
      ["Hadiah untuk tuan rumah", [`Nomor rekening atau e-wallet di undangan diisi oleh pemilik halaman. Uangnya dikirim langsung ke pemilik rekening. ${brand} tidak menerima, menyimpan, atau meneruskan uang itu, dan tidak memeriksa nomor tersebut. Ini bukan layanan penggalangan dana atau donasi.`]],
      ["Tanggung jawab kami", ["Kami berusaha menjaga layanan tetap berjalan, tetapi tidak bisa menjamin tidak pernah ada gangguan. Periksa kembali nama, tanggal, dan alamat sebelum membagikan halaman.", "Sejauh diizinkan hukum, tanggung jawab kami atas kerugian terkait satu halaman paling banyak sebesar yang Anda bayar untuk halaman itu. Hak Anda sebagai konsumen menurut hukum tetap berlaku."]],
      ["Berhenti memakai layanan", [`Anda bisa berhenti kapan saja. Untuk menghapus akun beserta halamannya, tulis ke ${email} dari alamat email akun Anda.`]],
      ["Perubahan dan hukum yang berlaku", ["Kalau syarat ini berubah dengan dampak penting bagi Anda, kami memberi tahu lewat email atau dashboard sebelum berlaku. Halaman yang sudah dibayar tetap mendapat apa yang dijanjikan saat dibayar.", "Syarat ini tunduk pada hukum Indonesia. Kita berusaha menyelesaikan masalah lewat musyawarah lebih dulu."]],
    ],
  }),
  privacy: ({ brand, company, address, email }) => ({
    title: "Kebijakan privasi",
    intro: "Halaman ini menjelaskan data apa yang kami simpan, untuk apa, berapa lama, dan apa hak Anda. Kami tidak menjual data dan tidak memakai pelacak iklan.",
    sections: [
      ["Siapa yang bertanggung jawab", [`${company}, beralamat di ${address}, mengelola ${brand}. Untuk pertanyaan tentang data pribadi, tulis ke ${email}.`, "Untuk daftar tamu, pemilik halaman menentukan siapa yang dimasukkan. Kami menyimpan dan memprosesnya atas permintaan pemilik halaman."]],
      [
        "Data pemilik akun",
        [
          [
            "Nama, alamat email, kata sandi dalam bentuk acak (hash), dan bahasa yang Anda pakai.",
            "Kalau Anda masuk dengan Google atau Apple: nama, email, foto profil bila diberikan, dan tanda pengenal dari layanan itu.",
            "Alamat IP dan jenis browser saat masuk, untuk keamanan akun.",
            "Isi halaman: nama, tanggal dan tempat acara, foto, video, cerita, serta nomor rekening hadiah kalau Anda mengisinya.",
            "Hanya kalau Anda mengisinya sendiri di Akun: izin menerima tips dan promo, nomor WhatsApp, serta tanggal dan bulan ulang tahun Anda, tanpa tahun.",
            "Alamat email orang yang Anda undang untuk mengelola halaman bersama, dan domain sendiri kalau Anda memakainya.",
            "Kalau Anda memakai perencana pernikahan: tugas, anggaran, pembayaran, dan catatan Anda, nama dan nomor telepon vendor, serta siapa yang membantu rencana itu.",
            "Riwayat pesanan dan nota. Kami tidak menerima data rekening atau kartu yang Anda pakai untuk membayar.",
          ],
        ],
      ],
      [
        "Data tamu dan penerima",
        [
          [
            "Nama, nomor WhatsApp, dan kelompok yang diisi pemilik halaman.",
            "Waktu link pribadi dibuka pertama kali, jawaban RSVP, jumlah orang, dan waktu check-in di acara.",
            "Catatan makanan, kalau ditanyakan. Catatan ini bisa menyangkut kesehatan, jadi hanya terlihat oleh pengelola halaman.",
            "Ucapan, tulisan di kartu yang diisi bersama, dan pesan suara yang direkam tamu atas pilihannya sendiri. Semuanya tampil di halaman kecuali disembunyikan pemiliknya. Balasan untuk kartu ucapan hanya untuk pengirim kartunya.",
            "Foto yang dikirim tamu ke album acara, beserta namanya kalau diisi. Sebelum disetujui, foto hanya terlihat oleh pemilik halaman. Lokasi di dalam foto kami hapus sebelum foto dikirim. Foto dari photobox tetap di HP tamu sampai tamu sendiri mengirimnya.",
            "Kode acak dari alamat IP pengirim ucapan atau foto, untuk mencegah spam.",
          ],
          "Halaman bisa dibuka siapa saja yang punya link-nya. Kami meminta mesin pencari untuk tidak menampilkannya, dan daftar tamu tidak pernah ditampilkan ke publik.",
        ],
      ],
      ["Untuk apa data dipakai", ["Data dipakai untuk menjalankan layanan yang Anda minta, memproses pembayaran, mengirim email penting tentang akun dan halaman Anda, menjaga keamanan, dan memenuhi kewajiban hukum.", "Tips, promo, pengingat, dan ucapan ulang tahun hanya kami kirim kalau Anda memintanya. Persetujuan itu selalu bisa dicabut di Akun atau lewat link di setiap email tersebut, tanpa memengaruhi layanan yang Anda pakai. Pengingat memakai tanggal acara di halaman Anda.", "Data tamu tidak pernah kami pakai untuk promosi. Kami tidak mengirim pesan WhatsApp ke tamu; pemilik halaman mengirimnya sendiri.", "Kalau Anda meminta kartu dikirim lewat email, alamat penerima hanya kami pakai untuk mengirim tautan saat kartu terbuka. Pastikan penerima tidak keberatan."]],
      [
        "Siapa saja yang membantu kami",
        [
          ["Hostinger: penyedia server tempat aplikasi, database, foto, dan pesan suara disimpan.", "Cloudflare: meneruskan dan melindungi lalu lintas antara pengunjung dan server itu, menyimpan video yang diunggah pemilik halaman dan memutarnya untuk pengunjung, serta menyimpan cadangan kami. Kalau Anda memakai domain sendiri, nama domainnya juga didaftarkan di sana. Cadangan dikunci sebelum dikirim, dan Cloudflare tidak memegang kuncinya.", "Nyecan: pembayaran QRIS. Yang dikirim hanya nominal, nomor pesanan, dan jenis halaman, tanpa nama atau email.", "Polar: pembayaran dolar AS. Kami mengirim nominal, nomor pesanan, dan bahasa Anda; email, negara, dan data pembayaran Anda isi sendiri di Polar, sesuai kebijakan privasinya.", "Resend: pengiriman email.", "Pexels: hanya saat Anda mencari foto gratis di editor desain. Pexels menerima kata yang Anda cari dari server kami, dan browser Anda memuat gambar kecilnya langsung dari Pexels, sehingga alamat IP Anda terlihat oleh mereka.", "Google dan Apple: hanya kalau Anda memilih masuk lewat akun mereka.", "YouTube (Google): hanya saat tamu memutar video yang dipasang pemilik halaman. YouTube lalu menerima data seperti alamat IP tamu, sesuai kebijakan privasi Google.", "OpenStreetMap Foundation: hanya saat tamu membuka peta lokasi, atau pemilik memasang pin. OpenStreetMap lalu menerima data seperti alamat IP, dan tempat yang dicari pemilik."],
          "Sebagian penyedia ini bisa memproses data di luar Indonesia. Selain kepada mereka, data hanya kami berikan kalau diwajibkan hukum.",
        ],
      ],
      [
        "Berapa lama disimpan",
        [
          [
            "Data tamu, RSVP, ucapan, pesan suara, dan foto dari tamu: dihapus 90 hari setelah halaman diarsipkan. Pemilik halaman bisa menghapusnya lebih awal, dan kami mengingatkan lewat email 7 hari sebelumnya.",
            "Akun dan isi halaman: selama akun ada, atau sampai Anda meminta dihapus.",
            "Izin promosi, nomor WhatsApp, dan ulang tahun: sampai Anda menghapusnya di Akun. Nomor WhatsApp langsung dihapus saat izinnya dicabut.",
            "Sesi masuk: dihapus otomatis setelah berakhir, paling lama sekitar 30 hari tanpa dipakai.",
            "Ulasan Anda tentang kami: sampai Anda menghapusnya di Akun atau menghapus akun. Nama dan tulisan Anda tampil di situs hanya kalau Anda setuju, dan setelah kami baca.",
            "Alamat email orang yang Anda undang mengelola halaman: sampai undangannya diterima atau dibatalkan, paling lama 14 hari.",
            "Rencana pernikahan: sampai Anda menghapusnya atau menghapus akun. Siapa pun yang punya linknya bisa bergabung setelah masuk, sampai link itu Anda matikan.",
            "Alamat email penerima kartu yang Anda berikan: 30 hari setelah kartunya dikirim.",
            "Cadangan: data yang sudah dihapus dari aplikasi masih bisa ada di cadangan kami paling lama 30 hari, lalu hilang otomatis.",
            "Pesanan dan nota: 10 tahun, untuk kewajiban pajak dan pembukuan.",
          ],
        ],
      ],
      ["Cookie dan penyimpanan di browser", ["Kami hanya memakai yang diperlukan: untuk tetap masuk, mengingat bahasa, mode gelap, dan tampilan menu. Tidak ada cookie iklan atau analitik.", "Server kami menghitung sendiri berapa kali halaman dibuka, dari situs dan negara mana, dan dengan perangkat apa. Hitungan itu tidak memuat nama, alamat IP, atau undangan yang dibuka, dan tidak dikirim ke pihak lain. Agar orang yang sama tidak terhitung dua kali, kami menyimpan kode acak dari alamat IP dan browser Anda, yang dihapus keesokan harinya."]],
      ["Hak Anda", ["Anda berhak meminta salinan data Anda, memperbaikinya, menghapusnya, membatasi pemakaiannya, atau menarik persetujuan. Tamu juga punya hak yang sama dan bisa menghubungi pemilik halaman atau kami.", `Tulis ke ${email}. Kami menanggapi paling lambat 3 x 24 jam. Untuk melindungi Anda, kami bisa meminta bukti bahwa data itu milik Anda.`]],
      ["Keamanan", ["Koneksi dienkripsi, kata sandi disimpan sebagai hash, dan data satu halaman hanya bisa dibuka oleh pengelolanya. Kalau terjadi kebocoran data pribadi, kami memberi tahu Anda dan lembaga yang berwenang paling lambat 3 x 24 jam setelah mengetahuinya."]],
      ["Anak-anak", ["Akun tidak ditujukan untuk anak di bawah 18 tahun tanpa izin orang tua. Kalau halaman memuat nama atau foto anak, misalnya undangan ulang tahun, pastikan orang tua atau walinya setuju."]],
      ["Perubahan", ["Kalau kebijakan ini berubah dengan dampak penting, kami memberi tahu lewat email atau dashboard sebelum berlaku."]],
    ],
  }),
  refund: ({ brand, email }) => ({
    title: "Pengembalian dana",
    intro: "Anda bisa melihat pratinjau halaman secara gratis sebelum membayar. Kalau tetap ada masalah setelah membayar, ini ketentuannya.",
    sections: [
      ["Uang kembali penuh", [["Anda meminta dalam 14 hari setelah membayar, dan halamannya belum dibagikan kepada tamu atau penerima.", "Anda terbayar dua kali untuk tagihan yang sama.", "Halaman tidak bisa terbit atau tidak bisa dibuka karena kesalahan kami, dan tidak kami perbaiki dalam 3 hari kerja setelah Anda melapor."]]],
      ["Yang tidak dikembalikan", [["Halaman yang sudah dibagikan dan berfungsi dengan baik.", "Isi berbayar yang Anda hapus sendiri, misalnya foto.", "Halaman yang ditangguhkan karena melanggar Syarat layanan."], "Hak Anda menurut hukum perlindungan konsumen di negara Anda tetap berlaku."]],
      ["Cara meminta", [`Tulis ke ${email} dari alamat email akun Anda. Sebutkan nomor nota dan alasannya. Kami menjawab dalam 3 hari kerja.`]],
      ["Cara dan waktu pengembalian", ["Kalau Anda membayar lewat Polar, dalam mata uang selain rupiah, Polar mengembalikan uangnya ke cara bayar yang Anda pakai.", `Untuk QRIS, uang dikirim ke rekening bank atau e-wallet Anda paling lambat 14 hari kerja setelah disetujui, karena pembayaran QRIS tidak selalu bisa dikembalikan ke asalnya. Kami hanya meminta nomor dan nama rekening. ${brand} tidak pernah meminta PIN, OTP, atau kata sandi.`, "Setelah uang dikembalikan, halaman yang bersangkutan ditarik dari publik."]],
    ],
  }),
};
