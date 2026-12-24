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
} as const;

export type PageTheme = keyof typeof PAGE_THEMES;
export const PAGE_THEME_NAMES = Object.keys(PAGE_THEMES) as [PageTheme, ...PageTheme[]];

export function isPageTheme(value: string): value is PageTheme {
  return Object.hasOwn(PAGE_THEMES, value);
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
