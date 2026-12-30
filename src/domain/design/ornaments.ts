import type { Shape } from "./model";

/**
 * T-128: finer drawings than the shapes a sample is made of, taken from the templates that a page can have
 * (src/views/scenes) by scripts/build-design.ts. One of them is one element, however much there is on it.
 */
type Window = { /** Where the photo shows, in percent of the frame. */ x: number; y: number; w: number; h: number; shape: Extract<Shape, "rect" | "circle" | "arch"> };
type Kit = { theme: string; /** One of the colors the theme comes in (src/domain/theme-tints.ts); undefined = its own. */ tint?: string; /** Which frame of the theme, how tall it is for a width of 300, and its opening. */ frame: { of: "arch" | "circle" | "portrait"; h: number; window: Window } };

const round = (edge: number): Window => ({ x: edge, y: edge, w: 100 - 2 * edge, h: 100 - 2 * edge, shape: "circle" });
const flowers = { of: "arch", h: 400, window: { x: 12, y: 9, w: 76, h: 86, shape: "arch" } } as const;
const gilded = { of: "portrait", h: 380, window: { x: 9, y: 8, w: 82, h: 84, shape: "rect" } } as const;
export const KITS = {
  jawa: { theme: "jawa", frame: { of: "circle", h: 300, window: round(15) } },
  minang: { theme: "minang", frame: { of: "arch", h: 400, window: { x: 15.5, y: 32, w: 69, h: 61, shape: "rect" } } },
  bali: { theme: "bali", frame: { of: "arch", h: 400, window: { x: 18, y: 25, w: 64, h: 70, shape: "rect" } } },
  mihrab: { theme: "mihrab", tint: "emerald", frame: { of: "arch", h: 400, window: { x: 15, y: 10, w: 70, h: 89, shape: "rect" } } },
  rose: { theme: "roses", frame: { of: "arch", h: 400, window: { x: 4, y: 3, w: 92, h: 96, shape: "arch" } } },
  lily: { theme: "bouquet", tint: "lily", frame: flowers },
  peach: { theme: "bouquet", tint: "peach", frame: flowers },
  hydrangea: { theme: "bouquet", tint: "hydrangea", frame: flowers },
  emerald: { theme: "velvet", tint: "emerald", frame: gilded },
  navy: { theme: "velvet", tint: "navy", frame: gilded },
  party: { theme: "party", frame: { of: "circle", h: 300, window: round(11) } },
} as const satisfies Record<string, Kit>;
export type KitName = keyof typeof KITS;
export const KIT_NAMES = Object.keys(KITS) as KitName[];

/** What each kit has, and how much of the drawing its picture shows. Flowers grow out of a frame, so there is room around it. */
export const FRAME_EDGE = 30;
export const ORNAMENT_PARTS = ["divider", "band", "scene", "frame"] as const;
export type OrnamentPart = (typeof ORNAMENT_PARTS)[number];
export type OrnamentName = `${KitName}-${OrnamentPart}`;
export const ORNAMENTS = KIT_NAMES.flatMap((kit) => ORNAMENT_PARTS.map((part): OrnamentName => `${kit}-${part}`));

const readName = (name: string): readonly [KitName, OrnamentPart] | null => {
  const [kit, part] = name.split("-");
  return KIT_NAMES.includes(kit as KitName) && ORNAMENT_PARTS.includes(part as OrnamentPart) ? [kit as KitName, part as OrnamentPart] : null;
};
export const isFrame = (name: string): boolean => readName(name)?.[1] === "frame";
/** Height for a width of 1. The other pictures are square. */
export function ratioOf(name: string): number {
  const [kit, part] = readName(name) ?? [];
  if (!kit || !part) return 1;
  return { divider: 0.24, band: 0.07, scene: 190 / 900, frame: (KITS[kit].frame.h + 2 * FRAME_EDGE) / (300 + 2 * FRAME_EDGE) }[part];
}

/** Where a frame and the photo in it go, when the opening is this wide and starts here. */
export function framed(kit: KitName, x: number, y: number, w: number) {
  const { h: tall, window } = KITS[kit].frame;
  const point = w / (300 * (window.w / 100));
  const photo = { x, y, w, h: ((tall * window.h) / 100) * point };
  return {
    photo: { ...photo, shape: window.shape },
    frame: { x: x - (300 * (window.x / 100) + FRAME_EDGE) * point, y: y - (tall * (window.y / 100) + FRAME_EDGE) * point, w: (300 + 2 * FRAME_EDGE) * point, h: (tall + 2 * FRAME_EDGE) * point },
  };
}
