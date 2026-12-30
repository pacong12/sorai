import type { Point } from "./geometry";
import { newPhoto, newShape, type DesignElement, type Loop, type Shape, type ShapeElement } from "./model";

/** What the samples are drawn with: a few shapes each, so an owner can recolor or move every part. */
type Extra = Partial<Pick<ShapeElement, "rotate" | "opacity" | "enter" | "loop" | "delay" | "duration">>;

export const shape = (kind: Shape, x: number, y: number, w: number, h: number, color: string, extra: Extra = {}): DesignElement => newShape({ x, y, w, h, shape: kind, paint: { type: "solid", color }, enter: "none", ...extra });
/** Placed by its middle. */
export const centered = (kind: Shape, x: number, y: number, w: number, h: number, color: string, extra?: Extra) => shape(kind, x - w / 2, y - h / 2, w, h, color, extra);
export const dot = (x: number, y: number, size: number, color: string, extra?: Extra) => centered("circle", x, y, size, size, color, extra);
export const star = (x: number, y: number, size: number, color: string, extra?: Extra) => centered("star", x, y, size, size, color, extra);
export const heart = (x: number, y: number, size: number, color: string, extra?: Extra) => centered("heart", x, y, size, size * 0.92, color, extra);

const toward = (from: Point, degrees: number, far: number): Point => ({ x: from.x + Math.cos((degrees * Math.PI) / 180) * far, y: from.y + Math.sin((degrees * Math.PI) / 180) * far });

/** A leaf that grows from a point; 0 degrees is to the right, 90 is down. Its tips lie on the diagonal of its box. */
export function leaf(from: Point, degrees: number, length: number, color: string, extra?: Extra): DesignElement {
  const middle = toward(from, degrees, length / 2);
  return centered("leaf", middle.x, middle.y, length / Math.SQRT2, length / Math.SQRT2, color, { rotate: degrees - 45, ...extra });
}

/** A stem with leaves on both sides and one at the end. */
export function sprig(from: Point, degrees: number, length: number, pairs: number, color: string, extra: Extra = {}): DesignElement[] {
  const middle = toward(from, degrees, length / 2);
  const size = (length / pairs) * 0.95;
  return [
    centered("rect", middle.x, middle.y, length, 7, color, { rotate: degrees, ...extra }),
    ...Array.from({ length: pairs }, (_, index) => toward(from, degrees, (length * (index + 0.35)) / pairs)).flatMap((at) => [leaf(at, degrees - 48, size, color, extra), leaf(at, degrees + 48, size, color, extra)]),
    leaf(toward(from, degrees, length * 0.96), degrees, size, color, extra),
  ];
}

export const flower = (x: number, y: number, size: number, petals: string, heartColor: string, rotate = 0, delay = 0): DesignElement[] => [
  centered("flower", x, y, size, size, petals, { rotate, enter: "zoom", delay }),
  dot(x, y + size * 0.01, size * 0.26, heartColor, { enter: "zoom", delay: delay + 0.2 }),
];

/** A Christmas ball on its string, from the top edge. */
export const bauble = (x: number, drop: number, size: number, color: string, shine: string, metal: string, delay: number): DesignElement[] => [
  shape("rect", x - 2, 0, 4, drop, metal, { enter: "rise", delay }),
  shape("rounded", x - size * 0.12, drop - size * 0.06, size * 0.24, size * 0.16, metal, { enter: "zoom", delay }),
  dot(x, drop + size * 0.55, size, color, { enter: "zoom", delay }),
  centered("rect", x, drop + size * 0.55, size * 0.985, size * 0.13, metal, { enter: "zoom", delay }),
  centered("circle", x - size * 0.22, drop + size * 0.28, size * 0.2, size * 0.14, shine, { rotate: -35, opacity: 0.7, enter: "zoom", delay }),
];

