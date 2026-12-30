import { centered, dot, flower, heart, leaf, rays, shape, star } from "./art";
import type { Point } from "./geometry";
import { type DesignElement, newDraw, newId } from "./model";

/** What the samples of T-129 are drawn with, on a sheet of 1080 by 1920. */

const at = (from: Point, degrees: number, far: number): Point => ({ x: from.x + Math.cos((degrees * Math.PI) / 180) * far, y: from.y + Math.sin((degrees * Math.PI) / 180) * far });

/** Moves as one, in the editor and on a cover that is taller than the sheet. */
export function grouped(...elements: DesignElement[]): DesignElement[] {
  const group = newId();
  return elements.map((element) => ({ ...element, group }));
}

/** A line around a middle, from one angle to another; 0 degrees is to the right, 90 is down. */
export function arc(x: number, y: number, radius: number, from: number, to: number, line: number, color: string, extra: { delay?: number } = {}): DesignElement {
  const steps = 32;
  const points = Array.from({ length: steps + 1 }, (_, index) => at({ x: radius, y: radius }, from + ((to - from) * index) / steps, radius));
  return newDraw({ x: x - radius, y: y - radius, w: radius * 2, h: radius * 2, strokes: [points.flatMap((point) => [Math.max(0, Math.round(point.x * 8)), Math.max(0, Math.round(point.y * 8))])], vw: Math.round(radius * 16), vh: Math.round(radius * 16), line, color, enter: "fade", ...extra });
}

/** Rice in a woven pouch of palm leaf, hanging from the top edge. */
export function ketupat(x: number, drop: number, size: number, colors: { string: string; dark: string; light: string }, delay: number): DesignElement[] {
  const y = drop + size * 0.7;
  const cell = size / 3;
  const slant = cell / Math.SQRT2;
  return [
    shape("rect", x - 3, 0, 6, drop + 10, colors.string, { enter: "rise", delay }),
    leaf({ x: x - 4, y: y + size * 0.6 }, 104, size * 0.75, colors.dark, { enter: "rise", delay }),
    leaf({ x: x + 4, y: y + size * 0.6 }, 72, size * 0.62, colors.light, { enter: "rise", delay }),
    centered("rect", x, y, size, size, colors.dark, { rotate: 45, enter: "rise", delay }),
    // Every other square of three by three, as the strips go over and under.
    ...([[0, -2], [-2, 0], [0, 0], [2, 0], [0, 2]] as const).map(([dx, dy]) => centered("rect", x + dx * slant, y + dy * slant, cell * 0.9, cell * 0.9, colors.light, { rotate: 45, enter: "rise", delay })),
  ];
}

/** A lantern of pierced metal, hanging from the top edge. */
export const fanous = (x: number, drop: number, size: number, colors: { metal: string; glow: string; glass: string }, delay: number): DesignElement[] => [
  shape("rect", x - 2, 0, 4, drop + 6, colors.metal, { enter: "rise", delay }),
  dot(x, drop + size * 0.06, size * 0.16, colors.metal, { enter: "rise", delay }),
  shape("arch", x - size * 0.26, drop + size * 0.1, size * 0.52, size * 0.42, colors.metal, { enter: "rise", delay }),
  shape("rounded", x - size * 0.36, drop + size * 0.46, size * 0.72, size * 0.1, colors.metal, { enter: "rise", delay }),
  shape("rect", x - size * 0.3, drop + size * 0.54, size * 0.6, size * 0.72, colors.metal, { enter: "rise", delay }),
  ...[-0.19, 0, 0.19].map((aside) => shape("arch", x + size * aside - size * 0.075, drop + size * 0.6, size * 0.15, size * 0.6, aside === 0 ? colors.glow : colors.glass, { enter: "fade", delay: delay + 0.4, loop: aside === 0 ? "pulse" : "none" })),
  shape("rounded", x - size * 0.38, drop + size * 1.24, size * 0.76, size * 0.12, colors.metal, { enter: "rise", delay }),
];

/** A plum branch: a crooked line with twigs, blossoms and buds along it. */
export function plumBranch(points: readonly [Point, Point, ...Point[]], colors: { bark: string; petals: readonly [string, string]; heart: string }, blossoms: readonly (readonly [number, number, number])[]): DesignElement[] {
  return [
    ...points.slice(1).map((end, index) => {
      const from = points[index] ?? end;
      const length = Math.hypot(end.x - from.x, end.y - from.y);
      return centered("rounded", (from.x + end.x) / 2, (from.y + end.y) / 2, length + 16, Math.max(8, 26 - index * 5), colors.bark, { rotate: Math.round((Math.atan2(end.y - from.y, end.x - from.x) * 180) / Math.PI), enter: "fade", delay: index * 0.12 });
    }),
    ...blossoms.flatMap(([x, y, size], index) => (size < 50 ? [dot(x, y, size, colors.petals[1], { enter: "zoom", delay: 0.4 + index * 0.08 })] : flower(x, y, size, colors.petals[index % 2] ?? colors.petals[0], colors.heart, (index * 31) % 60, 0.4 + index * 0.08))),
  ];
}

