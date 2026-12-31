import type { PageTheme } from "./themes";

/** T-121: one theme in several colors. The drawing asks for its colors by name (`tone()` in src/views/scenes/kit.tsx), and scripts/render-tints.ts turns this list into src/theme-tints.css. */
type Palette = {
  /** Lettering, buttons and the ground of a dark cover. */
  main: string;
  /** Metal, ribbons and the lettering on a dark cover. */
  second: string;
  accent: string;
  paper: string;
  sky: string;
  edge: string;
  ink: string;
  deep: string;
};
type Tint = Palette & { /** What the owner sees in the list of colors. */ dot: string; draw: Readonly<Record<string, string>> };

const tint = (dot: string, [main, second, accent, paper, sky, edge, ink, deep]: readonly [string, string, string, string, string, string, string, string], draw: Record<string, string>): Tint => ({ dot, main, second, accent, paper, sky, edge, ink, deep, draw });

/** A curtain needs its folds in light and shade; the rest follows. */
const velvet = (cloth: string, dark: string, light: string, gold: string, flower: string, paper: string): Tint =>
  tint(cloth, [cloth, gold, flower, paper, "#f4e8d8", "#e3d0b8", "#2c1a1c", dark], { cloth, dark, light, gold, shine: "#fff0c2", flower, paper });

/** Teak and gold stay what they are; the batik changes its color. */
const gebyok = (cloth: string, fold: string, red: string, sky = "#f4e8d3"): Tint =>
  tint(cloth, [cloth, "#f0c674", red, "#fffaf0", sky, "#dfcba8", "#2a1710", "#2a1408"], { cloth, fold, red, teak: "#5a2d17", dark: "#1f0e07", gold: "#d9a03f", shine: "#ffe2a0", glow: "#f0a44c" });

const letter = (main: string, envelope: string, flap: string, shade: string, wax: string, sky: string, bloom: string): Tint =>
  tint(envelope, [main, wax, bloom, "#fffdf8", sky, "#ddd2c0", "#2d2a26", shade], { envelope, flap, shade, wax, bloom, sky, leaf: "#7f8f68", lace: "#fffdf8" });

const mihrab = (night: string, dusk: string, tile: string, gold: string, glow: string): Tint =>
  tint(night, [night, gold, tile, "#fdf9ef", "#f1e8d5", "#ddceb0", "#1d2230", night], { night, dusk, tile, gold, glow, stone: "#fbf1dc", shade: "#e2cfa8" });

const bouquet = (main: string, petal: string, wash: string, heart: string, second: string, secondWash: string, sky: string): Tint =>
  tint(petal, [main, secondWash, heart, "#fffefc", sky, "#e4dcd6", "#33302f", main], { petal, wash, heart, second, secondwash: secondWash, line: main, leaf: "#8fa887", dew: "#c3d2b8" });

const pixel = (dot: string, main: string, second: string, sky: string, far: string, near: string, grass: string, tree: string, roof: string, sun: string, ink: string): Tint =>
  tint(dot, [main, second, roof, "#fffdf2", sky, "#cbd3bf", ink, main], { sky, far, near, grass, tree, roof, sun, ink });

const vinyl = (main: string, one: string, two: string, three: string, ground: string, dark: string): Tint =>
  tint(one, [main, two, three, "#fff9ec", ground, "#e2cfae", "#2c1d16", dark], { one, two, three, ground, dark, main });

const minang = (cloth: string, dark: string, second: string, gold: string, sky: string, hill: string): Tint =>
  tint(cloth, [cloth, gold, second, "#fffaf0", sky, "#e6d3ae", "#2b1a16", dark], { cloth, dark, second, gold, hill, sky, shine: "#fff1c4" });

const batak = (cloth: string, dark: string, white: string, sky: string, hill: string, lake: string, gold: string): Tint =>
  tint(cloth, [cloth, gold, hill, "#fdf9f0", sky, "#dccfb8", "#231c1a", dark], { cloth, dark, white, sky, hill, lake, gold });