export const lantern = (x: number, drop: number, size: number, color: string, rib: string, metal: string, delay: number): DesignElement[] => [
  shape("rect", x - 2, 0, 4, drop, metal, { enter: "none" }),
  shape("rounded", x - size * 0.2, drop - size * 0.06, size * 0.4, size * 0.16, metal, { enter: "zoom", delay }),
  centered("circle", x, drop + size * 0.45, size * 1.15, size * 0.86, color, { enter: "zoom", delay }),
  centered("circle", x, drop + size * 0.45, size * 0.72, size * 0.86, rib, { enter: "zoom", delay }),
  centered("circle", x, drop + size * 0.45, size * 0.32, size * 0.86, color, { enter: "zoom", delay }),
  shape("rounded", x - size * 0.2, drop + size * 0.8, size * 0.4, size * 0.14, metal, { enter: "zoom", delay }),
  ...[-0.09, 0, 0.09].map((aside) => shape("rect", x + size * aside - 3, drop + size * 0.94, 6, size * 0.42, metal, { enter: "zoom", delay })),
];

/** A cake of two layers with candles, standing on y. */
export function cake(x: number, y: number, colors: { sponge: string; icing: string; plate: string; candle: string; flame: string }): DesignElement[] {
  const tier = (w: number, h: number, bottom: number, delay: number): DesignElement[] => [
    shape("rounded", x - w / 2, bottom - h, w, h, colors.sponge, { enter: "rise", delay }),
    shape("rounded", x - w / 2, bottom - h, w, h * 0.42, colors.icing, { enter: "rise", delay }),
    ...Array.from({ length: Math.round(w / 100) }, (_, index, all = Math.round(w / 100)) => shape("rounded", x - w / 2 + (w / all) * index + 6, bottom - h + h * 0.2, w / all - 12, h * (index % 2 ? 0.4 : 0.55), colors.icing, { enter: "rise", delay })),
  ];
  return [
    centered("circle", x, y, 760, 70, colors.plate, { enter: "rise" }),
    ...tier(620, 220, y, 0.2),
    ...tier(400, 190, y - 215, 0.45),
    ...[-110, 0, 110].flatMap((aside, index) => [
      shape("rounded", x + aside - 11, y - 505, 22, 110, colors.candle, { enter: "zoom", delay: 0.8 + index * 0.1 }),
      leaf({ x: x + aside, y: y - 512 }, -90, 62, colors.flame, { enter: "zoom", delay: 1 + index * 0.1, loop: "pulse" }),
    ]),
  ];
}

/** Small pieces thrown over an area, the same every time. */
export function scatter(count: number, area: { x: number; y: number; w: number; h: number }, colors: readonly string[], kinds: readonly Shape[], sizes: readonly [number, number], loop: Loop = "none"): DesignElement[] {
  return Array.from({ length: count }, (_, index) => {
    // Steps of the golden ratio spread points without clumps.
    const x = area.x + ((index * 0.618034 + 0.17) % 1) * area.w;
    const y = area.y + ((index + 0.5) / count) * area.h;
    const size = sizes[0] + (((index * 7) % 5) / 4) * (sizes[1] - sizes[0]);
    const kind = kinds[index % kinds.length] ?? "circle";
    return centered(kind, x, y, size, kind === "rect" ? size * 0.45 : size, colors[index % colors.length] ?? "#ffffff", { rotate: (index * 47) % 180, enter: "zoom", delay: (index % 6) * 0.12, loop });
  });
}

/** Rays from one point, thin at both ends. */
export const rays = (x: number, y: number, count: number, length: number, thick: number, color: string, extra?: Extra): DesignElement[] => Array.from({ length: count }, (_, index) => centered("rect", x, y, length * 2, thick, color, { rotate: (180 / count) * index, ...extra }));

/** A print with a white edge that waits for its photo. */
export function polaroid(x: number, y: number, size: number, rotate: number, paper: string, tape: string, delay: number): DesignElement[] {
  const up = toward({ x, y }, rotate - 90, size * 0.09);
  const top = toward({ x, y }, rotate - 90, size * 0.6);
  return [
    centered("rect", x, y, size, size * 1.2, paper, { rotate, enter: "zoom", delay }),
    { ...newPhoto({ x: up.x - size * 0.43, y: up.y - size * 0.43, w: size * 0.86, h: size * 0.86, asset: null, shape: "rect" }), rotate, enter: "zoom", delay },
    centered("rect", top.x, top.y, size * 0.32, size * 0.09, tape, { rotate: rotate - 4, opacity: 0.8, enter: "fade", delay: delay + 0.3 }),
  ];
}
