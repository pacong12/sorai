/** Everything on the demo pages that is language, not a name or a date. Lists end each line with a line break. */
export const id = {
  wedding: {
    sender: "Keluarga Pratama & Lestari",
    parents: ["Putra pertama Bpk. Ahmad Pratama & Ibu Siti Rahayu", "Putri kedua Bpk. Hadi Lestari & Ibu Ratna Dewi"],
    dressCode: "Batik bernuansa cokelat",
    details: { quote: "Bertemu denganmu adalah takdir, menikah denganmu adalah pilihan terbaik kami." },
    stories: [{ title: "Pertama bertemu", body: "Kami bertemu di kelas membatik di Laweyan." }, { title: "Lamaran", body: "Kedua keluarga bertemu dan menentukan hari baik." }],
  },
  birthday: {
    title: "Kirana Genap 7 Tahun",
    sender: "Ayah & Bunda Kirana",
    venue: "Rumah Kirana",
    details: { giftIdeas: "Buku cerita bergambar\nKrayon dan buku gambar\nSepeda ukuran 16 inci" },
  },
  aqiqah: {
    title: "Aqiqah Arka Pramudya",
    sender: "Keluarga Pramudya",
    parents: ["Putra pertama Bpk. Dimas Pramudya & Ibu Laras"],
    venue: "Kediaman Keluarga Pramudya",
    details: { prayer: "Semoga Arka tumbuh sehat, saleh, dan berbakti kepada kedua orang tua." },
  },
  khitanan: {
    title: "Khitanan Raka",
    sender: "Keluarga Wibowo",
    parents: ["Putra kedua Bpk. Agus Wibowo & Ibu Endah"],
    venue: "Balai Desa Sukamaju",
    details: { prayer: "Semoga Raka menjadi anak yang saleh, berilmu, dan berakhlak mulia." },
  },
  syukuran: {
    title: "Syukuran Rumah Baru",
    sender: "Keluarga Santoso",
    venue: "Rumah Keluarga Santoso",
    details: { purpose: "Menempati rumah baru", agenda: "18.30 Penerimaan tamu\n19.00 Doa bersama\n19.45 Ramah tamah" },
  },
  graduation: {
    title: "Wisuda Sekar Ayu",
    sender: "Keluarga Nugroho",
    parents: ["Putri Bpk. Joko Nugroho & Ibu Wulan"],
    venue: "Rumah Makan Omah Sinten",
    details: { campus: "Institut Seni Nusantara", major: "Seni Karawitan", degree: "S.Sn." },
    stories: [{ title: "Langkah pertama", body: "Hari pertama masuk kampus, membawa gender pinjaman." }],
  },
  gathering: {
    title: "Kumpul Trah Kartodikromo",
    sender: "Panitia trah",
    dressCode: "Lurik atau batik",
    details: { agenda: "09.00 Registrasi\n10.00 Sambutan eyang\n11.00 Permainan keluarga\n12.30 Makan siang bersama", bring: "Baju ganti untuk anak\nTopi atau payung\nFoto keluarga lama", contactName: "Mbak Rina" },
  },
  anniversary: {
    sender: "Anak & cucu",
    stories: [{ title: "Menikah", body: "Akad sederhana di rumah orang tua di Bantul." }, { title: "Rumah pertama", body: "Pindah ke rumah kecil dengan pohon mangga di halaman." }],
  },
  engagement: { sender: "Keluarga Raka dan Nadira" },
  baby_shower: {
    title: "Baby Shower Laras",
    sender: "Kakak dan adik Laras",
    details: { giftIdeas: "Buku bergambar\nSelimut katun\nPopok bayi baru lahir" },
  },
  housewarming: {
    title: "Rumah Baru Kami",
    details: { bring: "Tanaman untuk kebun\nLagu favoritmu", contactName: "Mas Dimas" },
  },
  eid_fitr: {
    title: "Selamat Idulfitri",
    sender: "Keluarga Pratama",
    details: { apology: "Mohon maaf lahir dan batin atas segala salah kata dan perbuatan kami." },
  },
  christmas: {
    title: "Selamat Natal",
    sender: "Keluarga Wijaya",
    details: { prayer: "Semoga damai Natal tinggal di rumah Anda sepanjang tahun." },
  },
  lunar_new_year: {
    title: "Selamat Tahun Baru Imlek",
    sender: "Keluarga Tanujaya",
    details: { hopes: "Semoga sehat, rukun, dan usahanya lancar." },
  },
  new_year: {
    title: "Selamat Tahun Baru",
    details: { highlights: "Pindah ke rumah baru\nMendaki Merbabu berdua\nWarung kopi pertama kami buka", hopes: "Semoga tahun ini penuh kabar baik." },
  },
  thank_you: {
    title: "Terima Kasih, Bu Guru",
    sender: "Kirana & Bunda",
    details: { reason: "Sabar menemani Kirana belajar membaca selama satu tahun." },
  },
  congratulations: {
    title: "Selamat, Sekar!",
    sender: "Teman-teman karawitan",
    details: { achievement: "Lulus Sarjana Seni" },
  },
  birthday_card: {
    title: "Selamat Ulang Tahun, Eyang",
    sender: "Cucu-cucu Eyang",
    details: { hopes: "Sehat selalu dan tetap rajin bercerita." },
  },
  valentine: {
    title: "Untuk Orang Favoritku",
    details: { quote: "Aku akan memilihmu lagi, di kehidupan mana pun." },
  },
  mothers_day: {
    title: "Selamat Hari Ibu, Bu",
    sender: "Kirana & Arka",
    details: { reason: "Setiap bekal sekolah dan setiap dongeng sebelum tidur." },
  },
  wishes: ["Selamat! Semoga acaranya lancar dan penuh berkah.", "Ikut bahagia. Sampai jumpa di acara!"],
  bank: "Bank Contoh",
};

export type DemoTexts = typeof id;