/** An old coin with a square hole. */
export const coin = (x: number, y: number, size: number, gold: string, edge: string, hole: string, delay = 0): DesignElement[] => [
  dot(x, y, size, edge, { enter: "zoom", delay }),
  dot(x, y, size * 0.88, gold, { enter: "zoom", delay }),
  dot(x, y, size * 0.7, edge, { enter: "zoom", delay }),
  dot(x, y, size * 0.64, gold, { enter: "zoom", delay }),
  centered("rect", x, y, size * 0.24, size * 0.24, hole, { enter: "zoom", delay }),
];

/** A curled cloud, as on a red envelope. */
export const angpaoCloud = (x: number, y: number, w: number, color: string): DesignElement[] => [centered("rounded", x, y, w * 1.4, w * 0.12, color, { enter: "fade" }), arc(x - w * 0.3, y - w * 0.16, w * 0.17, 90, 380, w * 0.05, color), arc(x + w * 0.12, y - w * 0.24, w * 0.25, 90, 380, w * 0.05, color)];

/** Leaves and berries around the words, with a bow on top. */
export function wreath(x: number, y: number, radius: number, colors: { leaves: readonly string[]; berry: string; bow: string; knot: string }): DesignElement[] {
  const count = 26;
  return [
    ...Array.from({ length: count }, (_, index) => {
      const degrees = (360 / count) * index - 90;
      const aside = index % 2 ? 24 : -24;
      return leaf(at({ x, y }, degrees, radius + aside * 0.7), degrees + 90 + aside, 200, colors.leaves[index % colors.leaves.length] ?? "#2f6b4a", { enter: "fade", delay: (index % 15) * 0.04 });
    }),
    ...Array.from({ length: 9 }, (_, index) => at({ x, y }, 40 * index - 70, radius + (index % 2 ? 18 : -14))).map((point, index) => dot(point.x, point.y, index % 3 ? 34 : 44, colors.berry, { enter: "zoom", delay: 0.6 + index * 0.06 })),
    ...[-1, 1].flatMap((side) => [
      leaf({ x, y: y - radius }, 90 - side * 40, 170, colors.bow, { enter: "zoom", delay: 0.9 }),
      centered("heart", x + side * 78, y - radius - 12, 130, 120, colors.bow, { rotate: side * 82, enter: "zoom", delay: 0.9 }),
    ]),
    dot(x, y - radius, 62, colors.knot, { enter: "zoom", delay: 1 }),
  ];
}

/** A house with snow on its roof and a light on, standing on y. */
export const snowHouse = (x: number, y: number, w: number, h: number, colors: { wall: string; roof: string; snow: string; light: string }, delay: number): DesignElement[] => [
  shape("rect", x - w / 2, y - h, w, h, colors.wall, { enter: "rise", delay }),
  shape("triangle", x - w * 0.62, y - h - w * 0.5, w * 1.24, w * 0.54, colors.snow, { enter: "rise", delay }),
  shape("triangle", x - w * 0.44, y - h - w * 0.28, w * 0.88, w * 0.3, colors.roof, { enter: "rise", delay }),
  ...[-0.24, 0.24].map((aside) => shape("rounded", x + w * aside - w * 0.1, y - h * 0.76, w * 0.2, w * 0.24, colors.light, { enter: "fade", delay: delay + 0.6 })),
  shape("arch", x - w * 0.1, y - h * 0.4, w * 0.2, h * 0.4, colors.roof, { enter: "rise", delay }),
];

/** A star with four long points and light around it. */
export const guidingStar = (x: number, y: number, size: number, color: string, glow: string): DesignElement[] => [
  dot(x, y, size * 0.9, glow, { opacity: 0.18, loop: "pulse" }),
  dot(x, y, size * 0.5, glow, { opacity: 0.3, loop: "pulse" }),
  ...rays(x, y, 4, size * 0.3, 6, glow, { enter: "fade", delay: 0.3 }),
  ...([[-90, 0.8], [0, 0.55], [180, 0.55], [90, 1.35]] as const).map(([degrees, far]) => {
    const middle = at({ x, y }, degrees, (size * far) / 2);
    return centered("triangle", middle.x, middle.y, size * 0.17, size * far, color, { rotate: (degrees + 450) % 360, enter: "zoom", delay: 0.2 });
  }),
  dot(x, y, size * 0.17, color, { enter: "zoom", delay: 0.2 }),
];

