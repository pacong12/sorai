/** Public page themes; each name matches a daisyUI theme in src/themes.css. */
export const PAGE_THEMES = {
  brand: "Sorai",
  wedding: "Zaitun",
  birthday: "Ceria",
  eid: "Hijau emas",
  warm: "Hangat",
  festive: "Meriah",
  garden: "Taman",
  midnight: "Malam",
  blush: "Pastel",
  sogan: "Sogan",
  jawa: "Wayang Jawa",
  bali: "Gapura Bali",
  melayu: "Wau Melayu",
  japan: "Jepang",
  china: "Tiongkok",
  korea: "Korea",
  india: "India",
  arab: "Arab",
  portugal: "Portugal",
  mexico: "Meksiko",
  france: "Prancis",
  alpine: "Desa Salju",
} as const;

export type PageTheme = keyof typeof PAGE_THEMES;
export const PAGE_THEME_NAMES = Object.keys(PAGE_THEMES) as [PageTheme, ...PageTheme[]];

export function isPageTheme(value: string): value is PageTheme {
  return Object.hasOwn(PAGE_THEMES, value);
}

/** Themes that also draw a scene on the cover: the country it shows, and whether it is flat or a pop-up with depth. */
export const SCENES = {
  jawa: { country: "ID", depth: "2d" },
  bali: { country: "ID", depth: "3d" },
  melayu: { country: "MY", depth: "2d" },
  japan: { country: "JP", depth: "3d" },
  china: { country: "CN", depth: "3d" },
  korea: { country: "KR", depth: "2d" },
  india: { country: "IN", depth: "3d" },
  arab: { country: "SA", depth: "3d" },
  portugal: { country: "PT", depth: "2d" },
  mexico: { country: "MX", depth: "2d" },
  france: { country: "FR", depth: "2d" },
  alpine: { country: "DE", depth: "3d" },
} as const satisfies Partial<Record<PageTheme, { country: string; depth: "2d" | "3d" }>>;

export type SceneTheme = keyof typeof SCENES;
export const SCENE_THEMES = Object.keys(SCENES) as SceneTheme[];

export function isSceneTheme(theme: string): theme is SceneTheme {
  return Object.hasOwn(SCENES, theme);
}

export const TEMPLATE_TIERS = ["free", "basic", "premium"] as const;
export type TemplateTier = (typeof TEMPLATE_TIERS)[number];

const TIER_RANK: Record<TemplateTier, number> = { free: 0, basic: 1, premium: 2 };

/** Plan codes are fixed in migrations; paid plans unlock basic templates, the premium plan unlocks all. */
function planRank(planCode: string): number {
  if (planCode === "free") return 0;
  return planCode === "invitation_premium" ? 2 : 1;
}

export function templateAllowed(tier: TemplateTier, planCode: string): boolean {
  return planRank(planCode) >= TIER_RANK[tier];
}
