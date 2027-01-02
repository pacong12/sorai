import type { PageFormat } from "./page-formats";
import { tintOf, tintsOf } from "./theme-tints";

type ThemeSpec = {
  /** Shown to staff; customers see the template's own name. */
  label: string;
  /** Left out for themes that are not from one country. */
  country?: string;
  /** Flat, or a pop-up whose sheets stand up with real depth. */
  depth: "2d" | "3d";
  /** What moves on the cover, in words; drawn in src/views/scenes/motion.tsx. */
  motion: string;
};

/**
 * Looks of public pages. A theme is more than colors: each has its own drawing (src/views/scenes), its own animation
 * and a daisyUI palette of the same name in src/themes.css. New ones are added in code; templates that use them are managed by admins.
 */
export const PAGE_THEMES = {
  velvet: { label: "Tirai Beludru", depth: "2d", motion: "Tirai beludru dibuka, lampu gantung menyala, dan serbuk emas" },
  gebyok: { label: "Gebyok", country: "ID", depth: "2d", motion: "Pintu jati berukir terbuka ke rumah adat Jawa; peti wayang, gulungan beber, joglo lipat, dan kain batik tulis di format lain (three.js)" },
  letter: { label: "Surat Bersegel", depth: "2d", motion: "Amplop dibuka, kartu naik, dan kupu-kupu" },
  mihrab: { label: "Lorong Mihrab", depth: "2d", motion: "Taman cahaya pada malam hari: gerbang bintang terbuka, lalu tamu berjalan lewat pelataran berair, jendela kaca warna, balai tiang, dan danau lampu sampai di bawah kubah (three.js)" },
  bouquet: { label: "Bunga Cat Air", depth: "2d", motion: "Sapuan cat air merekah menjadi bunga" },
  pixel: { label: "Desa Piksel", depth: "2d", motion: "Desa permainan tersusun kotak demi kotak" },
  vinyl: { label: "Piringan Hitam", depth: "2d", motion: "Piringan keluar dari sampulnya lalu berputar" },
  minang: { label: "Rumah Gadang", country: "ID", depth: "2d", motion: "Sehari di nagari: dari rumah gadang di pagi hari, lewat sawah, danau, dan tari piring, sampai pelaminan di atas air pada malam hari (three.js)" },
  batak: { label: "Ruma Bolon", country: "ID", depth: "2d", motion: "Kain ulos terurai, perahu melintasi danau" },
  roses: { label: "Gerbang Mawar", depth: "3d", motion: "Mawar mekar, merpati atau kupu-kupu" },
  party: { label: "Pesta Balon", depth: "3d", motion: "Balon ditiup, kue bersusun, dan konfeti" },
  campus: { label: "Wisuda", depth: "2d", motion: "Buku raksasa terbuka, gedung kampus berdiri, dan toga dilempar" },
  fireworks: { label: "Kembang Api", depth: "3d", motion: "Sumbu menyala, roket melesat, dan bianglala pasar malam berputar" },
  jawa: { label: "Wayang Jawa", country: "ID", depth: "2d", motion: "Pertunjukan wayang dan kunang-kunang" },
  bali: { label: "Gapura Bali", country: "ID", depth: "3d", motion: "Pendakian ke pura gunung: dari candi bentar saat matahari terbenam, lewat air terjun, kolam teratai, dan hutan beringin, sampai bale di atas awan dengan bulan purnama (three.js)" },
  melayu: { label: "Wau Melayu", country: "MY", depth: "2d", motion: "Wau naik ke langit, pemain rebana ubi" },
  japan: { label: "Jepang", country: "JP", depth: "3d", motion: "Kipas terbuka, bangau atau maneki-neko, dan sakura" },
  china: { label: "Tiongkok", country: "CN", depth: "3d", motion: "Bulan purnama, liong, barongsai, dan lampion" },
  korea: { label: "Korea", country: "KR", depth: "2d", motion: "Penyekat lipat terbuka, murai, dan daun maple" },
  india: { label: "India", country: "IN", depth: "3d", motion: "Tirai bunga, rangoli, merak, dan gajah" },
  arab: { label: "Arab", country: "SA", depth: "3d", motion: "Ubin bintang terpasang, bulan sabit, dan kafilah unta" },
  portugal: { label: "Portugal", country: "PT", depth: "3d", motion: "Ubin azulejo berbalik, trem kuning, dan burung camar" },
  mexico: { label: "Meksiko", country: "MX", depth: "3d", motion: "Kertas picado digunting, piñata, dan confetti kertas" },
  france: { label: "Prancis", country: "FR", depth: "3d", motion: "Menara Eiffel tersusun, balon udara, dan kelopak lavender" },
  alpine: { label: "Desa Salju", country: "DE", depth: "3d", motion: "Bola kaca digoyang, salju berputar, dan jendela desa menyala" },
} as const satisfies Record<string, ThemeSpec>;

export type PageTheme = keyof typeof PAGE_THEMES;

/**
 * T-134, T-138: their long page is a walk in 3D (src/views/public/formats/tour.tsx, src/client/tours). They are what premium
 * customers pay for, so every walk has its own light, its own way through and its own ending.
 */
export const TOUR_THEMES: readonly PageTheme[] = ["gebyok", "minang", "bali", "mihrab"];
export const hasTour = (theme: PageTheme): boolean => TOUR_THEMES.includes(theme);

/** T-139: of these themes the envelope, the book, the folded card and the sheet stand up in 3D (src/client/popups). */
export const POP_UP_THEMES: readonly PageTheme[] = ["gebyok", "minang", "bali", "mihrab"];
export const POP_UP_FORMATS: readonly PageFormat[] = ["envelope", "book", "fold", "sheet"];
/** T-141: these have a price of their own. */
export const is3D = (theme: PageTheme): boolean => TOUR_THEMES.includes(theme) || POP_UP_THEMES.includes(theme);
export const popsUp = (theme: PageTheme, format: PageFormat): boolean => POP_UP_THEMES.includes(theme) && POP_UP_FORMATS.includes(format);

/** Drawings with a sign that only fits these occasions (囍, a Christmas tree, mortarboards). Other occasions get the same scene without it. */
const SIGN_OCCASIONS: Partial<Record<PageTheme, readonly string[]>> = {
  china: ["wedding", "anniversary", "engagement"],
  alpine: ["christmas"],
  campus: ["graduation", "congratulations"],
};
export const hasSign = (theme: PageTheme, occasion: string): boolean => SIGN_OCCASIONS[theme]?.includes(occasion) ?? false;

/** File name, without extension, of the still picture that scripts/render-art.ts writes. */
export function scenePicture(theme: PageTheme, occasion: string, tint?: string | null): string {
  if (hasSign(theme, occasion)) return `${theme}-sign`;
  const color = tintOf(theme, tint);
  // A theme's own color goes without a name.
  return color && color !== tintsOf(theme)[0] ? `${theme}-${color}` : theme;
}
/** An occasion that shows the sign, for themes that have one. */
export const signOccasion = (theme: PageTheme): string | undefined => SIGN_OCCASIONS[theme]?.[0];
export const PAGE_THEME_NAMES = Object.keys(PAGE_THEMES) as [PageTheme, ...PageTheme[]];

export function isPageTheme(value: string): value is PageTheme {
  return Object.hasOwn(PAGE_THEMES, value);
}

export const themeSpec = (theme: PageTheme): ThemeSpec => PAGE_THEMES[theme];

/** Premium templates are billed as one item (src/domain/billing.ts). */
export const TEMPLATE_TIERS = ["free", "premium"] as const;
export type TemplateTier = (typeof TEMPLATE_TIERS)[number];
