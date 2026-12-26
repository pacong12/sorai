import type { PageTheme } from "../domain/themes";
import type { Locale } from "./locales";

/** What one design looks like in motion, in words, so its page says more than its name and price. */
export type TemplateTexts = { about: string; wording: string; more: string; everything: string; themes: Record<PageTheme, string> };

const en: TemplateTexts = {
  about: "About this design",
  wording: "Words to start with",
  more: "More designs like this",
  everything: "Change the names, dates, photos and lettering. Guests need no app: they open their link in any browser, on a phone or a computer.",
  themes: {
    roses: "A garden gate covered in climbing roses. The roses open one by one, the gate swings aside, and doves or butterflies fly through to the first page. Soft pinks and deep greens give it a romantic, classic feeling that suits formal and relaxed events alike.",
    party: "Balloons blow up in front of your guests, a layered cake builds itself, and confetti rains over the title. The colours are bright and playful, so it works best when the mood is loud, the guests are young, or the cake is the main event.",
    campus: "A giant book falls open, the campus building rises from its pages, and mortarboards fly into the air. It turns years of study into one cheerful scene, with room for the degree, the school and a photo in cap and gown.",
    fireworks: "A fuse sparks, a rocket climbs, and the night sky fills with colour above a fair with a turning Ferris wheel. The dark background makes names and dates glow, which makes it a natural choice for evening events and the turn of the year.",
    jawa: "A Javanese shadow play. Wayang figures move behind a lit screen while fireflies drift through the dark, in browns and golds that recall batik. It is a respectful choice for families who want tradition at the centre without heavy ornament.",
    bali: "A split temple gate, the candi bentar, opens at sunrise. Behind it a dancer appears, followed by the Barong, among frangipani and stone carving. It suits a ceremony on the island, and anyone who left a piece of their heart there.",
    melayu: "A wau, the great Malay moon kite, climbs into the sky while rebana ubi drummers play below. Calm greens and gold keep the page festive but dignified, at home at a kenduri, an open house or a family celebration.",
    japan: "A folding fan opens to show cranes or a beckoning cat, and cherry petals drift across the page. The drawing is light, with plenty of empty space, so short texts and a few good photos look their best on it.",
    china: "The full moon rises, lanterns light up, and a dragon and lions dance beneath them. At weddings and engagements the double happiness sign appears too. Red and gold carry good fortune, and make names stand out at first glance.",
    korea: "A folding screen opens onto a hanok courtyard in autumn. A magpie, the bearer of good news, lands among the falling maple leaves. Quiet colours and clear lines give the page the calm of a family house on a holiday morning.",
    india: "A curtain of marigolds parts, a rangoli draws itself on the floor, and a peacock and an elephant greet your guests in front of a palace. Rich colours and many details suit celebrations that last for several days.",
    arab: "Star tiles click into place, a crescent rises over the dunes, and a caravan of camels crosses the horizon. Deep blue and gold set a serene tone that fits religious and family occasions.",
    portugal: "Blue azulejo tiles turn over one by one, a yellow tram climbs the hill, and gulls circle above the sea. It feels like a holiday by the coast: fresh, bright and a little nostalgic, lovely for a summer date.",
    mexico: "Scissors cut papel picado into lace, a piñata swings, and paper confetti fills the sky. Every colour is allowed at once. Choose it when you want guests to hear the music before they arrive.",
    france: "The Eiffel Tower builds itself against the evening sky, a hot-air balloon floats past, and lavender petals blow through the picture. Soft purples and greys make it elegant and romantic without trying too hard.",
    alpine: "Someone shakes a snow globe. Flakes swirl, settle on the roofs, and the windows of a mountain village light up one after another. At Christmas a decorated tree stands in the square. A warm page for the coldest months.",
  },
};

