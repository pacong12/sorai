import type { TintName } from "../domain/theme-tints";
import type { Locale } from "./locales";

/** T-121: what the colors of a theme are called, for the catalog and the dashboard. */
type TintTexts = { /** The heading over the choices. */ label: string; names: Record<TintName, string> };

const ORDER = ["burgundy", "emerald", "navy", "plum", "rose", "black", "olive", "blue", "blush", "ivory", "maroon", "violet", "clay", "hydrangea", "peach", "lily", "wine", "noon", "sunset", "blossom", "dusk", "amber", "teal", "cherry", "grape", "red", "gold", "indigo", "earth"] as const satisfies readonly TintName[];

/** One line per language: the heading, then the names in the order above. */
const LINES: Record<Locale, string> = {
  en: "Color|Burgundy|Emerald|Navy|Plum|Rose|Black|Olive|Blue|Blush|Ivory|Maroon|Violet|Clay|Hydrangea|Peach|Lily|Wine|Noon|Sunset|Blossom|Dusk|Amber|Teal|Cherry|Grape|Red|Gold|Indigo|Earth",
  id: "Warna|Merah anggur tua|Zamrud|Biru dongker|Prem|Merah muda tua|Hitam|Zaitun|Biru|Merah muda|Gading|Merah marun|Ungu|Tanah liat|Hortensia|Persik|Lili putih|Merah anggur|Siang|Matahari terbenam|Bunga sakura|Senja|Kuning sawo|Hijau kebiruan|Ceri|Anggur ungu|Merah|Emas|Nila|Cokelat tanah",
  ms: "Warna|Merah anggur tua|Zamrud|Biru laut tua|Plum|Merah jambu tua|Hitam|Zaitun|Biru|Merah jambu|Gading|Merah manggis|Ungu|Tanah liat|Hydrangea|Pic|Lili putih|Merah wain|Tengah hari|Matahari terbenam|Bunga sakura|Senja|Kuning ambar|Hijau kebiruan|Ceri|Ungu anggur|Merah|Emas|Nila|Coklat tanah",
  ar: "اللون|عنابي|زمردي|كحلي|برقوقي|وردي غامق|أسود|زيتوني|أزرق|وردي فاتح|عاجي|خمري|بنفسجي|طيني|كوبية|خوخي|زنبقي|نبيذي|ظهيرة|غروب|زهر الربيع|شفق|كهرماني|أزرق مخضر|كرزي|عنبي|أحمر|ذهبي|نيلي|ترابي",
  de: "Farbe|Burgunder|Smaragd|Marineblau|Pflaume|Altrosa|Schwarz|Olive|Blau|Zartrosa|Elfenbein|Kastanienrot|Violett|Ton|Hortensie|Pfirsich|Lilie|Weinrot|Mittag|Sonnenuntergang|Blüte|Dämmerung|Bernstein|Petrol|Kirsche|Traube|Rot|Gold|Indigo|Erde",
  es: "Color|Burdeos|Esmeralda|Azul marino|Ciruela|Rosa|Negro|Oliva|Azul|Rosa pálido|Marfil|Granate|Violeta|Arcilla|Hortensia|Melocotón|Lirio|Vino|Mediodía|Atardecer|Flor de cerezo|Crepúsculo|Ámbar|Verde azulado|Cereza|Uva|Rojo|Dorado|Índigo|Tierra",
  fr: "Couleur|Bordeaux|Émeraude|Bleu marine|Prune|Rose|Noir|Olive|Bleu|Rose poudré|Ivoire|Grenat|Violet|Argile|Hortensia|Pêche|Lys|Lie-de-vin|Midi|Coucher de soleil|Fleur de cerisier|Crépuscule|Ambre|Bleu canard|Cerise|Raisin|Rouge|Or|Indigo|Terre",
  hi: "रंग|बरगंडी|पन्ना हरा|गहरा नीला|आलूबुखारा|गुलाबी|काला|जैतूनी|नीला|हल्का गुलाबी|हाथीदांत|मैरून|बैंगनी|मिट्टी|हाइड्रेंजिया|आड़ू|लिली|वाइन|दोपहर|सूर्यास्त|चेरी के फूल|सांझ|अंबर|नीला-हरा|चेरी|अंगूरी|लाल|सुनहरा|नील|भूरा",
  ja: "色|バーガンディ|エメラルド|ネイビー|プラム|ローズ|ブラック|オリーブ|ブルー|ブラッシュピンク|アイボリー|マルーン|バイオレット|クレイ|あじさい|ピーチ|リリー|ワイン|昼|夕焼け|桜|夕暮れ|アンバー|ティール|チェリー|グレープ|赤|ゴールド|藍|アース",
  ko: "색상|버건디|에메랄드|네이비|플럼|로즈|블랙|올리브|블루|연분홍|아이보리|마룬|바이올렛|클레이|수국|피치|백합|와인|한낮|노을|벚꽃|해질녘|앰버|틸|체리|포도|레드|골드|인디고|어스 브라운",
  pt: "Cor|Bordô|Esmeralda|Azul-marinho|Ameixa|Rosa|Preto|Oliva|Azul|Rosa-claro|Marfim|Grená|Violeta|Argila|Hortênsia|Pêssego|Lírio|Vinho|Meio-dia|Pôr do sol|Flor de cerejeira|Crepúsculo|Âmbar|Verde-azulado|Cereja|Uva|Vermelho|Dourado|Índigo|Terra",
  zh: "颜色|勃艮第红|祖母绿|藏青|梅子紫|玫瑰红|黑色|橄榄绿|蓝色|浅粉|象牙白|褐红|紫罗兰|陶土|绣球蓝|蜜桃|百合白|酒红|正午|日落|樱花|黄昏|琥珀|蓝绿|樱桃红|葡萄紫|红色|金色|靛蓝|大地棕",
};

export function tintTexts(locale: Locale): TintTexts {
  const [label = "", ...names] = LINES[locale].split("|");
  return { label, names: Object.fromEntries(ORDER.map((tint, index) => [tint, names[index] ?? tint])) as TintTexts["names"] };
}
