import { INCLUDED_RECIPIENTS, INCLUDED_PHOTOS, MAX_PHOTOS } from "../../domain/billing";
import { ms as site } from "../site/ms";
import { plannerTexts } from "../planner-texts";
import type { HelpWriter } from "../help-guides";

const p = plannerTexts("ms");

export const ms: HelpWriter = (d, { howToPay }) => ({
  title: "Panduan",
  intro: "Cara membuat halaman, menghantarnya kepada tetamu dan mengikuti jawapan mereka.",
  onThisPage: "Di halaman ini",
  next: "Seterusnya",
  previous: "Sebelumnya",
  stuck: "Masih ada masalah?",
  write: "E-melkan soalan anda kepada kami, bersama alamat halaman anda.",
  guides: {
    "getting-started": {
      title: "Buat halaman pertama anda",
      intro: "Daripada akaun kosong hingga jemputan atau kad ucapan yang siap. Mencipta dan melihat pratonton adalah percuma.",
      sections: [
        ["account", "Cipta akaun", ["Daftar dengan e-mel dan kata laluan, atau dengan Google jika butangnya dipaparkan.", `Kami menghantar pautan ke e-mel anda. Buka pautan itu untuk mengesahkan alamat, supaya kami boleh memaklumkan anda apabila halaman diterbitkan. Jika e-mel belum sampai, semak folder spam, kemudian pilih *${d.resendLink}* di *${d.myPages}*.`]],
        [
          "kinds",
          "Jemputan atau kad ucapan?",
          [
            {
              points: [
                "Jemputan mengajak orang datang. Ada nama orang, majlis dengan masa dan tempat, serta RSVP.",
                "Kad ucapan menyampaikan mesej. Tiada majlis dan tiada RSVP, tetapi pembacanya boleh membalas kepada anda.",
              ],
            },
            "Pilih dengan teliti: jenis dan majlis tidak boleh ditukar selepas halaman dicipta. Yang lain semuanya boleh.",
          ],
        ],
        [
          "steps",
          "Isi halaman",
          [
            {
              steps: [
                `Di *${d.myPages}*, pilih *${d.newPage}*.`,
                "Pilih jemputan atau kad ucapan, kemudian majlisnya.",
                `Pilih format, templat dan *${d.pageAddress}*. Alamat ini menjadi sebahagian daripada pautan anda, contohnya wrenletters.online/u/anna-david, dan tidak boleh ditukar kemudian.`,
                `Di bawah *${d.partsTitle}*, matikan yang tidak diperlukan. Isi yang sudah ada tetap disimpan.`,
                "Isi setiap langkah. Kerja anda disimpan apabila anda berpindah langkah, jadi anda boleh berhenti dan menyambungnya kemudian.",
                `Langkah terakhir memaparkan halaman seperti yang akan dilihat tetamu. Apabila sudah sesuai, pilih *${d.payAndPublish}*.`,
              ],
            },
          ],
        ],
        [
          "needed",
          "Yang wajib ada sebelum diterbitkan",
          [
            {
              points: ["Jemputan memerlukan sekurang-kurangnya seorang yang dipaparkan dan satu acara.", "Kad ucapan memerlukan nama pengirim dan mesej."],
            },
            "Selebihnya pilihan. Ruangan kosong tidak dipaparkan di halaman.",
          ],
        ],
      ],
    },
    design: {
      title: "Pilih paparan",
      intro: "Format, templat, foto, video, muzik dan bahasa yang dibaca tetamu.",
      sections: [
        ["format", "Format", ["Format menentukan cara halaman dibuka: sebagai halaman panjang, sampul surat, buku, poster, tiket dan sebagainya. Setiap majlis menawarkan format yang sesuai dengannya.", "Anda boleh menukarnya bila-bila masa. Isinya kekal sama."]],
        [
          "own-design",
          "Reka sendiri",
          [
            "Untuk kad ucapan dan semua jenis jemputan. Buka *Reka bentuk* dalam menu dan tekan *Reka bentuk baharu*, atau pilih *Reka sendiri* pada format halaman anda. Di situ anda menyusun teks, foto, hiasan, warna dan gerakan di kanvas.",
            {
              points: [
                "Mulakan daripada *Contoh*. *Tukar gaya* menukar fon dan warna seluruh reka bentuk tanpa menyentuh isinya.",
                "Seret untuk mengalih, ketik dua kali untuk menulis. Klik kanan, atau tahan jari anda, untuk menyalin, mengunci atau memadam.",
                "Untuk menukar foto, pilih foto itu dan tekan *Ganti foto*, atau seret foto baharu ke atasnya. Saiz dan bingkainya kekal.",
                "Di bawah *Foto*, letakkan salah satu *Bingkai kosong* dan ketik untuk mengisinya. Ketik foto dua kali untuk mengalihkannya di dalam bingkai.",
                "Jika sebahagian foto masih terpotong, pilih *Foto penuh* atau *Samakan bingkai dengan foto*.",
                "Satu reka bentuk boleh ada sehingga 10 halaman. Tekan *Tambah halaman* di bawah halaman terakhir, dan gunakan anak panah di atas setiap halaman untuk menyusunnya. Pada kad ucapan, penerima meleret untuk membuka halaman seterusnya.",
                "Jemputan baharu dibaca dengan menatal: tetamu menekan *Buka jemputan* pada kulit, kemudian menatal ke bawah. Di *Contoh*, *Tambah bahagian* menambah kulit, pembuka, pasangan, majlis, galeri atau penutup dalam gaya yang sama. Di *Cara dibaca*, pilih *Leret halaman* jika anda lebih suka halaman berasingan.",
                "*Nama tetamu* berubah mengikut pautan yang dibuka setiap penerima.",
                "Jemputan mempunyai tab *Majlis*. Nama tuan majlis, nama majlis, tarikh, masa, tempat dan alamat di situ diambil daripada maklumat majlis anda dan berubah bersamanya.",
                "Tab yang sama mempunyai kiraan detik dan butang untuk RSVP, peta, kalendar, hadiah dan ucapan. Letakkan di mana-mana. Butang membawa tetamu ke bahagian itu di bawah reka bentuk anda, dan bahagian itu tetap ada walaupun butangnya tidak digunakan.",
                "Di komputer: tahan Alt sambil menyeret untuk menggandakan, tahan Space untuk bergerak semasa paparan dibesarkan.",
              ],
            },
            "Hanya foto yang digunakan di kanvas dikira dalam bil, bukan yang sekadar dimuat naik. Foto yang tidak ada pada mana-mana kad atau jemputan dipadam secara automatik selepas 30 hari.",
          ],
        ],
        ["template", "Templat", [`Templat ialah lukisan dan animasinya. Yang bertanda *${d.suits}* dibuat untuk majlis anda, tetapi anda boleh menggunakan mana-mana templat.`, `Sesetengah templat adalah premium dan menambah bil. Untuk menukar halaman yang sudah diterbitkan kepada templat premium, pilih *${d.unpublish}* dahulu, pilih templatnya, kemudian bayar.`]],
        [
          "photos",
          "Foto",
          [
            {
              points: [
                "JPG, PNG, WebP, atau HEIC daripada iPhone. Selepas memilih foto, anda boleh memotong, membesarkan dan memusingnya. Foto melebihi 5 MB dikecilkan di situ.",
                `Satu halaman memuatkan sehingga ${MAX_PHOTOS} foto. ${INCLUDED_PHOTOS} foto pertama percuma; setiap foto selepas itu menambah bil.`,
                "Tanpa foto muka depan, muka depan menggunakan lukisan templat.",
                `Di bawah *${d.galleryLayout}*, anda memilih susunan galeri.`,
              ],
            },
          ],
        ],
        ["video", "Video", [`Pilih *${d.uploadVideo}* dan ambil fail MP4 atau MOV sehingga 2 minit dan 100 MB. Satu halaman memuatkan satu video, dan ia ditambah pada bil.`, "Jika telefon anda menyimpan video sebagai HEVC, simpan dahulu sebagai MP4 (H.264) supaya semua tetamu boleh memainkannya.", `Anda juga boleh menggunakan YouTube secara percuma: muat naik video di sana, sebagai *Tidak tersenarai* jika hanya tetamu yang patut melihatnya, dan tampal pautannya di *${d.youtubeLink}*.`, "Tetamu melihat butang main. Tiada apa-apa dimuatkan sehingga mereka menekannya."]],
        ["voice", "Suara anda pada kad", [`Pada kad ucapan, pilih *${d.record}* di bawah *${d.voiceTitle}* dan bercakap sehingga 60 saat. Rakaman disimpan apabila anda berhenti, dan boleh dirakam semula.`, "Penerima menekan butang main untuk mendengarnya. Mesej suara adalah percuma."]],
        ["lettering", "Gaya huruf", [`Di bawah *${d.nameFont}*, anda memilih huruf untuk nama dan tajuk. Ia direka untuk huruf Latin; tulisan lain kekal seperti biasa.`]],
        ["music", "Muzik", ["Pilih lagu daripada pustaka kami secara percuma.", `Atau pilih *${d.uploadSong}*: MP3 sehingga 10 MB yang anda berhak gunakan. Lagu itu hanya digunakan pada halaman ini.`, "Muzik bermula apabila tetamu membuka jemputan atau kad, dan boleh dijeda pada bila-bila masa. Halaman tanpa pembuka, seperti cerita dan buku, menunggu tetamu menekan butang main."]],
        ["language", "Bahasa halaman", [`Di bawah *${d.pageLanguage}*, anda memilih bahasa butang dan label yang dilihat tetamu. Ada 12 bahasa. Teks yang anda tulis sendiri tidak diterjemahkan.`]],
      ],
    },
    guests: {
      title: "Tambah dan jemput tetamu",
      intro: "Beri setiap tetamu pautan sendiri, tentukan siapa melihat majlis yang mana, dan hantar pautannya.",
      sections: [
        ["why", "Mengapa pautan peribadi", ["Halaman menyapa tetamu dengan namanya, dan jawapannya dipadankan dengan senarai anda. Anda juga nampak sama ada pautan itu sudah dibuka.", "Pautan umum juga boleh dikongsi. Fungsinya sama, cuma tetamu menaip nama sendiri semasa menjawab."]],
        [
          "add",
          "Tambah tetamu",
          [
            {
              steps: [
                `Buka halaman anda, pilih *${d.tabs.guests}*, kemudian *${d.tabs.recipients}*.`,
                `Pilih *${d.addRecipient}* untuk seorang tetamu, atau *${d.pasteTitle}* untuk ramai.`,
                `Untuk ramai tetamu, pilih *${d.guestTemplate}*, isi, kemudian ambil fail itu dengan *${d.guestFile}*. Senarai Excel atau CSV anda sendiri juga boleh. Anda juga boleh menampal seorang tetamu setiap baris: nama, koma, kemudian nombor WhatsApp. Nombor boleh dikosongkan.`,
                `Pilih negara untuk nombor tanpa + di depan, kemudian *${d.addAll}*.`,
              ],
            },
            "Fail dibaca pada peranti anda sendiri, dan anda melihat barisnya sebelum menambahnya. Baris yang tidak dapat dibaca kekal dalam kotak, jadi anda boleh membetulkannya dan menambahnya semula. Anda boleh menambah nama atau nombor dalam fail dan memuat naiknya sekali lagi: tetamu yang sudah ada dalam senarai tidak ditambah dua kali.",
            `Harga halaman termasuk ${INCLUDED_RECIPIENTS} penerima. Untuk lebih ramai, hidupkan tambahannya di *${d.tabs.bill}*.`,
          ],
        ],
        ["private", "Jemput sebahagian tetamu ke satu majlis sahaja", ["Anda boleh mengkhaskan satu majlis, contohnya akad nikah, untuk tetamu terpilih.", { steps: [`Pada majlis itu, tandakan *${d.privateEventBadge}*.`, `Di *${d.tabs.recipients}*, ubah seorang tetamu dan tandakan majlis itu di bawah *${d.privateEventsTitle}*.`] }, "Hanya tetamu tersebut melihat majlis itu, pada pautan mereka sendiri. Ia tidak muncul pada pautan umum."]],
        [
          "send",
          "Hantar pautan",
          [
            "Anda menghantar pautan itu sendiri. Kami tidak pernah menulis kepada tetamu anda.",
            {
              points: [
                `*${d.sendWhatsapp}* membuka WhatsApp dengan mesej dan pautan tetamu itu. Anda yang menekan hantar. Mesejnya dalam bahasa halaman anda, dan boleh diubah sebelum dihantar.`,
                `*${d.copyLink}*, dalam menu di sebelah nama tetamu, menyalin pautan untuk e-mel, SMS atau aplikasi lain.`,
              ],
            },
            "Hantar pautan peribadi hanya kepada tetamu yang berkenaan. Sesiapa yang memilikinya boleh menjawab atas nama tetamu itu.",
          ],
        ],
        ["schedule", "Buka kad pada tengah malam", [`Di bawah *${d.openingTitle}*, anda memilih hari dan masa, serta zon waktu penerima. Pautan boleh dihantar sebelum itu.`, `Sebelum masanya, penerima melihat kiraan detik, tanpa tajuk, mesej atau foto anda. Kad terbuka sendiri tepat pada masanya. Jika anda mahu kami menghantar pautan pada saat itu, isi *${d.sendCardTo}*. Kad mesti sudah diterbitkan, dan e-mel anda sendiri sudah disahkan.`]],
        ["lock", "Kunci kad dengan PIN atau soalan", [`Untuk kad ucapan sahaja. Di bawah *${d.lockTitle}*, tulis soalan yang hanya penerima boleh jawab, dan isi jawapannya. Tanpa soalan, penerima diminta memasukkan PIN.`, "Selagi jawapan yang betul belum diberi, tajuk, mesej dan foto kad kekal tersembunyi. Beritahu PIN dengan cara lain, bukan dalam mesej yang sama dengan pautan."]],
        ["qr", "Kod QR", [`Di *${d.tabs.overview}*, *${d.qrTitle}* memberi anda kod dalam warna templat, dalam lima bentuk, contohnya hati. Cetak pada kad atau papan tanda; sesiapa yang mengimbasnya akan membuka halaman anda. Imbas sendiri sekali sebelum mencetak.`]],
        ["picture", "Hantar gambar atau cetak kad", [`Selepas halaman diterbitkan, *${d.imageTitle}* membuat gambar untuk status, story atau sembang, dan PDF bersaiz A5 atau A6. PDF itu mempunyai lebihan 3 mm di setiap sisi untuk dipotong oleh kedai cetak.`]],
      ],
    },
    replies: {
      title: "Ikuti jawapan tetamu",
      intro: "Lihat siapa yang membuka halaman, siapa yang akan hadir dan apa yang mereka tulis.",
      sections: [
        ["status", "Maksud status", [{ points: [`*${d.notSent}*: anda belum menghantar pautan dari sini. Pautan yang anda salin sendiri kekal pada status ini sehingga dibuka.`, `*${d.sent}*: anda memilih *${d.sendWhatsapp}*. Kami tidak nampak sama ada anda menekan hantar di WhatsApp.`, `*${d.opened}*: pautan peribadi itu sudah dibuka.`] }]],
        ["rsvp", "RSVP", ["Tetamu menjawab hadir, tidak hadir atau belum pasti, dan menyatakan bilangan orang yang datang, sehingga 2 orang bagi satu pautan. Tetamu dengan pautan peribadi boleh menjawab semula untuk mengubahnya, dan hanya jawapan terakhir dikira.", `*${d.tabs.responses}* menjumlahkan semuanya, termasuk jumlah orang yang hadir.`, `Anda boleh menetapkan *${d.rsvpDeadline}*. Jawapan diterima sehingga hari itu berakhir. Anda juga boleh menghidupkan soalan tentang makanan dan alahan.`]],
        ["wishes", "Ucapan dan balasan", [`Ucapan pada jemputan boleh dilihat oleh semua yang membuka halaman. Pilih *${d.hide}* di sebelahnya untuk menyembunyikannya daripada halaman.`, "Tetamu boleh menambah pelekat atau mesej suara sehingga 60 saat.", "Balasan pada kad ucapan berbeza: hanya anda yang boleh membacanya."]],
        ["together", "Satu kad daripada ramai orang", [{ steps: [`Dalam kad itu, pilih *${d.openSigning}* di bawah *${d.notesTitle}*. Ini boleh dilakukan sebelum anda membayar.`, `Hantar pautan kepada kawan atau rakan sekerja dengan *${d.copyLink}*.`, `Baca tulisan mereka di *${d.tabs.responses}*. Pilih *${d.hide}* di sebelah yang tidak sesuai.`, `Pilih *${d.closeSigning}* apabila semua sudah selesai.`] }, "Mereka tidak memerlukan akaun, dan tidak melihat tulisan orang lain sehingga mereka melihat kad itu."]],
        ["export", "Muat turun senarai", [`*${d.downloadCsv}* memberi anda fail yang boleh dibuka dalam Excel atau Google Sheets.`]],
        ["closing", "Bila jawapan ditutup", ["Jemputan menerima RSVP dan ucapan sehingga 1 tahun selepas acara terakhir, kad ucapan sehingga 90 hari selepas diterbitkan atau dibuka. Selepas itu halaman kekal dalam talian, tetapi tidak lagi menerima jawapan."]],
      ],
    },
    "check-in": {
      title: "Daftar masuk tetamu di pintu",
      intro: "Setiap tetamu menunjukkan kod QR, dan kaunter tetamu melihat siapa yang sudah tiba. Untuk jemputan sahaja.",
      sections: [
        ["prepare", "Sebelum hari majlis", [{ steps: [`Buka *${d.tabs.guests}*, kemudian *${d.tabs.checkin}*, dan pilih *${d.turnOnCheckin}*. Ini tambahan berbayar.`, "Bayar tambahan itu. Kod QR berfungsi selepas halaman diterbitkan dan tambahannya dibayar.", "Buat PIN 6 angka untuk kaunter tetamu.", `Hantar alamat kaunter, dengan *${d.copyLink}*, dan PIN kepada petugas di pintu.`] }, "Tetamu yang sudah membuka pautannya sebelum ini akan melihat kod QR apabila membukanya semula. Hanya pautan peribadi mempunyai kod ini."]],
        ["door", "Di pintu masuk", [{ steps: ["Buka kaunter pada telefon dan masukkan PIN.", "Imbas kod QR tetamu dengan kamera telefon, atau cari mengikut nama.", "Semak bilangan orang dan tandakan mereka hadir."] }, "Kesilapan boleh dibetulkan atau dibatalkan. Kaunter memerlukan sambungan internet."]],
        ["after", "Selepas majlis", [`Pilih *${d.closeDesk}*. Semua kaunter yang dibuka akan dilog keluar, dan senarai yang hadir kekal pada halaman anda.`]],
      ],
    },
    "guest-photos": {
      title: "Kumpulkan foto daripada tetamu",
      intro: "Tetamu menghantar foto yang mereka ambil ke satu album, tanpa aplikasi atau akaun. Untuk jemputan sahaja.",
      sections: [
        ["start", "Sebelum hari majlis", [{ steps: [`Buka *${d.tabs.guests}*, kemudian *${d.tabs.album}*, dan pilih *${d.turnOnAlbum}*. Ini tambahan berbayar.`, "Bayar tambahan itu. Album dibuka selepas halaman diterbitkan dan tambahannya dibayar.", "Cetak kod QR untuk meja tetamu, atau kongsi pautannya. Tetamu juga menemui album itu pada jemputan anda."] }]],
        ["approve", "Pilih yang dilihat semua orang", [`Foto baharu hanya dilihat oleh anda. Pilih *${d.approve}* untuk satu foto, atau *${d.approveAll}*. Foto juga boleh disembunyikan atau dipadam kemudian.`, "Satu album memuatkan sehingga 500 foto. Foto dikecilkan pada telefon tetamu, dan lokasi foto diambil dibuang."]],
        ["photobox", "Photobooth", ["Halaman yang sama mempunyai photobooth. Tetamu bergambar dengan telefon sendiri, memilih susunan dan kertas, kemudian menyimpan hasilnya atau menghantarnya ke album.", "Tiada apa-apa keluar dari telefon sehingga mereka menghantarnya, dan anda meluluskannya seperti foto lain."]],
        ["keep", "Simpan foto", [`*${d.downloadAll}* memberi anda semua foto dalam satu fail. Lakukan pada masanya: foto daripada tetamu dipadam bersama data tetamu yang lain.`]],
      ],
    },
    payments: {
      title: "Bayar dan terbitkan",
      intro: "Anda membayar sekali untuk satu halaman, mengikut isinya. Tiada langganan.",
      sections: [
        ["bill", "Apa yang ada dalam bil", ["Halaman itu sendiri, dan hanya tambahan yang anda gunakan: foto, video yang dimuat naik, templat premium, lebih ramai penerima, daftar masuk dan album foto tetamu. Anggarannya dipaparkan semasa anda bekerja.", `*${site.billItems.bundle}* merangkumi semua itu dengan satu harga, kecuali domain sendiri. Jika membeli satu demi satu lebih mahal, bil menggunakan harga pakej dengan sendirinya. Bayaran sebelum ini ditolak daripada harganya.`, `Kad ucapan dengan tema percuma diterbitkan tanpa bayaran dan membawa tulisan kecil nama Wrenletters. Tulisan itu boleh dibuang di *${d.tabs.bill}*.`, "Harga semasa ada di halaman harga."]],
        ["pay", "Cara membayar", [howToPay, "Biarkan halaman pembayaran terbuka sehingga ia menyatakan bayaran sudah diterima. Anda juga boleh menutupnya: halaman tetap akan diterbitkan."]],
        ["discount", "Guna kod diskaun", [`Pilih *${d.discountCode}* semasa membayar, taip kodnya dan tekan *${d.applyCode}*. Harga biasa dipotong dan jumlah baharu dipaparkan sebelum anda membayar.`, "Hanya satu diskaun dikira pada satu masa. Jika jualan murah lebih besar daripada kod anda, anda mendapat harga jualan murah itu."]],
        ["later", "Menambah sesuatu kemudian", [`Anda boleh terus mengubah halaman selepas diterbitkan. Foto atau tambahan baharu mendapat bil kecilnya sendiri di *${d.tabs.bill}*, dan tetamu melihatnya selepas dibayar. Mengubah teks, masa dan tempat adalah percuma.`, "Membuang sesuatu tidak mengembalikan wang."]],
        ["receipt", "Resit", [`Setiap bayaran mempunyai resit di *${d.paymentsTitle}*. Pilih *${d.printReceipt}* untuk menyimpannya.`]],
        ["problem", "Sudah bayar, tetapi halaman belum diterbitkan?", ["Tunggu beberapa minit dan muat semula. Jika tiada perubahan, e-melkan alamat halaman anda dan masa anda membayar. Jangan bayar sekali lagi."]],
      ],
    },
    manage: {
      title: "Ubah, salin atau tutup halaman",
      intro: "Apa yang masih boleh dilakukan selepas diterbitkan, dan apa yang berlaku kepada data tetamu anda.",
      sections: [
        ["edit", "Ubah sesuatu", [`Pilih *${d.tabs.edit}*. Tetamu melihat perubahannya apabila mereka membuka pautan lagi, jadi pautan tidak perlu dihantar semula. Jika masa atau tempat berubah, maklumkan juga kepada tetamu anda.`]],
        ["copy", "Guna halaman sekali lagi", [`*${d.duplicateTitle}*, dalam menu halaman, menyalin isinya ke alamat baharu, tanpa penerima dan ucapan. Salinan itu halaman baharu dengan bilnya sendiri. Ini juga caranya untuk mendapatkan alamat lain.`]],
        ["together", "Urus halaman bersama", [`Di bawah *${d.membersTitle}*, pada tab pertama halaman, pilih *${d.inviteMember}* dan masukkan alamat e-melnya. Pautan dalam e-mel itu sah selama 14 hari.`, "Mereka boleh mengubah isi dan senarai tetamu. Hanya anda boleh membayar, menerbitkan atau menutup halaman, dan anda boleh mengeluarkan mereka bila-bila masa."]],
        ["unpublish", "Tutup halaman", [`*${d.unpublish}* menutup pautan sehingga anda menerbitkannya semula. Isinya kekal, dan yang sudah dibayar tetap dikira berbayar.`]],
        ["reminders", "Tip dan peringatan", [`Di bawah *${d.account}*, anda boleh meminta tip, tawaran dan peringatan: tentang draf yang belum siap, dan sebulan sebelum ulang tahun perkahwinan atau hari jadi tiba lagi. Ia tertutup sehingga anda menghidupkannya, dan setiap e-mel ini mempunyai pautan untuk menghentikannya.`]],
        ["review", "Tulis ulasan", [`Selepas halaman diterbitkan, anda boleh berkongsi pengalaman anda di *${d.account}*. Kami membacanya dahulu. Anda boleh mengubah atau memadamnya di situ bila-bila masa.`]],
        ["data", "Data tetamu anda", ["Nama, nombor WhatsApp, RSVP, ucapan, serta mesej suara dan foto daripada tetamu dipadam 90 hari selepas halaman berhenti menerima jawapan. Kami menghantar e-mel seminggu sebelumnya supaya anda sempat memuat turun senarai.", `Untuk memadamnya lebih awal, pilih *${d.guestDataDelete}* di *${d.tabs.recipients}*. Tindakan ini tidak boleh dibatalkan.`]],
      ],
    },
    "wedding-planner": {
      title: "Rancang perkahwinan",
      intro: "Tugasan, bajet dan vendor di satu tempat. Percuma, dan anda tidak memerlukan jemputan untuk menggunakannya.",
      sections: [
        ["start", "Mulakan pelan", [{ steps: [`Di *${p.planner}*, pilih *${p.newPlan}*.`, "Isi nama, tarikh jika sudah ada, dan mata wang yang anda gunakan untuk membayar.", `Pilih *${p.customs}*. Tugasannya ditambah ke dalam senarai.`] }, "Setiap tugasan mendapat harinya sendiri, dikira ke belakang dari hari perkahwinan. Jika tinggal beberapa bulan sahaja, jarak antara hari menjadi lebih rapat."]],
        ["date", "Tetapkan atau ubah tarikh", [`Ubah tarikh di *${p.settings}*. Tugasan yang belum selesai turut beralih. Tugasan yang sudah selesai kekal pada harinya.`]],
        ["money", "Bajet dan bayaran", [{ points: [`*${p.budget}* membahagikan jumlahnya mengikut keperluan anda, dan menunjukkan yang sudah ditempah dan dibayar.`, `*${p.vendors}* menyimpan vendor yang anda bandingkan, nombor telefon dan harganya. Tandakan yang anda pilih sebagai *${p.isBooked}*.`, "Tambah bayaran vendor dengan tarikh akhirnya. Kami menghantar e-mel 7, 3 dan 1 hari sebelumnya. Anda boleh mematikannya."] }, "Perancang ini hanya menyimpan catatan. Ia tidak membayar vendor anda."]],
        ["together", "Rancang bersama", [`Di bawah *${p.people}*, pilih *${p.makeLink}* dan hantarkannya kepada pasangan, keluarga atau perancang anda. Mereka memerlukan akaun untuk menyertai.`, `Mereka boleh membuat tugasan dan melihat siapa yang perlu dihubungi. Jumlah wang kekal tersembunyi sehingga anda menghidupkan *${p.seesMoney}* untuk orang itu. *${p.closeLink}* menghalang orang baharu daripada menyertai.`]],
        ["guests", "Kira tetamu anda", [`Di *${p.settings}*, pilih *${p.connect}* anda. Pelan kemudian menunjukkan berapa orang yang akan hadir.`]],
      ],
    },
  },
});
