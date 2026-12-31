import type { ArticleTexts } from "../articles";

export const id: ArticleTexts = {
  onThisPage: "Di halaman ini",
  updated: "Diperbarui",
  designs: "Contoh desain",
  readNext: "Baca juga",
  blog: {
    title: "Blog undangan dan kartu ucapan",
    heading: "Blog",
    intro: "Contoh kata-kata, waktu yang pas, dan cara mengirim undangan supaya tamu membaca dan menjawabnya.",
    archive: "Semua artikel",
  },
  about: {
    title: "Tentang Wrenletters",
    intro: "Wrenletters adalah layanan online dari Indonesia untuk membuat undangan digital dan kartu ucapan yang menyapa setiap penerima dengan namanya.",
    sections: [
      ["what", "Apa yang kami buat", ["Undangan untuk pernikahan, ulang tahun, aqiqah, khitanan, syukuran, wisuda, dan acara lain. Juga kartu ucapan untuk hari raya, ulang tahun, dan ucapan terima kasih.", "Anda memilih template atau mendesain sendiri, mengisi kata-kata dan foto, lalu mengirimkan link. Setiap tamu mendapat link sendiri dengan namanya, dan Anda melihat siapa yang akan datang. Semuanya berjalan di browser, tanpa memasang aplikasi.", { link: ["/catalog/wedding", "Lihat katalog"] }]],
      [
        "how",
        "Cara kami bekerja",
        [
          {
            points: [
              "*Bayar sekali per halaman.* Tidak ada langganan. Membuat dan melihat pratinjau gratis, dan kartu ucapan bertema gratis bisa terbit tanpa membayar.",
              "*Hadiah langsung ke Anda.* Tamu mengirim hadiah ke rekening atau dompet digital Anda sendiri. Kami tidak menerima atau menyimpan uangnya.",
              "*Undangan Anda tidak untuk umum.* Kami meminta mesin pencari agar tidak menampilkan undangan dan kartu Anda.",
              "*Data tamu tidak disimpan selamanya.* Nama, nomor WhatsApp, jawaban, dan ucapan dihapus 90 hari setelah halaman berhenti menerima jawaban. Anda juga bisa menghapusnya lebih cepat.",
            ],
          },
          { link: ["/privacy", "Baca kebijakan privasi"] },
        ],
      ],
      ["languages", "Untuk tamu di mana pun", ["Halaman tamu tersedia dalam 12 bahasa, termasuk bahasa Arab yang dibaca dari kanan. Banyak template mengambil gaya dari suatu daerah atau negara, seperti wayang, Bali, Minang, Batak, Jepang, dan Meksiko."]],
      ["company", "Siapa di baliknya", ["Wrenletters dijalankan oleh PT Griya Srawung Murakabi, perusahaan yang beralamat di Kabupaten Cilacap, Jawa Tengah, Indonesia.", "Ada pertanyaan atau masukan? Tulis kepada kami lewat email."]],
    ],
  },
  articles: {
    "wedding-invitation-wording": {
      title: "Kata-kata undangan pernikahan: susunan dan contoh",
      intro: "Urutan isi undangan pernikahan dari pembuka sampai penutup, dengan contoh kalimat yang bisa langsung disalin.",
      sections: [
        [
          "order",
          "Susunan yang lengkap",
          [
            "Tamu mencari tiga hal: siapa yang menikah, kapan, dan di mana. Kata-kata indah boleh panjang, asal tiga hal itu mudah ditemukan.",
            { steps: ["Salam atau kalimat pembuka.", "Nama kedua mempelai, lalu nama orang tua.", "Hari, tanggal, dan jam akad atau pemberkatan.", "Hari, tanggal, dan jam resepsi.", "Nama tempat, alamat lengkap, dan tautan peta.", "Permohonan kehadiran dan doa restu.", "Cara menjawab, dengan batas waktunya."] },
          ],
        ],
        [
          "opening",
          "Contoh pembuka",
          [
            { sample: ["Islami", "Bismillahirrahmanirrahim. Dengan rahmat Allah SWT, kami akan melangsungkan akad nikah putra-putri kami dan mengharap doa dari Bapak/Ibu/Saudara/i."] },
            { sample: ["Kristiani", "Dengan penuh syukur atas kasih Tuhan yang mempertemukan kami, kami mengundang Anda menyaksikan pemberkatan pernikahan kami."] },
            { sample: ["Umum", "Dua keluarga akan menjadi satu. Dengan bahagia kami mengabarkan hari pernikahan anak-anak kami dan mengundang Anda untuk hadir."] },
            { sample: ["Santai", "Akhirnya ada tanggalnya! Kami menikah, dan rasanya kurang lengkap kalau kamu tidak ada di sana."] },
          ],
        ],
        [
          "closing",
          "Contoh penutup",
          [
            { sample: ["Resmi", "Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami sekeluarga mengucapkan terima kasih."] },
            { sample: ["Hangat", "Terima kasih sudah menjadi bagian dari perjalanan kami. Sampai bertemu di hari bahagia itu."] },
            { sample: ["Minta jawaban", "Mohon kabari kami paling lambat satu minggu sebelum acara, supaya tempat duduk dan hidangan cukup untuk semua."] },
          ],
        ],
        [
          "delicate",
          "Hal yang sulit ditulis",
          [
            { sample: ["Tamu terbatas", "Karena tempat terbatas, undangan ini berlaku untuk nama yang tertera. Terima kasih atas pengertiannya."] },
            { sample: ["Tanpa karangan bunga", "Doa Anda sudah lebih dari cukup. Dengan hormat, kami tidak menerima karangan bunga."] },
            { sample: ["Orang tua yang telah tiada", "Putri dari Bapak Hasan (alm.) dan Ibu Ratna."] },
          ],
        ],
        [
          "check",
          "Periksa sebelum dikirim",
          [
            { points: ["Hari dan tanggal cocok di kalender.", "Ejaan nama dan gelar sudah dibaca oleh kedua keluarga.", "Zona waktu (WIB, WITA, atau WIT) tertulis bila ada tamu dari pulau lain.", "Tautan peta sudah dibuka dari HP orang lain, bukan hanya HP Anda."] },
            { link: ["/catalog/wedding", "Lihat template undangan pernikahan"] },
          ],
        ],
      ],
    },
    "whatsapp-invitation-message": {
      title: "Cara mengirim undangan lewat WhatsApp yang sopan",
      intro: "Contoh pesan pengantar undangan untuk keluarga, atasan, dan teman, serta cara mengingatkan tamu yang belum menjawab.",
      sections: [
        [
          "personal",
          "Sebut nama, satu per satu",
          ["Pesan yang dikirim ke grup mudah terlewat, dan orang bisa ragu apakah mereka benar-benar diundang. Kirim ke tiap orang dan mulai dengan namanya. Untuk orang yang dituakan, telepon atau berkunjunglah lebih dulu, lalu kirim undangannya sebagai catatan."],
        ],
        [
          "messages",
          "Contoh pesan pengantar",
          [
            { sample: ["Untuk yang dituakan", "Assalamu'alaikum, Pakde Joko. Mohon maaf mengabarkan lewat pesan. Insyaallah kami akan menikah bulan depan, dan kami sangat berharap Pakde dan Bude berkenan hadir. Undangannya ada di tautan ini."] },
            { sample: ["Untuk atasan atau rekan kerja", "Selamat siang, Bu Rina. Dengan hormat, saya mengundang Ibu ke resepsi pernikahan saya. Waktu dan tempatnya ada di undangan berikut. Terima kasih banyak, Bu."] },
            { sample: ["Untuk teman", "Dimas! Aku mau nikah, dan kamu harus datang. Semua infonya ada di sini. Kabari ya, bisa atau tidak."] },
          ],
        ],
        [
          "contents",
          "Apa yang ditulis di pesan",
          [{ points: ["Nama penerima dan nama Anda. Nomor Anda mungkin tidak tersimpan di HP mereka.", "Acara apa dan kapan, supaya pesannya tetap berguna sebelum tautannya dibuka.", "Satu tautan saja, di akhir pesan.", "Permintaan jawaban dengan tanggal yang jelas."] }, "Banyak orang berhati-hati dengan tautan dari nomor asing, dan itu wajar. Sebutkan nama Anda di awal, dan jangan pernah mengirim undangan sebagai berkas aplikasi (APK)."],
        ],
        [
          "remind",
          "Mengingatkan yang belum menjawab",
          [
            "Tunggu sekitar satu minggu, lalu ingatkan sekali. Tanyakan jumlah orangnya, bukan alasan mereka belum menjawab.",
            { sample: ["Pengingat", "Halo Tante Mira, kami sedang menghitung kursi untuk hari Sabtu tanggal 12. Apakah Tante bisa hadir, dan bersama berapa orang? Terima kasih, Tante."] },
          ],
        ],
        ["with-us", "Dengan Wrenletters", ["Tempel daftar nama Anda, dan setiap tamu mendapat link sendiri. Anda bisa mengirimnya lewat WhatsApp dari daftar tamu, lalu melihat siapa yang sudah membuka dan menjawab.", { link: ["/docs/guests", "Baca panduan mengirim ke tamu"] }]],
      ],
    },
    "when-to-send-invitations": {
      title: "Kapan undangan sebaiknya dikirim?",
      intro: "Patokan waktu mengirim undangan pernikahan, ulang tahun, aqiqah, wisuda, dan acara lain, serta batas waktu menjawabnya.",
      sections: [
        ["short", "Jawaban singkat", [{ points: ["*Pernikahan:* 3 sampai 4 minggu sebelumnya.", "*Ulang tahun:* 2 minggu sebelumnya.", "*Wisuda dan syukuran:* 2 minggu sebelumnya.", "*Aqiqah:* begitu hari dan tempatnya pasti, karena waktunya sering dekat dengan kelahiran.", "*Reuni:* 1 sampai 2 bulan sebelumnya, karena banyak yang datang dari jauh."] }, "Ini kebiasaan, bukan aturan. Yang penting, tamu masih sempat mengatur jadwalnya."]],
        ["far", "Tamu dari luar kota", ["Beri tahu tanggalnya lebih awal, meskipun undangannya belum jadi. Satu pesan singkat sudah cukup supaya mereka bisa mengajukan cuti dan mencari tiket.", { sample: ["Kabar tanggal", "Catat tanggalnya ya: Sabtu, 12 Juni, di Yogyakarta. Undangan lengkapnya menyusul."] }]],
        ["avoid", "Hari yang perlu dihindari", [{ points: ["Minggu terakhir sebelum hari raya: pesan mudah tenggelam di antara ucapan.", "Larut malam atau pagi buta, terutama untuk orang yang dituakan.", "Terlalu awal. Undangan yang datang berbulan-bulan sebelumnya perlu diingatkan lagi."] }]],
        ["reply", "Batas waktu menjawab", ["Tanyakan ke katering kapan jumlah akhir harus masuk, lalu minta tamu menjawab beberapa hari sebelumnya. Sisa hari itu untuk menghubungi yang belum menjawab."]],
        ["change", "Bila jadwalnya berubah", ["Kabari semua tamu dengan pesan baru yang menyebut jadwal lama dan jadwal baru. Di undangan digital, waktu dan tempatnya bisa Anda ubah tanpa mengirim link lagi, tetapi tamu yang sudah membacanya tetap perlu diberi tahu.", { link: ["/wedding-planner", "Susun jadwal pernikahan gratis"] }]],
      ],
    },
    "digital-or-printed-invitations": {
      title: "Undangan digital atau cetak: mana yang cocok?",
      intro: "Perbandingan jujur undangan digital dan cetak dari segi biaya, sopan santun, dan kepraktisan, serta cara memakai keduanya.",
      sections: [
        ["digital", "Kapan digital lebih cocok", [{ points: ["Tamu tersebar di banyak kota atau negara.", "Anda perlu tahu jumlah tamu yang pasti.", "Waktu persiapan pendek.", "Jadwal atau tempat masih mungkin berubah.", "Anda ingin menyertakan peta, foto, atau musik."] }]],
        ["printed", "Kapan cetak lebih cocok", [{ points: ["Banyak tamu jarang memakai HP.", "Di keluarga Anda, undangan diantar sendiri sebagai tanda hormat.", "Anda ingin kenang-kenangan yang bisa disimpan di album."] }, "Kami menjual undangan digital, tetapi untuk keadaan seperti ini undangan cetak memang lebih baik."]],
        ["cost", "Membandingkan biaya", ["Biaya undangan cetak bertambah dengan setiap lembar dan ongkos kirimnya. Undangan digital umumnya dibayar sekali untuk satu halaman. Hitung juga waktu Anda: menulis nama, mengantar, dan mencatat jawaban satu per satu.", { link: ["/pricing", "Lihat harga Wrenletters"] }]],
        ["both", "Memakai keduanya", ["Banyak keluarga mencetak sedikit untuk orang tua, sesepuh, dan tokoh setempat, lalu mengirim versi digital ke tamu lain. Pakai kata-kata, tanggal, dan jam yang sama persis di keduanya.", "Kode QR di undangan cetak bisa membuka peta dan formulir jawaban, jadi semua jawaban tetap terkumpul di satu tempat."]],
        ["polite", "Apakah undangan digital sopan?", ["Ya, asal terasa ditujukan untuk orangnya. Sebut namanya, tulis pesan pengantar sendiri, dan jangan hanya membagikan tautan di grup.", { link: ["/blog/whatsapp-invitation-message", "Contoh pesan pengantar WhatsApp"] }]],
      ],
    },
  },
};