const id: TemplateTexts = {
  about: "Tentang desain ini",
  wording: "Contoh kata-kata pembuka",
  more: "Desain lain yang cocok",
  everything: "Nama, tanggal, foto, dan jenis huruf bisa Anda ubah. Tamu tidak perlu memasang aplikasi: tautannya terbuka di browser apa pun, di HP maupun komputer.",
  themes: {
    roses: "Sebuah gerbang taman yang dipenuhi mawar rambat. Bunganya mekar satu per satu, gerbang terbuka, lalu merpati atau kupu-kupu terbang menuju halaman pertama. Merah muda lembut dan hijau tua memberi kesan romantis dan klasik, cocok untuk acara resmi maupun santai.",
    party: "Balon ditiup di depan mata tamu, kue bersusun naik satu per satu, dan konfeti turun di atas judul. Warnanya cerah dan jenaka, paling pas untuk acara yang ramai, tamu yang masih kecil, atau pesta yang bintangnya adalah kue.",
    campus: "Sebuah buku raksasa terbuka, gedung kampus berdiri dari halamannya, dan toga dilempar ke udara. Bertahun-tahun kuliah menjadi satu adegan yang riang, dengan tempat untuk gelar, nama kampus, dan foto bertoga.",
    fireworks: "Sumbu menyala, roket melesat, dan langit malam penuh warna di atas pasar malam dengan bianglala yang berputar. Latar gelap membuat nama dan tanggal tampak bersinar, jadi cocok untuk acara malam hari dan pergantian tahun.",
    jawa: "Pertunjukan wayang kulit. Tokoh-tokohnya bergerak di balik kelir yang terang, sementara kunang-kunang melayang di kegelapan, dalam cokelat dan emas yang mengingatkan pada batik. Pilihan santun bagi keluarga yang ingin adat terasa tanpa hiasan berlebihan.",
    bali: "Candi bentar terbuka saat matahari terbit. Di baliknya muncul seorang penari, disusul Barong, di antara bunga kamboja dan ukiran batu. Cocok untuk upacara di Pulau Dewata, juga bagi siapa pun yang hatinya tertinggal di sana.",
    melayu: "Wau bulan naik ke langit, diiringi tabuhan rebana ubi di bawahnya. Hijau yang tenang dan emas membuat halaman tetap meriah tetapi berwibawa, pas untuk kenduri, rumah terbuka, dan perayaan keluarga.",
    japan: "Kipas lipat terbuka memperlihatkan bangau atau maneki-neko, lalu kelopak sakura melayang di halaman. Gambarnya ringan dengan banyak ruang kosong, sehingga kalimat pendek dan beberapa foto pilihan tampil paling indah.",
    china: "Bulan purnama terbit, lampion menyala, lalu liong dan barongsai menari di bawahnya. Pada pernikahan dan pertunangan muncul pula aksara kebahagiaan ganda. Merah dan emas membawa harapan baik dan membuat nama langsung terlihat.",
    korea: "Penyekat lipat terbuka ke halaman hanok di musim gugur. Seekor murai, pembawa kabar baik, hinggap di antara daun maple yang berguguran. Warna teduh dan garis yang bersih memberi ketenangan rumah keluarga di pagi hari libur.",
    india: "Tirai bunga marigold tersibak, rangoli tergambar di lantai, lalu merak dan gajah menyambut tamu di depan istana. Warna yang kaya dan detail yang banyak cocok untuk perayaan yang berlangsung beberapa hari.",
    arab: "Ubin bintang terpasang satu per satu, bulan sabit naik di atas bukit pasir, dan kafilah unta melintas di cakrawala. Biru tua dan emas memberi suasana teduh yang pas untuk acara keagamaan dan keluarga.",
    portugal: "Ubin azulejo biru berbalik satu per satu, trem kuning menanjak, dan burung camar berputar di atas laut. Rasanya seperti liburan di pesisir: segar, terang, dan sedikit nostalgia, cocok untuk acara siang hari.",
    mexico: "Gunting memotong kertas picado menjadi renda, piñata berayun, dan konfeti kertas memenuhi langit. Semua warna boleh hadir bersamaan. Pilih desain ini kalau Anda ingin tamu seolah mendengar musiknya sebelum tiba.",
    france: "Menara Eiffel tersusun di langit senja, balon udara melintas, dan kelopak lavender tertiup angin. Ungu lembut dan abu-abu membuatnya anggun dan romantis tanpa berlebihan.",
    alpine: "Sebuah bola kaca digoyang. Salju berputar lalu turun di atap, dan jendela desa di pegunungan menyala satu demi satu. Saat Natal, pohon berhias berdiri di alun-alunnya. Halaman yang hangat untuk musim yang dingin.",
  },
};

const TEXTS: Partial<Record<Locale, TemplateTexts>> = { id, en };

/** The languages in which a template page has a text of its own. In the others it works the same, but search engines are asked to skip it. */
export const templateLanguages = Object.keys(TEXTS) as readonly Locale[];
export const templateTexts = (locale: Locale): TemplateTexts | undefined => TEXTS[locale];