/** A mortarboard in the air. */
export const cap = (x: number, y: number, size: number, rotate: number, colors: { board: string; under: string; tassel: string }, delay: number): DesignElement[] => {
  const place = (dx: number, dy: number) => {
    const [cos, sin] = [Math.cos((rotate * Math.PI) / 180), Math.sin((rotate * Math.PI) / 180)];
    return [x + (dx * cos - dy * sin) * size, y + (dx * sin + dy * cos) * size] as const;
  };
  const part = (kind: "rounded" | "triangle" | "rect" | "circle", dx: number, dy: number, w: number, h: number, color: string, turn = 0) => centered(kind, ...place(dx, dy), size * w, size * h, color, { rotate: rotate + turn, enter: "rise", delay });
  return [
    part("rounded", 0, 0.17, 0.5, 0.3, colors.under),
    part("triangle", 0, -0.12, 1, 0.25, colors.board),
    part("triangle", 0, 0.12, 1, 0.25, colors.board, 180),
    // Over the seam between the two halves.
    part("rect", 0, 0, 0.9, 0.02, colors.board),
    part("rect", 0.36, 0.2, 0.025, 0.36, colors.tassel),
    part("circle", 0, -0.01, 0.07, 0.07, colors.tassel),
    part("rounded", 0.36, 0.42, 0.075, 0.15, colors.tassel),
  ];
};

/** Two branches of laurel that meet below. */
export const laurel = (x: number, y: number, radius: number, color: string, light: string): DesignElement[] => [
  arc(x, y, radius, 100, 238, 8, color),
  arc(x, y, radius, 80, -58, 8, color),
  ...[-1, 1].flatMap((side) =>
    Array.from({ length: 7 }, (_, index) => index).flatMap((index) => {
      const degrees = 90 + side * (22 + index * 20);
      const from = at({ x, y }, degrees, radius);
      return [leaf(from, degrees + side * 52, radius * 0.42, color, { enter: "fade", delay: index * 0.07 }), leaf(from, degrees + side * 128, radius * 0.38, light, { enter: "fade", delay: index * 0.07 })];
    }),
  ),
];

/** A round cloud. */
export const cloud = (x: number, y: number, w: number, color: string, delay = 0): DesignElement[] => [
  centered("rounded", x, y, w, w * 0.3, color, { enter: "fade", delay }),
  dot(x - w * 0.2, y - w * 0.12, w * 0.36, color, { enter: "fade", delay }),
  dot(x + w * 0.1, y - w * 0.17, w * 0.46, color, { enter: "fade", delay }),
];

/** A sheep of wool and four short legs, standing on y. It looks to the right, or to the left with side -1. */
export const sheep = (x: number, y: number, size: number, side: 1 | -1, colors: { wool: string; skin: string; cheek: string }, delay: number): DesignElement[] => {
  const e = { enter: "rise", delay } as const;
  return [
    ...[-0.26, -0.12, 0.12, 0.26].map((aside) => shape("rounded", x + size * aside - size * 0.035, y - size * 0.26, size * 0.07, size * 0.26, colors.skin, e)),
    ...([[-0.3, 0.42, 0.34], [-0.14, 0.58, 0.38], [0.1, 0.6, 0.4], [0.3, 0.46, 0.34], [-0.12, 0.34, 0.38], [0.14, 0.34, 0.38]] as const).map(([dx, up, wide]) => dot(x + size * dx, y - size * up, size * wide, colors.wool, e)),
    leaf({ x: x + side * size * 0.32, y: y - size * 0.62 }, side > 0 ? 155 : 25, size * 0.2, colors.skin, e),
    centered("circle", x + side * size * 0.42, y - size * 0.56, size * 0.26, size * 0.32, colors.skin, e),
    dot(x + side * size * 0.36, y - size * 0.72, size * 0.19, colors.wool, e),
    dot(x + side * size * 0.46, y - size * 0.59, size * 0.035, colors.wool, e),
    dot(x + side * size * 0.43, y - size * 0.5, size * 0.05, colors.cheek, e),
  ];
};

