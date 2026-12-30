import { centered, dot, flower, leaf, shape, sprig } from "./art";
import type { DesignElement } from "./model";

/** What the wedding samples are drawn with, on a sheet of 1080 by 1920. */

const both = (left: (mirror: (x: number, w?: number) => number) => DesignElement[]): DesignElement[] => [...left((x) => x), ...left((x, w = 0) => 1080 - x - w)];

/** A row of batik kawung: four seeds around a point, across the whole sheet. */
export const kawung = (y: number, seed: string): DesignElement[] =>
  [108, 324, 540, 756, 972].flatMap((x) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([dx, dy]) => centered("circle", x + dx * 53, y + dy * 53, 138, 76, seed, { rotate: dx * dy * 45, enter: "fade" })));

/** The mountain that opens a shadow play, with the tree of life in it, standing on y. */
export const gunungan = (x: number, y: number, h: number, colors: { edge: string; fill: string; tree: string }): DesignElement[] => [
  // A heart on its head has the shape: wide at the foot, a point at the top.
  shape("heart", x - h * 0.36, y - h, h * 0.72, h * 0.94, colors.edge, { rotate: 180, enter: "rise" }),
  shape("heart", x - h * 0.325, y - h * 0.95, h * 0.65, h * 0.86, colors.fill, { rotate: 180, enter: "rise" }),
  shape("rounded", x - h * 0.2, y - h * 0.18, h * 0.4, h * 0.13, colors.edge, { enter: "rise" }),
  shape("rect", x - 3, y - h * 0.06, 6, h * 0.12, colors.edge, { enter: "rise" }),
  ...sprig({ x, y: y - h * 0.16 }, -90, h * 0.55, 3, colors.tree, { enter: "fade", delay: 0.4 }),
];

/** A roof that ends in two horns: what is left of an oval under another in the color of the sky. */
const horns = (x: number, y: number, w: number, h: number, colors: { roof: string; edge: string; sky: string }): DesignElement[] => [
  centered("circle", x, y, w, h, colors.edge, { enter: "rise" }),
  centered("circle", x, y + 14, w - 10, h, colors.roof, { enter: "rise" }),
  centered("circle", x, y - h * 0.3, w * 1.02, h, colors.sky, { enter: "rise" }),
  ...[-1, 1].flatMap((side) => [
    centered("triangle", x + side * w * 0.468, y - h * 0.22, h * 0.15, h * 0.54, colors.roof, { rotate: side * 6, enter: "rise" }),
    centered("triangle", x + side * (w * 0.468 + h * 0.018), y - h * 0.395, h * 0.054, h * 0.19, colors.edge, { rotate: side * 6, enter: "rise" }),
  ]),
];

/** A rumah gadang on its posts, as wide as the sheet. */
export const rumahGadang = (colors: { roof: string; edge: string; sky: string; wall: string; carving: string; ground: string }): DesignElement[] => [
  ...horns(540, 1530, 980, 420, colors),
  ...horns(540, 1465, 700, 340, colors),
  ...horns(540, 1410, 400, 260, colors),
  ...[150, 345, 540, 735, 930].map((x) => shape("rect", x - 9, 1840, 18, 60, colors.roof, { enter: "rise" })),
  shape("rect", 110, 1690, 860, 160, colors.wall, { enter: "rise" }),
  shape("rect", 110, 1690, 860, 14, colors.edge, { enter: "rise" }),
  shape("rect", 110, 1836, 860, 14, colors.edge, { enter: "rise" }),
  ...[195, 333, 747, 885].flatMap((x) => [shape("rect", x - 34, 1726, 68, 88, colors.edge, { enter: "fade", delay: 0.3 }), shape("rect", x - 24, 1736, 48, 78, colors.carving, { enter: "fade", delay: 0.3 })]),
  shape("rect", 490, 1716, 100, 134, colors.edge, { enter: "fade", delay: 0.3 }),
  shape("rect", 502, 1730, 76, 120, colors.roof, { enter: "fade", delay: 0.3 }),
  shape("rect", -20, 1884, 1120, 60, colors.ground),
];

