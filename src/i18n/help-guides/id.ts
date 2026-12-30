import { INCLUDED_RECIPIENTS, INCLUDED_PHOTOS, MAX_PHOTOS } from "../../domain/billing";
import { id as site } from "../site/id";
import { plannerTexts } from "../planner-texts";
import type { HelpWriter } from "../help-guides";

const p = plannerTexts("id");

export const id: HelpWriter = (d, { howToPay }) => ({
  title: "Panduan",
  intro: "Cara membuat halaman, mengirimkannya ke tamu, dan memantau jawaban mereka.",
  onThisPage: "Di halaman ini",
  next: "Berikutnya",
  previous: "Sebelumnya",
  stuck: "Masih bingung?",
  write: "Kirim pertanyaan Anda lewat email, beserta alamat halaman Anda.",
  guides: {
    "getting-started": {
      title: "Buat halaman pertama",
      intro: "Dari akun kosong sampai undangan atau kartu ucapan yang jadi. Membuat dan melihat pratinjau tidak dipungut biaya.",
      sections: [
        ["account", "Buat akun", ["Daftar dengan email dan kata sandi, atau dengan Google bila tombolnya tersedia.", `Kami mengirim link ke email Anda. Buka link itu untuk mengonfirmasi alamatnya, supaya kami bisa memberi kabar saat halaman terbit. Bila belum masuk, periksa folder spam, lalu pilih *${d.resendLink}* di *${d.myPages}*.`]],
        [
          "kinds",
          "Undangan atau kartu ucapan?",
          [
            {
              points: [
                "Undangan mengajak orang datang. Isinya orang yang ditampilkan, acara dengan waktu dan tempat, dan RSVP.",
                "Kartu ucapan menyampaikan pesan. Tidak ada acara dan RSVP, tetapi penerima bisa membalas Anda.",
              ],
            },
            "Pilih dengan teliti: jenis dan momen tidak bisa diubah setelah halaman dibuat. Yang lain bisa.",
          ],
        ],
        [
          "steps",
          "Isi halamannya",
          [
            {
              steps: [
                `Di *${d.myPages}*, pilih *${d.newPage}*.`,
                "Pilih undangan atau kartu ucapan, lalu momennya.",
                `Pilih format, template, dan *${d.pageAddress}*. Alamat ini menjadi bagian dari link Anda, misalnya wrenletters.online/u/budi-ani, dan tidak bisa diubah nanti.`,
                `Di *${d.partsTitle}*, matikan yang tidak Anda perlukan. Isi yang sudah ditulis tetap tersimpan.`,
                "Isi setiap langkah. Isian disimpan saat Anda pindah langkah, jadi Anda bisa berhenti dan melanjutkannya nanti.",
                `Langkah terakhir menampilkan halaman seperti yang dilihat tamu. Bila sudah pas, pilih *${d.payAndPublish}*.`,
              ],
            },
          ],
        ],
        [
          "needed",
          "Yang harus ada sebelum terbit",
          [
            {
              points: ["Undangan perlu minimal satu orang dan satu acara.", "Kartu ucapan perlu nama pengirim dan pesan."],
            },
            "Selain itu boleh dikosongkan. Isian kosong tidak tampil di halaman.",
          ],
        ],
      ],
    },
    design: {
      title: "Atur tampilan",
      intro: "Format, template, foto, video, musik, dan bahasa yang dibaca tamu.",
      sections: [
        ["format", "Format", ["Format menentukan cara halaman dibuka: halaman panjang, amplop, buku, poster, tiket, dan lainnya. Setiap momen menawarkan format yang cocok untuknya.", "Anda bisa menggantinya kapan saja. Isinya tetap sama."]],
        [
          "own-design",
          "Desain sendiri",
          [
            "Untuk kartu ucapan dan semua jenis undangan. Buka menu *Desain* lalu tekan *Buat desain baru*, atau pilih *Desain sendiri* di pilihan format halaman Anda. Di sana Anda mengatur teks, foto, hiasan, warna, dan gerakan di kanvas.",
            {
              points: [
                "Mulai dari *Contoh*. *Ganti gaya* menukar font dan warna seluruh desain tanpa mengubah isinya.",
                "Seret untuk memindahkan, ketuk dua kali untuk menulis. Klik kanan, atau tahan jari, untuk menyalin, mengunci, dan menghapus.",
                "Untuk menukar foto, pilih fotonya lalu *Ganti foto*, atau seret foto baru ke atasnya. Ukuran dan bingkainya tetap.",
                "Di *Foto*, pasang *Bingkai kosong* lalu ketuk untuk mengisinya. Ketuk dua kali sebuah foto untuk menggesernya di dalam bingkai.",
                "Kalau foto masih terpotong, pilih *Foto utuh* atau *Samakan bingkai dengan foto*.",
                "Satu desain bisa berisi sampai 10 lembar. Tekan *Tambah lembar* di bawah lembar terakhir, dan atur urutannya dengan panah di atas tiap lembar. Pada kartu ucapan, penerima menggeser untuk pindah lembar.",
                "Undangan baru dibaca dengan *Gulir ke bawah*: tamu menekan *Buka undangan* di sampul, lalu menggulir. Di *Contoh*, *Tambah bagian* menambahkan sampul, pembuka, mempelai, acara, galeri, atau penutup dengan gaya yang sama. Pilih *Geser per lembar* di *Cara dibaca* kalau Anda lebih suka lembar terpisah.",
                "*Nama tamu* berubah sesuai link yang dibuka tiap penerima.",
                "Pada undangan ada tab *Acara*. Nama pemilik acara, nama acara, tanggal, jam, tempat, dan alamat di sana terisi dari data acara Anda dan ikut berubah kalau datanya Anda ubah.",
                "Di tab yang sama ada hitung mundur dan tombol konfirmasi hadir, peta, kalender, hadiah, dan ucapan. Taruh di mana saja. Tombolnya membuka bagian itu di bawah desain, dan bagian itu tetap ada walaupun tombolnya tidak Anda pasang.",
                "Di komputer: tahan Alt sambil menyeret untuk menggandakan, tahan Spasi untuk menggeser tampilan yang diperbesar.",
              ],
            },
            "Yang dihitung di tagihan hanya foto yang dipakai di kanvas, bukan yang diunggah. Foto yang tidak dipakai di kartu atau undangan mana pun dihapus otomatis setelah 30 hari.",
          ],
        ],
        ["template", "Template", [`Template adalah gambar beserta animasinya. Yang bertanda *${d.suits}* dibuat untuk momen Anda, tetapi semuanya boleh dipakai.`, `Sebagian template bersifat premium dan menambah tagihan. Untuk mengganti halaman yang sudah terbit ke template premium, pilih *${d.unpublish}* dulu, pilih templatenya, lalu bayar.`]],
        [
          "photos",
          "Foto",
          [
            {
              points: [
                "JPG, PNG, WebP, atau HEIC dari iPhone. Setelah memilih foto, Anda bisa memotong, memperbesar, dan memutarnya. Foto di atas 5 MB diperkecil di situ.",
                `Satu halaman memuat sampai ${MAX_PHOTOS} foto. ${INCLUDED_PHOTOS} foto pertama gratis; setiap foto setelahnya menambah tagihan.`,
                "Tanpa foto sampul, bagian depan memakai gambar dari template.",
                `Susunan galeri diatur di *${d.galleryLayout}*.`,
              ],
            },
          ],
        ],
        ["video", "Video", [`Pilih *${d.uploadVideo}*, lalu pilih file MP4 atau MOV, maksimal 2 menit dan 100 MB. Satu halaman memuat satu video, dan biayanya masuk ke tagihan.`, "Bila HP Anda menyimpan video sebagai HEVC, simpan dulu sebagai MP4 (H.264) supaya semua tamu bisa memutarnya.", `Bisa juga lewat YouTube, gratis: unggah videonya ke sana, sebagai *Tidak publik* bila hanya untuk tamu Anda, lalu tempel linknya di *${d.youtubeLink}*.`, "Tamu melihat tombol putar. Video baru dimuat setelah tombol itu ditekan."]],
        ["voice", "Suara Anda di kartu", [`Di kartu ucapan, pilih *${d.record}* di *${d.voiceTitle}* lalu bicara paling lama 60 detik. Rekaman tersimpan saat Anda berhenti, dan bisa direkam ulang.`, "Penerima menekan tombol putar untuk mendengarnya. Pesan suara tidak dikenai biaya."]],
        ["lettering", "Gaya huruf", [`Di *${d.nameFont}* Anda memilih huruf untuk nama dan judul. Dibuat untuk huruf Latin; aksara lain tetap seperti biasa.`]],
        ["music", "Musik", ["Pilih lagu dari koleksi kami, gratis.", `Atau pilih *${d.uploadSong}*: MP3 maksimal 10 MB yang berhak Anda pakai. Lagu itu hanya dipakai di halaman ini.`, "Musik mulai saat tamu membuka undangan atau kartunya, dan bisa dijeda kapan saja. Halaman tanpa pembuka, seperti cerita dan buku, menunggu tamu menekan tombol putar."]],
        ["language", "Bahasa halaman", [`Di *${d.pageLanguage}* Anda memilih bahasa tombol dan label yang dilihat tamu. Ada 12 bahasa. Tulisan Anda sendiri tidak diterjemahkan.`]],
      ],
    },
    guests: {
      title: "Tambah dan undang tamu",
      intro: "Beri setiap tamu link sendiri, tentukan siapa melihat acara apa, lalu kirim linknya.",
      sections: [
        ["why", "Kenapa link personal", ["Halaman menyapa tamu dengan namanya, dan jawabannya tercatat atas namanya di daftar Anda. Anda juga tahu apakah linknya sudah dibuka.", "Link umum boleh dibagikan juga. Cara kerjanya sama, tetapi tamu mengetik namanya sendiri saat menjawab."]],
        [
          "add",
          "Tambah tamu",
          [
            {
              steps: [
                `Buka halaman Anda, pilih *${d.tabs.guests}*, lalu *${d.tabs.recipients}*.`,
                `Pilih *${d.addRecipient}* untuk satu tamu, atau *${d.pasteTitle}* untuk banyak tamu.`,
                `Untuk banyak tamu, pilih *${d.guestTemplate}*, isi, lalu masukkan lewat *${d.guestFile}*. Daftar Excel atau CSV milik Anda sendiri juga bisa. Anda juga boleh menempel satu tamu per baris: nama, koma, lalu nomor WhatsApp. Nomor boleh dikosongkan.`,
                `Pilih negara untuk nomor yang tidak diawali tanda +, lalu *${d.addAll}*.`,
              ],
            },
            "File dibaca di perangkat Anda sendiri, dan barisnya tampil dulu sebelum ditambahkan. Baris yang tidak terbaca tetap ada di kotaknya, jadi bisa Anda perbaiki dan tambahkan lagi. File yang sama boleh ditambah nama atau nomor lalu diunggah lagi: tamu yang sudah ada tidak tercatat dua kali.",
            `Harga satu halaman sudah termasuk ${INCLUDED_RECIPIENTS} penerima. Bila lebih, nyalakan tambahannya di *${d.tabs.bill}*.`,
          ],
        ],
        ["private", "Undang sebagian tamu ke satu acara saja", ["Sebuah acara, misalnya akad, bisa dikhususkan untuk tamu tertentu.", { steps: [`Di acaranya, centang *${d.privateEventBadge}*.`, `Di *${d.tabs.recipients}*, ubah data tamu dan centang acaranya di *${d.privateEventsTitle}*.`] }, "Hanya tamu itu yang melihat acaranya, di link miliknya. Acara ini tidak muncul di link umum."]],
        [
          "send",
          "Kirim link",
          [
            "Anda sendiri yang mengirim link. Kami tidak pernah menghubungi tamu Anda.",
            {
              points: [
                `*${d.sendWhatsapp}* membuka WhatsApp dengan pesan dan link tamu. Anda yang menekan kirim. Pesannya mengikuti bahasa halaman, dan kata-katanya boleh Anda ubah sebelum dikirim.`,
                `*${d.copyLink}*, di menu samping nama tamu, menyalin link untuk email, SMS, atau aplikasi lain.`,
              ],
            },
            "Kirim link personal hanya kepada pemiliknya. Siapa pun yang memegangnya bisa menjawab atas nama tamu itu.",
          ],
        ],
        ["schedule", "Kartu terbuka tepat tengah malam", [`Di *${d.openingTitle}* Anda memilih tanggal, jam, dan zona waktu penerima. Linknya boleh dikirim sebelum itu.`, `Sebelum waktunya, penerima melihat hitung mundur tanpa judul, pesan, atau foto Anda. Kartu terbuka sendiri tepat waktu. Supaya linknya kami kirimkan saat itu juga, isi *${d.sendCardTo}*. Kartunya harus sudah terbit, dan email Anda sendiri sudah dikonfirmasi.`]],
        ["lock", "Kunci kartu dengan PIN atau pertanyaan", [`Khusus kartu ucapan. Di *${d.lockTitle}*, tulis pertanyaan yang hanya bisa dijawab penerima, lalu isi jawabannya. Kalau pertanyaannya kosong, penerima diminta memasukkan PIN.`, "Sebelum dijawab dengan benar, judul, pesan, dan foto di kartu tidak tampil. Beri tahu PIN-nya lewat jalur lain, jangan di pesan yang sama dengan link."]],
        ["qr", "Kode QR", [`Di *${d.tabs.overview}*, *${d.qrTitle}* memberi Anda kode dengan warna template, dalam lima bentuk, misalnya hati. Cetak di kartu atau papan; yang memindainya membuka halaman Anda. Coba pindai sendiri dulu sebelum dicetak.`]],
        ["picture", "Kirim gambar atau cetak kartu", [`Setelah halaman terbit, *${d.imageTitle}* membuat gambar untuk status, story, atau chat, dan PDF ukuran A5 atau A6. PDF-nya diberi lebih 3 mm di setiap sisi untuk dipotong percetakan.`]],
      ],
    },
    replies: {
      title: "Pantau jawaban",
      intro: "Lihat siapa yang sudah membuka, siapa yang datang, dan apa yang mereka tulis.",
      sections: [
        ["status", "Arti statusnya", [{ points: [`*${d.notSent}*: link belum dikirim dari sini. Link yang Anda salin sendiri tetap berstatus ini sampai dibuka.`, `*${d.sent}*: Anda sudah memilih *${d.sendWhatsapp}*. Kami tidak bisa melihat apakah Anda jadi menekan kirim di WhatsApp.`, `*${d.opened}*: link personalnya sudah dibuka.`] }]],
        ["rsvp", "RSVP", ["Tamu menjawab hadir, tidak hadir, atau belum pasti, lalu mengisi jumlah orang, maksimal 2 untuk satu link. Tamu dengan link personal bisa menjawab lagi untuk mengubahnya, dan hanya jawaban terakhir yang dihitung.", `*${d.tabs.responses}* menjumlahkan semuanya, termasuk total orang yang hadir.`, `Anda bisa mengisi *${d.rsvpDeadline}*. Jawaban diterima sampai hari itu berakhir. Pertanyaan tentang pantangan makan dan alergi juga bisa dinyalakan.`]],
        ["wishes", "Ucapan dan balasan", [`Ucapan di undangan terlihat oleh semua yang membuka halaman. Pilih *${d.hide}* di samping sebuah ucapan untuk menurunkannya.`, "Tamu boleh menambahkan stiker atau pesan suara paling lama 60 detik.", "Balasan untuk kartu ucapan berbeda: hanya Anda yang bisa membacanya."]],
        ["together", "Satu kartu dari banyak orang", [{ steps: [`Di kartunya, pilih *${d.openSigning}* di *${d.notesTitle}*. Ini bisa dilakukan sebelum membayar.`, `Kirim linknya ke teman atau rekan kerja dengan *${d.copyLink}*.`, `Baca tulisan mereka di *${d.tabs.responses}*. Pilih *${d.hide}* di samping tulisan yang tidak cocok.`, `Pilih *${d.closeSigning}* setelah semua selesai.`] }, "Mereka tidak perlu punya akun, dan tidak melihat tulisan orang lain sampai melihat kartunya."]],
        ["export", "Unduh daftarnya", [`*${d.downloadCsv}* memberi Anda file yang bisa dibuka di Excel atau Google Sheets.`]],
        ["closing", "Kapan jawaban ditutup", ["Undangan menerima RSVP dan ucapan sampai 1 tahun setelah acara terakhir, kartu ucapan sampai 90 hari setelah terbit atau terbuka. Setelah itu halamannya tetap bisa dibuka, tetapi tidak menerima jawaban lagi."]],
      ],
    },
    "check-in": {
      title: "Check-in tamu di pintu masuk",
      intro: "Setiap tamu menunjukkan kode QR, dan meja penerima tamu melihat siapa yang sudah datang. Khusus undangan.",
      sections: [
        ["prepare", "Sebelum hari acara", [{ steps: [`Buka *${d.tabs.guests}*, lalu *${d.tabs.checkin}*, dan pilih *${d.turnOnCheckin}*. Ini tambahan berbayar.`, "Bayar tambahannya. Kode QR mulai berfungsi setelah halaman terbit dan tambahan ini lunas.", "Buat PIN 6 angka untuk meja penerima tamu.", `Kirim alamat mejanya, dengan *${d.copyLink}*, beserta PIN kepada petugas di pintu.`] }, "Tamu yang sudah membuka linknya sebelum ini akan melihat kode QR saat membukanya lagi. Kode QR hanya ada di link personal."]],
        ["door", "Di pintu masuk", [{ steps: ["Buka meja penerima tamu di HP dan masukkan PIN.", "Pindai kode QR tamu dengan kamera HP, atau cari namanya.", "Periksa jumlah orangnya dan tandai sudah datang."] }, "Kesalahan bisa diperbaiki atau dibatalkan. Meja ini memerlukan koneksi internet."]],
        ["after", "Setelah acara", [`Pilih *${d.closeDesk}*. Semua meja yang terbuka akan keluar, dan daftar tamu yang datang tetap ada di halaman Anda.`]],
      ],
    },
    "guest-photos": {
      title: "Kumpulkan foto dari tamu",
      intro: "Tamu mengirim foto yang mereka ambil ke satu album, tanpa aplikasi atau akun. Khusus undangan.",
      sections: [
        ["start", "Sebelum hari acara", [{ steps: [`Buka *${d.tabs.guests}*, lalu *${d.tabs.album}*, dan pilih *${d.turnOnAlbum}*. Ini tambahan berbayar.`, "Bayar tambahannya. Album terbuka setelah halaman terbit dan tambahan ini lunas.", "Cetak kode QR-nya untuk meja tamu, atau bagikan linknya. Tamu juga menemukan album ini di undangan Anda."] }]],
        ["approve", "Pilih yang dilihat semua orang", [`Foto baru hanya terlihat oleh Anda. Pilih *${d.approve}* untuk satu foto, atau *${d.approveAll}*. Foto juga bisa disembunyikan atau dihapus belakangan.`, "Satu album memuat sampai 500 foto. Foto diperkecil di HP tamu, dan lokasi pengambilannya dihapus."]],
        ["photobox", "Photobox", ["Di halaman yang sama ada photobox. Tamu berfoto dengan HP sendiri, memilih bentuk dan kertasnya, lalu menyimpan hasilnya atau mengirimnya ke album.", "Tidak ada foto yang keluar dari HP sebelum tamu mengirimnya, dan Anda menyetujuinya seperti foto lain."]],
        ["keep", "Simpan fotonya", [`*${d.downloadAll}* memberi Anda semua foto dalam satu file. Lakukan tepat waktu: foto dari tamu ikut terhapus bersama data tamu lainnya.`]],
      ],
    },
    payments: {
      title: "Bayar dan terbitkan",
      intro: "Anda membayar sekali untuk satu halaman, sesuai isinya. Tidak ada langganan.",
      sections: [
        ["bill", "Isi tagihan", ["Halamannya sendiri, ditambah hanya yang Anda pakai: foto, video yang diunggah, template premium, tambahan penerima, check-in, dan album foto tamu. Perkiraan biayanya tampil selama Anda mengisi.", `*${site.billItems.bundle}* memuat semua itu dalam satu harga, kecuali domain sendiri. Bila membeli satu-satu lebih mahal, tagihan memakai harga paket dengan sendirinya. Yang sudah dibayar sebelumnya dipotong dari harganya.`, `Kartu ucapan dengan tema gratis terbit tanpa membayar dan memuat tulisan kecil nama Wrenletters. Tulisan itu bisa dihilangkan di *${d.tabs.bill}*.`, "Harga terbaru ada di halaman harga."]],
        ["pay", "Cara membayar", [howToPay, "Biarkan halaman pembayaran terbuka sampai muncul kabar bahwa pembayaran sudah masuk. Ditutup pun tidak apa-apa: halaman Anda tetap terbit."]],
        ["discount", "Memakai kode diskon", [`Pilih *${d.discountCode}* saat checkout, ketik kodenya, lalu tekan *${d.applyCode}*. Harga normal dicoret dan total barunya terlihat sebelum Anda membayar.`, "Hanya satu diskon yang berlaku. Bila promo yang berjalan lebih besar dari kode Anda, promo itu yang dipakai."]],
        ["later", "Menambah sesuatu belakangan", [`Anda tetap bisa mengubah isi setelah terbit. Foto atau tambahan baru mendapat tagihan kecil sendiri di *${d.tabs.bill}*, dan tamu melihatnya setelah lunas. Mengubah tulisan, waktu, dan tempat tidak dipungut biaya.`, "Menghapus sesuatu tidak mengembalikan uang."]],
        ["receipt", "Nota", [`Setiap pembayaran punya nota di *${d.paymentsTitle}*. Pilih *${d.printReceipt}* untuk menyimpannya.`]],
        ["problem", "Sudah bayar, tetapi belum terbit?", ["Tunggu beberapa menit lalu muat ulang. Bila tidak berubah, kirim alamat halaman dan jam pembayaran Anda lewat email. Jangan membayar dua kali."]],
      ],
    },
    manage: {
      title: "Ubah, salin, atau turunkan halaman",
      intro: "Yang masih bisa Anda lakukan setelah terbit, dan apa yang terjadi pada data tamu.",
      sections: [
        ["edit", "Mengubah sesuatu", [`Pilih *${d.tabs.edit}*. Tamu melihat perubahannya saat membuka linknya lagi, jadi link tidak perlu dikirim ulang. Bila waktu atau tempat berubah, kabari juga tamu Anda.`]],
        ["copy", "Memakai halaman lagi", [`*${d.duplicateTitle}*, di menu halaman, menyalin isinya ke alamat baru, tanpa penerima dan ucapan. Salinannya adalah halaman baru dengan tagihan sendiri. Ini juga cara untuk mendapatkan alamat lain.`]],
        ["together", "Mengelola halaman bersama", [`Di *${d.membersTitle}*, pada tab pertama halaman, pilih *${d.inviteMember}* dan isi alamat emailnya. Link di email itu berlaku 14 hari.`, "Mereka bisa mengubah isi dan daftar tamu. Hanya Anda yang bisa membayar, menerbitkan, atau menurunkan halaman, dan Anda bisa mengeluarkan mereka kapan saja."]],
        ["unpublish", "Menurunkan halaman", [`*${d.unpublish}* menutup link sampai Anda menerbitkannya lagi. Isinya tetap ada, dan yang sudah dibayar tetap lunas.`]],
        ["reminders", "Tips dan pengingat", [`Di *${d.account}* Anda bisa meminta tips, promo, dan pengingat: tentang draf yang belum selesai, dan sebulan sebelum hari pernikahan atau ulang tahun tiba lagi. Fitur ini mati sampai Anda menyalakannya, dan setiap email itu punya link untuk berhenti.`]],
        ["review", "Menulis ulasan", [`Setelah ada halaman yang terbit, Anda bisa bercerita di *${d.account}*. Ulasannya kami baca dulu. Anda bisa mengubah atau menghapusnya di sana kapan saja.`]],
        ["data", "Data tamu Anda", ["Nama, nomor WhatsApp, RSVP, ucapan, serta pesan suara dan foto dari tamu dihapus 90 hari setelah halaman berhenti menerima jawaban. Kami mengirim email seminggu sebelumnya, supaya Anda sempat mengunduh daftarnya.", `Untuk menghapusnya lebih cepat, pilih *${d.guestDataDelete}* di *${d.tabs.recipients}*. Ini tidak bisa dibatalkan.`]],
      ],
    },
    "wedding-planner": {
      title: "Merencanakan pernikahan",
      intro: "Tugas, anggaran, dan vendor di satu tempat. Gratis, dan tidak perlu punya undangan.",
      sections: [
        ["start", "Memulai rencana", [{ steps: [`Di *${p.planner}*, pilih *${p.newPlan}*.`, "Isi nama, tanggal kalau sudah ada, dan mata uang yang dipakai.", `Pilih *${p.customs}*. Tugasnya ikut masuk ke daftar.`] }, "Setiap tugas mendapat harinya sendiri, dihitung mundur dari hari pernikahan. Kalau waktunya tinggal beberapa bulan, jaraknya dirapatkan."]],
        ["date", "Mengisi atau memindahkan tanggal", [`Ubah tanggalnya di *${p.settings}*. Tugas yang belum selesai ikut bergeser. Tugas yang sudah selesai tetap di harinya.`]],
        ["money", "Anggaran dan pembayaran", [{ points: [`*${p.budget}* membagi total sesuai kebutuhan, dan menunjukkan yang sudah dipesan dan dibayar.`, `*${p.vendors}* menyimpan vendor yang Anda bandingkan, nomor telepon, dan harganya. Tandai yang jadi sebagai *${p.isBooked}*.`, "Tambahkan pembayaran vendor beserta tanggal jatuh temponya. Kami kirim email 7, 3, dan 1 hari sebelumnya. Ini bisa dimatikan."] }, "Perencana ini hanya mencatat. Pembayaran ke vendor tetap Anda lakukan sendiri."]],
        ["together", "Merencanakan bersama", [`Di *${p.people}*, pilih *${p.makeLink}* lalu kirim ke pasangan, keluarga, atau WO. Mereka perlu akun untuk bergabung.`, `Mereka bisa mengerjakan tugas dan melihat siapa yang harus dihubungi. Nominal tersembunyi sampai Anda menyalakan *${p.seesMoney}* untuk orang itu. *${p.closeLink}* membuat orang baru tidak bisa bergabung.`]],
        ["guests", "Menghitung tamu", [`Di *${p.settings}*, pilih *${p.connect}*. Rencana Anda lalu menampilkan berapa orang yang akan hadir.`]],
      ],
    },
  },
});