export const balloon = (x: number, y: number, size: number, color: string, shine: string, line: string, tail: number, delay: number): DesignElement[] => [
  shape("rect", x - 2, y + size * 0.6, 4, tail, line, { enter: "rise", delay }),
  centered("triangle", x, y + size * 0.62, size * 0.16, size * 0.13, color, { enter: "rise", delay }),
  centered("circle", x, y, size, size * 1.2, color, { enter: "rise", delay }),
  centered("circle", x - size * 0.22, y - size * 0.3, size * 0.16, size * 0.3, shine, { rotate: 28, opacity: 0.65, enter: "rise", delay }),
];

export const gift = (x: number, y: number, w: number, h: number, box: string, ribbon: string, delay: number): DesignElement[] => [
  shape("rect", x - w * 0.46, y - h, w * 0.92, h, box, { enter: "rise", delay }),
  shape("rounded", x - w / 2, y - h - h * 0.14, w, h * 0.24, box, { enter: "rise", delay }),
  shape("rect", x - w * 0.07, y - h * 1.14, w * 0.14, h * 1.14, ribbon, { enter: "rise", delay }),
  shape("rect", x - w / 2, y - h * 0.9, w, 5, ribbon, { enter: "rise", delay }),
  ...[-1, 1].map((side) => leaf({ x, y: y - h * 1.1 }, side > 0 ? -28 : 208, w * 0.44, ribbon, { enter: "zoom", delay: delay + 0.3 })),
];

/** A flower on a stem with two leaves, standing on y. */
export const stalk = (x: number, y: number, h: number, size: number, petals: string, middle: string, green: string, delay: number): DesignElement[] => [
  shape("rect", x - 4, y - h, 8, h, green, { enter: "rise", delay }),
  leaf({ x, y: y - h * 0.3 }, -145, h * 0.32, green, { enter: "rise", delay }),
  leaf({ x, y: y - h * 0.45 }, -35, h * 0.3, green, { enter: "rise", delay }),
  ...flower(x, y - h, size, petals, middle, Math.round(x) % 50, delay + 0.3),
];

export const butterfly = (x: number, y: number, size: number, wing: string, body: string, rotate: number, delay: number): DesignElement[] => [
  heart(x - size * 0.24, y, size * 0.52, wing, { rotate: rotate + 70, enter: "zoom", delay, loop: "float" }),
  heart(x + size * 0.24, y, size * 0.52, wing, { rotate: rotate - 70, enter: "zoom", delay, loop: "float" }),
  centered("rounded", x, y, size * 0.08, size * 0.5, body, { rotate, enter: "zoom", delay, loop: "float" }),
];

/** Two rings that go through each other, one with a stone. */
export const rings = (x: number, y: number, radius: number, gold: string, pale: string, stone: string): DesignElement[] => [
  arc(x + radius * 0.62, y, radius, 0, 360, radius * 0.17, gold),
  arc(x - radius * 0.62, y, radius, 0, 360, radius * 0.17, pale),
  // The first comes out on top where they cross below.
  arc(x + radius * 0.62, y, radius, 105, 160, radius * 0.17, gold),
  centered("triangle", x - radius * 0.62, y - radius * 1.16, radius * 0.56, radius * 0.36, stone, { rotate: 180, enter: "zoom", delay: 0.5 }),
  centered("rounded", x - radius * 0.62, y - radius * 1.39, radius * 0.5, radius * 0.16, "#ffffff", { enter: "zoom", delay: 0.5 }),
  star(x - radius * 0.2, y - radius * 1.66, radius * 0.24, stone, { enter: "zoom", delay: 0.9, loop: "pulse" }),
  star(x - radius * 1.14, y - radius * 1.6, radius * 0.16, gold, { enter: "zoom", delay: 1.1, loop: "pulse" }),
];

export const dome = (x: number, y: number, w: number, h: number, color: string, metal: string): DesignElement[] => [
  shape("rect", x - w / 2, y - h * 0.5, w, h * 0.5, color, { enter: "rise" }),
  shape("arch", x - w * 0.42, y - h, w * 0.84, h * 0.7, color, { enter: "rise" }),
  shape("rect", x - 3, y - h - 54, 6, 60, metal, { enter: "rise" }),
  dot(x, y - h - 58, 22, metal, { enter: "rise" }),
  shape("arch", x - w * 0.1, y - h * 0.38, w * 0.2, h * 0.38, metal, { enter: "rise" }),
];
export const minaret = (x: number, y: number, h: number, color: string, metal: string): DesignElement[] => [
  shape("rect", x - 22, y - h, 44, h, color, { enter: "rise" }),
  shape("rect", x - 32, y - h * 0.86, 64, 14, metal, { enter: "rise" }),
  leaf({ x, y: y - h + 24 }, -90, 100, color, { enter: "rise" }),
  dot(x, y - h - 80, 16, metal, { enter: "rise" }),
];