const TINTS = {
  velvet: {
    burgundy: velvet("#6d1024", "#3d0512", "#972a42", "#e3b95b", "#f3e3d3", "#fbf3e8"),
    emerald: velvet("#0f4a3a", "#052a20", "#23705a", "#e6c069", "#f5ead0", "#f8f6ea"),
    navy: velvet("#1a2c60", "#0a1433", "#34508f", "#e2c27a", "#dfe7f7", "#f6f6fb"),
    plum: velvet("#4b1d56", "#280b31", "#73407f", "#e7bf74", "#f0d9ef", "#faf4fa"),
    rose: velvet("#8f3f50", "#5e2130", "#bb6c7b", "#f1cf8b", "#ffe6e3", "#fff6f3"),
    black: velvet("#2a262e", "#111014", "#4b4551", "#dcb765", "#efe7da", "#f8f5ef"),
  },
  gebyok: {
    emerald: gebyok("#0b3a2e", "#0f4a3b", "#9b2a2c"),
    navy: gebyok("#10295c", "#183571", "#9b2a2c"),
    maroon: gebyok("#54101c", "#6a1726", "#b5651d"),
  },
  letter: {
    olive: letter("#4d5a2f", "#7b8755", "#8f9b68", "#5d6840", "#d9b45f", "#f1ede0", "#d98b86"),
    burgundy: letter("#6f1a2c", "#8a2a3e", "#a03e52", "#651a2b", "#dcb35c", "#f6eae6", "#c8566a"),
    blue: letter("#2f4c6b", "#8ea9c4", "#a8bfd5", "#6b88a5", "#e2c07a", "#eaf0f5", "#7e9ecb"),
    blush: letter("#8a4150", "#e4aeb0", "#efc4c4", "#c98a8f", "#d8a657", "#fbf0ee", "#d5687c"),
    ivory: letter("#5b4632", "#e6d8bd", "#f1e7d2", "#c7b28d", "#c79a4b", "#f4eee3", "#c98f6b"),
    black: letter("#26242a", "#37343c", "#4a4650", "#1f1d23", "#d9b769", "#efece6", "#b59a7a"),
  },
  mihrab: {
    navy: mihrab("#12234a", "#2b4880", "#2f7f92", "#e8c77a", "#ffe7a8"),
    emerald: mihrab("#0c4037", "#1f6b5b", "#c08a3e", "#ebcb80", "#ffeab0"),
    maroon: mihrab("#561326", "#84304a", "#2f7a74", "#ecc77d", "#ffe3a6"),
    violet: mihrab("#33204f", "#5b3f85", "#c0708f", "#e9c983", "#ffe9b8"),
    clay: mihrab("#6b3420", "#9a5b3c", "#2b7f82", "#f0cd86", "#ffe8b4"),
  },
  bouquet: {
    blush: bouquet("#9c3d55", "#f0b3bf", "#f9d9de", "#cf6b83", "#fbe2cf", "#f3c3a0", "#fdf3f3"),
    hydrangea: bouquet("#35558c", "#a9c1ea", "#d5e1f6", "#6d8ecb", "#d3c4ee", "#b9a2de", "#f1f5fc"),
    peach: bouquet("#a14a22", "#f9bd94", "#fde0cb", "#e58a55", "#fbe6b4", "#efcb6c", "#fef5ec"),
    lily: bouquet("#3f5a45", "#f3f1e4", "#ffffff", "#d8c26a", "#dfe8d2", "#b9cc9f", "#f0f4ec"),
    wine: bouquet("#6e1930", "#b64a63", "#dc93a3", "#7e1f38", "#f0c9c4", "#dba79f", "#f9eeee"),
  },
  pixel: {
    noon: pixel("#5fb7e8", "#1f5c94", "#ffcf4a", "#bfe6fb", "#9ccf9a", "#74b86a", "#5aa552", "#2f7d46", "#d9533f", "#ffe27a", "#20303f"),
    sunset: pixel("#f59a6b", "#8a2f55", "#ffc65c", "#fbc9a4", "#d98a8a", "#a8657f", "#7f8f56", "#4d6640", "#b03a4e", "#ffdf8a", "#3a2238"),
    blossom: pixel("#f4a3c0", "#9a2f63", "#ffd166", "#fde3ec", "#b7d3c0", "#93c0a0", "#7eb585", "#ea8fb0", "#7c5aa6", "#fff0b3", "#3b2438"),
    dusk: pixel("#6d6fc0", "#3b3685", "#ffd56b", "#c6c4ee", "#8f8fcf", "#6a6cb0", "#4f8074", "#2f5c5a", "#8a3f7a", "#fff2c2", "#241f45"),
  },
  vinyl: {
    amber: vinyl("#7a3412", "#d9702b", "#efb23e", "#8c3a1c", "#f8ebcf", "#3a2016"),
    teal: vinyl("#155358", "#2b8c8c", "#f0a53c", "#d9563a", "#e8f0e2", "#12343a"),
    cherry: vinyl("#8f1f3a", "#d8455f", "#f6b64a", "#6b8f71", "#fcebdd", "#40141f"),
    grape: vinyl("#4f2f7a", "#8a62c0", "#f3b24f", "#d9627e", "#f0e8f6", "#2a1a42"),
    olive: vinyl("#4b5320", "#8a9440", "#e6a93a", "#b5522b", "#f3efd6", "#2b2f16"),
  },
  minang: {
    red: minang("#9c1c26", "#5e0d15", "#2a2326", "#f0c14f", "#fbe6cb", "#7fa07a"),
    maroon: minang("#6b1a34", "#3f0b1c", "#c9793a", "#ecc36a", "#f7e3e0", "#8fa38c"),
    gold: minang("#7a4a10", "#4d2c06", "#a32a2c", "#f2c44e", "#fdf0d0", "#93a870"),
    teal: minang("#125a5c", "#083638", "#b3283a", "#efc768", "#dff0ec", "#6fa08d"),
  },
  batak: {
    red: batak("#9a1b1f", "#1e1a1b", "#fbf5e8", "#f3e4d6", "#6f8f78", "#8fb8c6", "#dda94a"),
    wine: batak("#5f1730", "#24121a", "#fbf0ea", "#f4e2e0", "#7d8f80", "#9fb7c4", "#deb066"),
    indigo: batak("#243a72", "#141a30", "#f7f4ea", "#e2e9f4", "#6a8a90", "#7fa8cc", "#e0b155"),
    earth: batak("#7a4321", "#2c1c14", "#fbf3e2", "#f7e8cf", "#8b9a63", "#97b9b2", "#e0aa45"),
  },
} as const satisfies Partial<Record<PageTheme, Readonly<Record<string, Tint>>>>;

