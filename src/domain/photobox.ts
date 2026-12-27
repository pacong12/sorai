/** T-117: what a guest can choose in the photobox. The browser draws the print (src/client/photobox.ts). */
export type BoxLayout = { shots: number; columns: number; /** Width over height of one shot. */ ratio: number; width: number };
export const BOX_LAYOUTS = {
  strip: { shots: 3, columns: 1, ratio: 4 / 3, width: 900 },
  grid: { shots: 4, columns: 2, ratio: 1, width: 1500 },
  single: { shots: 1, columns: 1, ratio: 4 / 5, width: 1200 },
} as const satisfies Record<string, BoxLayout>;
export type BoxLayoutName = keyof typeof BOX_LAYOUTS;
export const BOX_LAYOUT_NAMES = Object.keys(BOX_LAYOUTS) as BoxLayoutName[];
export const isBoxLayout = (value: string): value is BoxLayoutName => Object.hasOwn(BOX_LAYOUTS, value);

/** The print in the colors of the page. */
export const BOX_PAPERS = ["light", "color", "dark"] as const;
export type BoxPaper = (typeof BOX_PAPERS)[number];
export const BOX_LOOKS = ["natural", "warm", "mono"] as const;
export type BoxLook = (typeof BOX_LOOKS)[number];

export type Box = { x: number; y: number; width: number; height: number };
const MARGIN = 0.065;
const GAP = 0.03;
const FOOTER = 0.3;

/** Where every shot goes on the print, and how tall the print is. The words stand below the shots. */
export function boxPlan({ shots, columns, ratio, width }: BoxLayout): { height: number; footer: Box; places: Box[] } {
  const [margin, gap] = [width * MARGIN, width * GAP];
  const shotWidth = (width - margin * 2 - gap * (columns - 1)) / columns;
  const shotHeight = shotWidth / ratio;
  const places = Array.from({ length: shots }, (_, index): Box => ({ x: margin + (index % columns) * (shotWidth + gap), y: margin + Math.floor(index / columns) * (shotHeight + gap), width: shotWidth, height: shotHeight }));
  const bottom = Math.max(...places.map(({ y, height }) => y + height));
  const footer = { x: margin, y: bottom, width: width - margin * 2, height: width * FOOTER };
  return { height: Math.round(bottom + footer.height), footer, places };
}