/** The edge of a songket cloth: bamboo shoots hanging from the top, a diamond between each two. */
export const songket = (colors: { shoot: string; diamond: string; line: string }): DesignElement[] => [
  shape("rect", -10, 0, 1100, 26, colors.shoot),
  shape("rect", -10, 38, 1100, 6, colors.line),
  ...Array.from({ length: 9 }, (_, index) => centered("triangle", 60 + index * 120, 122, 104, 144, colors.shoot, { rotate: 180, enter: "fade", delay: index * 0.05 })),
  ...Array.from({ length: 8 }, (_, index) => centered("rect", 120 + index * 120, 176, 34, 34, colors.diamond, { rotate: 45, enter: "zoom", delay: 0.3 + index * 0.05 })),
];

/** From the top step down: how far each one reaches from the opening, and where it starts. */
const STEPS = [[70, 1190], [120, 1270], [175, 1360], [235, 1460], [300, 1570], [370, 1690]] as const;
/** A candi bentar: one gate split down the middle, plain where the halves face each other. */
export const splitGate = (colors: { brick: string; stone: string; dark: string }): DesignElement[] =>
  both((at) => [
    ...STEPS.flatMap(([w, y], index) => {
      const bottom = STEPS[index + 1]?.[1] ?? 1920;
      return [
        shape("rect", at(420 - w, w), y, w, bottom - y + 2, colors.brick, { enter: "rise", delay: 0.1 }),
        shape("rect", at(420 - w - 16, w + 16), y, w + 16, 20, colors.stone, { enter: "rise", delay: 0.1 }),
        // The ear on the corner of each step.
        shape("triangle", at(420 - w - 16, 34), y - 38, 34, 40, colors.stone, { enter: "rise", delay: 0.1 }),
      ];
    }),
    shape("triangle", at(364, 56), 1110, 56, 84, colors.brick, { enter: "rise", delay: 0.1 }),
    shape("rect", at(230, 110), 1750, 110, 170, colors.dark, { enter: "rise", delay: 0.1 }),
  ]);

/** Eight points: two squares, one turned, with a smaller one inside. */
export const eightPoint = (x: number, y: number, size: number, color: string, inside: string): DesignElement[] => [
  centered("rect", x, y, size, size, color, { enter: "fade" }),
  centered("rect", x, y, size, size, color, { rotate: 45, enter: "fade" }),
  dot(x, y, size * 0.6, inside, { enter: "fade" }),
];

/** A stem of eucalyptus: round leaves in pairs, smaller toward the tip. */
export function eucalyptus(from: { x: number; y: number }, degrees: number, length: number, pairs: number, colors: readonly [string, string], stem: string, delay = 0): DesignElement[] {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const along = (far: number, aside = 0) => ({ x: from.x + cos * far - sin * aside, y: from.y + sin * far + cos * aside });
  const middle = along(length / 2);
  const tip = along(length);
  return [
    centered("rect", middle.x, middle.y, length, 6, stem, { rotate: degrees, enter: "fade", delay }),
    ...Array.from({ length: pairs }, (_, index) => index).flatMap((index) => {
      const size = (length / pairs) * (1.02 - (index / pairs) * 0.45);
      return [-1, 1].map((side) => {
        const at = along((length * (index + 0.45)) / pairs, side * size * 0.48);
        return centered("circle", at.x, at.y, size, size * 0.74, colors[(index + (side > 0 ? 1 : 0)) % 2] ?? stem, { rotate: degrees + side * 52, enter: "fade", delay: delay + index * 0.08 });
      });
    }),
    centered("circle", tip.x, tip.y, (length / pairs) * 0.55, (length / pairs) * 0.36, colors[0], { rotate: degrees, enter: "fade", delay: delay + 0.4 }),
  ];
}

/** A frangipani: white petals that turn yellow toward the heart. */
export const frangipani = (x: number, y: number, size: number, rotate: number, delay: number, colors: { petal: string; glow: string; heart: string }): DesignElement[] => [
  ...flower(x, y, size, colors.petal, colors.glow, rotate, delay),
  dot(x, y, size * 0.12, colors.heart, { enter: "zoom", delay: delay + 0.3 }),
];
