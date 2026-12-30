/** Letters for a design, all under the SIL Open Font License and served by us. scripts/build-design.ts copies the files; a browser only fetches the ones in use. */
export const DESIGN_FONTS = {
  classic: { family: "DM Serif Display", package: "dm-serif-display", fallback: "serif", bold: false },
  elegant: { family: "Playfair Display", package: "playfair-display", fallback: "serif", bold: true },
  slender: { family: "Cormorant Garamond", package: "cormorant-garamond", fallback: "serif", bold: true },
  literary: { family: "Lora", package: "lora", fallback: "serif", bold: true },
  roman: { family: "Cinzel", package: "cinzel", fallback: "serif", bold: true },
  script: { family: "Great Vibes", package: "great-vibes", fallback: "cursive", bold: false },
  dancing: { family: "Dancing Script", package: "dancing-script", fallback: "cursive", bold: true },
  brush: { family: "Pacifico", package: "pacifico", fallback: "cursive", bold: false },
  handwritten: { family: "Caveat", package: "caveat", fallback: "cursive", bold: true },
  modern: { family: "Josefin Sans", package: "josefin-sans", fallback: "sans-serif", bold: true },
  clean: { family: "Montserrat", package: "montserrat", fallback: "sans-serif", bold: true },
  round: { family: "Quicksand", package: "quicksand", fallback: "sans-serif", bold: true },
  playful: { family: "Fredoka", package: "fredoka", fallback: "sans-serif", bold: true },
  tall: { family: "Bebas Neue", package: "bebas-neue", fallback: "sans-serif", bold: false },
  arabic: { family: "Amiri", package: "amiri", fallback: "serif", bold: true },
  arabicRuqaa: { family: "Aref Ruqaa", package: "aref-ruqaa", fallback: "serif", bold: true },
  hindi: { family: "Tiro Devanagari Hindi", package: "tiro-devanagari-hindi", fallback: "serif", bold: false },
  chinese: { family: "Ma Shan Zheng", package: "ma-shan-zheng", fallback: "cursive", bold: false },
  japanese: { family: "Yuji Syuku", package: "yuji-syuku", fallback: "serif", bold: false },
  japaneseRound: { family: "Zen Maru Gothic", package: "zen-maru-gothic", fallback: "sans-serif", bold: false },
  korean: { family: "Gowun Batang", package: "gowun-batang", fallback: "serif", bold: false },
  koreanPen: { family: "Nanum Pen Script", package: "nanum-pen-script", fallback: "cursive", bold: false },
} as const satisfies Record<string, { family: string; package: string; fallback: "serif" | "sans-serif" | "cursive"; /** A real bold file, not one the browser smears. */ bold: boolean }>;

export type DesignFont = keyof typeof DESIGN_FONTS;
export const DESIGN_FONT_CODES = Object.keys(DESIGN_FONTS) as [DesignFont, ...DesignFont[]];

/** Letters this page's language can be written in first, then the rest. */
const FONTS_OF_LANGUAGE: Record<string, readonly DesignFont[]> = {
  ar: ["arabic", "arabicRuqaa"],
  hi: ["hindi"],
  zh: ["chinese"],
  ja: ["japanese", "japaneseRound"],
  ko: ["korean", "koreanPen"],
};
export function fontsFor(locale: string): DesignFont[] {
  const first = FONTS_OF_LANGUAGE[locale] ?? [];
  return [...first, ...DESIGN_FONT_CODES.filter((font) => !first.includes(font))];
}
export const defaultFont = (locale: string, latin: DesignFont): DesignFont => FONTS_OF_LANGUAGE[locale]?.[0] ?? latin;

/** Where scripts/build-design.ts puts the rules of a font. */
export const fontSheet = (font: DesignFont) => `/assets/fonts/${DESIGN_FONTS[font].package}.css`;

/** How wide the letters of a font are, next to the usual. Fonts for other scripts count as usual. */
const WIDTHS: Partial<Record<DesignFont, number>> = { script: 0.76, dancing: 0.8, slender: 0.8, handwritten: 0.8, tall: 0.78, elegant: 0.93, classic: 0.95, literary: 0.96, clean: 1.08 };
export const widthOf = (font: DesignFont) => WIDTHS[font] ?? 1;