const ALL: Partial<Record<PageTheme, Readonly<Record<string, Tint>>>> = TINTS;

/** The names of a theme's colors, its own first; none for a theme that comes in one color. */
export const tintsOf = (theme: PageTheme): readonly string[] => Object.keys(ALL[theme] ?? {});

/** The color to draw in: the owner's, or the theme's own when it has no such color. Undefined for a theme that comes in one. */
export function tintOf(theme: PageTheme, chosen: string | null | undefined): string | undefined {
  const names = tintsOf(theme);
  return names.find((name) => name === chosen) ?? names[0];
}

export const tintSpec = (theme: PageTheme, name: string | undefined): Tint | undefined => (name === undefined ? undefined : ALL[theme]?.[name]);

/** Every name in use, for the texts of the dashboard. */
export type TintName = { [T in keyof typeof TINTS]: keyof (typeof TINTS)[T] }[keyof typeof TINTS];
export const TINT_NAMES = [...new Set(Object.values(ALL).flatMap((tints) => Object.keys(tints ?? {})))] as TintName[];

/** For pictures outside the page, which know no CSS variables. */
export const inTint = (svg: string, theme: PageTheme, name: string | undefined): string => {
  const draw = tintSpec(theme, name)?.draw;
  return draw ? svg.replace(/var\(--d-([a-z]+)\)/gi, (whole, tone: string) => draw[tone] ?? whole) : svg;
};
