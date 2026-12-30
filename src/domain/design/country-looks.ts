import { centered, dot, flower, heart, lantern, leaf, rays, scatter, shape, sprig, star } from "./art";
import type { Point } from "./geometry";
import { type DesignElement, newDraw } from "./model";
import { arc, cap, grouped, plumBranch } from "./moment-art";
import type { Sample } from "./sample-names";
import type { Look } from "./samples";

const solid = (color: string) => ({ type: "solid" as const, color });
const at = (x: number, y: number, degrees: number, far: number): Point => ({ x: x + Math.cos((degrees * Math.PI) / 180) * far, y: y + Math.sin((degrees * Math.PI) / 180) * far });

/** Many thin lines as one element, on the places of the sheet. */
function pen(paths: readonly (readonly Point[])[], line: number, color: string, extra: { delay?: number; opacity?: number } = {}): DesignElement {
  const all = paths.flat();
  const [left, top] = [Math.min(...all.map(({ x }) => x)), Math.min(...all.map(({ y }) => y))];
  const [w, h] = [Math.max(...all.map(({ x }) => x)) - left, Math.max(...all.map(({ y }) => y)) - top];
  const scale = Math.min(1, 3900 / Math.max(w, h));
  return newDraw({ x: left, y: top, w, h, vw: Math.round(w * scale), vh: Math.round(h * scale), strokes: paths.map((path) => path.flatMap(({ x, y }) => [Math.max(0, Math.round((x - left) * scale)), Math.max(0, Math.round((y - top) * scale))])), line, color, enter: "fade", ...extra });
}
/** Lines are drawn round, except where a point comes twice. */
const sharp = (path: readonly Point[]): Point[] => path.flatMap((point) => [point, point]);
/** Pointed petals around a middle, as they are drawn with henna. */
const petals = (x: number, y: number, count: number, from: number, to: number, wide: number, turn = 0): Point[][] =>
  Array.from({ length: count }, (_, index) => {
    const degrees = (360 / count) * index + turn;
    const side = (sign: number) => [0, 0.25, 0.5, 0.75, 1].map((part) => at(x, y, degrees + sign * wide * Math.sin(Math.PI * part ** 0.8), from + (to - from) * part));
    return [...side(1), ...side(-1).toReversed()];
  });
const ring = (x: number, y: number, radius: number): Point[] => Array.from({ length: 73 }, (_, index) => at(x, y, index * 5, radius));
const mandala = (x: number, y: number, size: number, gold: string, pale: string, delay: number): DesignElement[] => [
  pen([ring(x, y, size * 0.2), ring(x, y, size * 0.23), ...petals(x, y, 12, size * 0.04, size * 0.19, 9)], 5, gold, { delay }),
  pen([...petals(x, y, 16, size * 0.24, size * 0.5, 9), ...petals(x, y, 16, size * 0.28, size * 0.42, 4)], 5, pale, { delay: delay + 0.15 }),
  pen([ring(x, y, size * 0.54), ring(x, y, size * 0.57)], 5, gold, { delay: delay + 0.3 }),
  pen([...petals(x, y, 24, size * 0.58, size * 0.84, 6.5), ...petals(x, y, 24, size * 0.62, size * 0.76, 2.6)], 5, gold, { delay: delay + 0.45 }),
  pen(petals(x, y, 24, size * 0.72, size, 2.4, 7.5), 5, pale, { delay: delay + 0.6 }),
];

/** Woven bands. The figures go on far beyond the sheet, for a long page on a wide screen: nearly the widest a thing may be. */
const WOVEN = { from: -1404, to: 2484 };
const steps = (step: number) => Array.from({ length: Math.floor((WOVEN.to - WOVEN.from) / step) + 1 }, (_, index) => WOVEN.from + index * step);
/** Thick enough lines leave nothing open inside. */
const diamonds = (y: number, step: number, shift: number, color: string, delay: number): DesignElement =>
  pen(steps(step).map((x) => sharp([{ x: x + shift - 17, y }, { x: x + shift, y: y - 17 }, { x: x + shift + 17, y }, { x: x + shift, y: y + 17 }, { x: x + shift - 17, y }])), 26, color, { delay });
const zigzag = (y: number, h: number, step: number, line: number, color: string, delay: number): DesignElement => pen([sharp(steps(step / 2).map((x, index) => ({ x, y: index % 2 ? y : y + h })))], line, color, { delay });
const saduEdge = (y: number, isTop: boolean): DesignElement[] => {
  const band = (offset: number, h: number) => (isTop ? y + offset : y - offset - h);
  const row = (offset: number, h: number, color: string) => shape("rect", 0, band(offset, h), 1080, h, color, { enter: "fade" });
  return [
    shape("rect", 0, band(0, 330), 1080, 330, "#2a1a17", { enter: "none" }),
    row(18, 118, "#b3261e"), zigzag(band(52, 50), 50, 108, 26, "#fbf3e4", 0.1), zigzag(band(52, 50), 50, 108, 8, "#2a1a17", 0.2),
    row(146, 10, "#e58a2b"), diamonds(band(210, 0), 216, 54, "#e58a2b", 0.3), diamonds(band(210, 0), 216, 162, "#fbf3e4", 0.4), row(264, 10, "#e58a2b"), row(284, 26, "#b3261e"),
  ];
};

const palm = (x: number, y: number, h: number, trunk: string, green: string, delay: number): DesignElement[] => [
  shape("rounded", x - 13, y - h, 26, h, trunk, { enter: "rise", delay }),
  ...[-168, -140, -112, -90, -68, -40, -12].map((degrees) => leaf({ x, y: y - h }, degrees, h * 0.42, green, { enter: "fade", delay: delay + 0.4 })),
];

/** A cedar: flat clouds of green, one above the other, wide at the foot. */
const cedar = (x: number, y: number, h: number, dark: string, light: string, trunk: string): DesignElement[] => [
  shape("triangle", x - h * 0.06, y - h * 0.9, h * 0.12, h * 0.92, trunk, { enter: "rise" }),
  ...[[0.18, 1], [0.34, 0.86], [0.49, 0.7], [0.63, 0.53], [0.76, 0.36], [0.87, 0.2]].flatMap(([up = 0, wide = 0], index) => [
    centered("circle", x, y - h * up, h * wide, h * 0.19, dark, { enter: "rise", delay: index * 0.08 }),
    centered("circle", x - h * wide * 0.06, y - h * (up + 0.028), h * wide * 0.82, h * 0.085, light, { enter: "rise", delay: index * 0.08 }),
  ]),
];

/** Bunga raya: five petals and a long stamen. */
const hibiscus = (x: number, y: number, size: number, turn: number, delay: number): DesignElement[] => {
  const tip = at(x, y, turn, size * 0.62);
  const middle = at(x, y, turn, size * 0.31);
  return grouped(
    leaf(at(x, y, turn + 150, size * 0.25), turn + 150, size * 0.6, "#2f7d4f", { enter: "fade", delay }), leaf(at(x, y, turn - 130, size * 0.25), turn - 130, size * 0.55, "#4c9a5f", { enter: "fade", delay }),
    centered("flower", x, y, size, size, "#d8283a", { rotate: turn, enter: "zoom", delay }), centered("flower", x, y, size * 0.56, size * 0.56, "#a3142a", { rotate: turn + 36, enter: "zoom", delay }),
    centered("rounded", middle.x, middle.y, size * 0.62, size * 0.05, "#ffe08a", { rotate: turn, enter: "zoom", delay: delay + 0.2 }),
    ...[-0.07, 0, 0.07].map((aside) => { const end = at(tip.x, tip.y, turn + 90, size * aside); return dot(end.x, end.y, size * 0.075, "#f3b23d", { enter: "zoom", delay: delay + 0.3 }); }),
  );
};

/** A row of the coloured houses with a shop below and tall windows above. */
const shophouse = (x: number, w: number, top: number, colors: { wall: string; trim: string; shutter: string; roof: string }, delay: number): DesignElement[] => [
  shape("rect", x, top, w, 1900 - top, colors.wall, { enter: "rise", delay }),
  shape("rect", x - 6, top - 34, w + 12, 40, colors.roof, { enter: "rise", delay }), shape("rect", x, top + 20, w, 10, colors.trim, { enter: "rise", delay }),
  ...[0.12, 0.4, 0.68].map((from) => shape("arch", x + w * from, top + 62, w * 0.2, 170, colors.shutter, { enter: "fade", delay: delay + 0.3 })),
  shape("rect", x, top + 270, w, 16, colors.trim, { enter: "rise", delay }),
  shape("arch", x + w * 0.16, top + 330, w * 0.68, 1900 - top - 330, colors.trim, { enter: "fade", delay: delay + 0.2 }), shape("arch", x + w * 0.24, top + 366, w * 0.52, 1900 - top - 366, colors.shutter, { enter: "fade", delay: delay + 0.3 }),
];

const CREST = ["#ffd23f", "#17a398", "#f4722b"] as const;
const STRIPES = ["#d8344b", "#f2a33a", "#f6d65b", "#3f9d6b", "#2f6fb5", "#7a4fa3", "#f4a6b8"] as const;
const BULBS = ["#d8283a", "#f3b23d", "#2f7d4f", "#2f6fb5"] as const;
/** A wire between two high points, with a lamp every so often. */
const lights = (y: number, sag: number): DesignElement[] => {
  const on = (part: number): Point => ({ x: 1080 * part, y: y + sag * 4 * part * (1 - part) });
  return [pen([Array.from({ length: 25 }, (_, index) => on(index / 24))], 4, "#5b4636"), ...Array.from({ length: 9 }, (_, index) => { const { x, y: down } = on((index + 0.5) / 9); return dot(x, down + 20, 34, BULBS[index % BULBS.length] ?? "#d8283a", { enter: "zoom", delay: index * 0.06, loop: "pulse" }); })];
};

/** T-131: drawn after a country, for the feasts people there look for. */
export const COUNTRY_LOOKS = {
  // Pakistan: the painted front of a truck, with its crown and its fringe.
  truckart: {
    background: solid("#b3174f"), panel: solid("#fff6dc"), heading: "#a3123f", ink: "#3a2430", soft: "#0f6f68", title: "playful", body: "round", accents: ["#ffd23f", "#17a398", "#f4722b", "#3a2430"],
    slot: { x: 190, y: 510, w: 700, h: 900 }, headline: 140, letters: { bold: true },
    art: () => [
      ...[250, 830].flatMap((x) => [dot(x, 330, 330, "#17a398", { enter: "rise" }), dot(x, 330, 230, "#ffd23f", { enter: "rise" })]), dot(540, 300, 500, "#f4722b", { enter: "rise", delay: 0.1 }), dot(540, 300, 390, "#ffd23f", { enter: "rise", delay: 0.1 }), dot(540, 300, 280, "#17a398", { enter: "rise", delay: 0.1 }),
      ...Array.from({ length: 9 }, (_, index) => [95, 985].map((x) => dot(x, 470 + index * 124, 92, CREST[index % 3] ?? "#ffd23f", { enter: "zoom", delay: index * 0.04 }))).flat(),
      ...Array.from({ length: 6 }, (_, index) => dot(190 + index * 140, 1500, 92, CREST[(index + 1) % 3] ?? "#ffd23f", { enter: "zoom", delay: 0.3 + index * 0.04 })),
      shape("rounded", 100, 410, 880, 1090, "#ffd23f", { enter: "zoom" }), shape("rounded", 128, 438, 824, 1034, "#fff6dc", { enter: "zoom" }),
    ],
    over: () => [
      star(540, 215, 130, "#fff6dc", { enter: "zoom", delay: 0.4, loop: "pulse" }), ...[250, 830].flatMap((x) => flower(x, 290, 140, "#d8344b", "#fff6dc", 0, 0.4)),
      ...Array.from({ length: 9 }, (_, index) => [shape("triangle", index * 120 + 6, 1600, 108, 170, CREST[index % 3] ?? "#ffd23f", { rotate: 180, enter: "rise", delay: index * 0.04 }), dot(index * 120 + 60, 1800, 34, "#fff6dc", { enter: "zoom", delay: 0.4 + index * 0.04 })]).flat(),
      ...flower(130, 1470, 190, "#f4722b", "#fff6dc", 10, 0.5), ...flower(950, 1470, 190, "#17a398", "#fff6dc", 30, 0.6),
    ],
  },
  // Pakistan and India: henna in gold on green.
  mehndi: {
    background: solid("#0c4a3d"), panel: solid("#115848"), heading: "#ffdf9a", ink: "#f3f7ec", soft: "#cfe3cf", title: "elegant", body: "literary", accents: ["#e0b053", "#1d7a63", "#ffe9bd", "#08332a"],
    slot: { x: 130, y: 630, w: 820, h: 780 }, headline: 150, letters: { effect: "gradient", color2: "#e0b053" }, isCover: true,
    art: () => [...mandala(540, 10, 560, "#e0b053", "#ffe9bd", 0), ...mandala(76, 1844, 370, "#e0b053", "#ffe9bd", 0.4), ...mandala(1004, 1844, 370, "#e0b053", "#ffe9bd", 0.5), ...scatter(8, { x: 60, y: 620, w: 960, h: 900 }, ["#1d7a63"], ["circle"], [8, 18])],
  },
  // Saudi Arabia: a Najdi house of clay with its triangles and painted door.
  najd: {
    background: solid("#f7e3bd"), panel: solid("#fff7e6"), heading: "#8a3d1c", ink: "#4a3022", soft: "#7a4d16", title: "classic", body: "slender", accents: ["#c27a45", "#1f7a63", "#d9a441", "#7c4324"],
    slot: { x: 130, y: 330, w: 820, h: 780 }, headline: 130, letters: { bold: true },
    art: () => [dot(850, 230, 210, "#f0b65a", { enter: "rise", duration: 1.4 }), shape("wave", -330, 1210, 1500, 700, "#ecc98f", { enter: "rise" })],
    over: () => [
      ...grouped(...palm(150, 1500, 330, "#7c4324", "#1f7a63", 0.1)), ...grouped(...palm(960, 1520, 280, "#7c4324", "#2f9076", 0.2)),
      ...Array.from({ length: 9 }, (_, index) => shape("triangle", 54 + index * 108, 1378, 108, 88, "#fff3dc", { enter: "rise", delay: 0.2 })), shape("rect", 54, 1460, 972, 480, "#c27a45", { enter: "rise", delay: 0.2 }), shape("rect", 54, 1460, 972, 14, "#fff3dc", { enter: "rise", delay: 0.2 }),
      ...Array.from({ length: 12 }, (_, index) => shape("triangle", 96 + index * 76, 1510, 50, 50, "#7c4324", { enter: "fade", delay: 0.5 + index * 0.03 })),
      ...[170, 830].flatMap((x) => [shape("rect", x, 1630, 80, 130, "#fff3dc", { enter: "fade", delay: 0.6 }), shape("rect", x + 12, 1642, 56, 106, "#7c4324", { enter: "fade", delay: 0.6 })]),
      shape("rect", 405, 1600, 270, 330, "#fff3dc", { enter: "fade", delay: 0.5 }), shape("rect", 423, 1618, 234, 312, "#1f7a63", { enter: "fade", delay: 0.5 }),
      pen([[{ x: 540, y: 1618 }, { x: 540, y: 1925 }], ...[1690, 1790, 1890].flatMap((y) => [482, 598].map((x) => sharp([{ x, y: y - 38 }, { x: x + 38, y }, { x, y: y + 38 }, { x: x - 38, y }, { x, y: y - 38 }])))], 7, "#f0b65a", { delay: 0.8 }),
    ],
  },
  // The Gulf: the woven bands of a tent.
  sadu: {
    background: solid("#fbf3e4"), panel: solid("#fffaf0"), heading: "#a2201a", ink: "#2f1f1b", soft: "#7a4a12", title: "classic", body: "literary", accents: ["#b3261e", "#e58a2b", "#2a1a17", "#fbf3e4"],
    slot: { x: 130, y: 420, w: 820, h: 1080 }, headline: 160, isCover: true,
    art: () => [...grouped(...saduEdge(0, true)), ...grouped(...saduEdge(1920, false))],
  },
  // Lebanon: a cedar with a star, under white mountains.
  cedar: {
    background: solid("#17395a"), panel: solid("#1f4a72"), heading: "#ffe6ad", ink: "#f1f7ff", soft: "#c5dbf0", title: "elegant", body: "literary", accents: ["#f0c45c", "#2f7a57", "#ffffff", "#c8283a"], weather: "snow",
    slot: { x: 130, y: 170, w: 820, h: 740 }, headline: 150,
    art: () => [shape("rect", 0, 1700, 1080, 220, "#5d84a8"), ...([[190, 1020, 900], [860, 960, 1000], [540, 1130, 760]] as const).flatMap(([x, y, w]) => [centered("triangle", x, y + 420, w, 840, "#5d84a8", { enter: "rise" }), centered("triangle", x, y + 105, w * 0.25, 210, "#ffffff", { enter: "rise" })])],
    over: () => [
      ...grouped(...cedar(540, 1830, 800, "#1d5a40", "#3c8a63", "#5a3a26")), ...rays(540, 1010, 4, 90, 5, "#f0c45c", { enter: "fade", delay: 0.8 }), star(540, 1010, 120, "#ffe6ad", { enter: "zoom", delay: 0.7, loop: "pulse" }),
      ...([[350, 1650], [560, 1700], [740, 1660], [430, 1530], [650, 1545], [490, 1400], [610, 1300]] as const).map(([x, y], index) => dot(x, y, 40, index % 2 ? "#f0c45c" : "#d8344b", { enter: "zoom", delay: 0.6 + index * 0.07 })),
      shape("wave", -330, 1720, 1500, 420, "#dce9f5", { enter: "rise" }), shape("wave", -120, 1800, 1400, 340, "#ffffff", { enter: "rise", delay: 0.1 }),
    ],
  },
  // Malaysia: a house on stilts, bunga raya and coloured lamps.
  kampung: {
    background: solid("#fdf0d8"), panel: solid("#fffaf0"), heading: "#a8182c", ink: "#3a3327", soft: "#2c6a45", title: "brush", body: "round", accents: ["#d8283a", "#2f7d4f", "#f3b23d", "#7a4a2a"],
    slot: { x: 140, y: 430, w: 800, h: 740 }, headline: 140,
    art: () => [...lights(40, 60), shape("wave", -330, 1480, 1500, 600, "#bfe0a5", { enter: "rise" })],
    over: () => [
      ...grouped(
        ...[330, 470, 610, 750].map((x) => shape("rect", x - 9, 1640, 18, 150, "#5c3820", { enter: "rise", delay: 0.1 })), shape("rect", 290, 1450, 500, 200, "#b87643", { enter: "rise", delay: 0.1 }), shape("triangle", 220, 1240, 640, 226, "#7a4a2a", { enter: "rise", delay: 0.1 }), shape("triangle", 330, 1290, 420, 150, "#96603a", { enter: "rise", delay: 0.1 }),
        shape("rect", 270, 1636, 540, 18, "#5c3820", { enter: "rise", delay: 0.1 }), ...[350, 650].flatMap((x) => [shape("rect", x, 1500, 84, 100, "#ffe08a", { enter: "fade", delay: 0.6 }), shape("rect", x + 39, 1500, 6, 100, "#5c3820", { enter: "fade", delay: 0.6 })]), shape("rect", 492, 1490, 96, 150, "#5c3820", { enter: "fade", delay: 0.5 }), dot(540, 1540, 58, "#2f7d4f", { enter: "zoom", delay: 0.8 }), dot(540, 1540, 26, "#b87643", { enter: "zoom", delay: 0.8 }),
        ...[0, 1, 2].map((index) => shape("rect", 480 - index * 8, 1660 + index * 42, 120 + index * 16, 14, "#7a4a2a", { enter: "rise", delay: 0.3 })),
      ),
      star(540, 1236, 80, "#f3b23d", { enter: "zoom", delay: 0.9, loop: "pulse" }), shape("wave", -140, 1720, 1360, 400, "#8cc07a", { enter: "rise", delay: 0.1 }),
      ...hibiscus(130, 1700, 250, -60, 0.4), ...hibiscus(950, 1710, 250, -120, 0.5),
    ],
  },
  // The Philippines: a parol, the star that hangs in every window.
  parol: {
    background: solid("#2b1555"), panel: solid("#3a2070"), heading: "#ffdf8f", ink: "#f8f0ff", soft: "#dcc9f7", title: "playful", body: "round", accents: ["#ffb52e", "#ff5d73", "#38c6b4", "#7a4fd0"],
    slot: { x: 130, y: 960, w: 820, h: 690 }, headline: 140, letters: { bold: true },
    art: () => [
      ...[0.16, 0.24, 0.34].map((opacity, index) => dot(540, 430, 880 - index * 140, "#7a4fd0", { opacity, loop: "pulse" })), ...scatter(8, { x: 40, y: 40, w: 1000, h: 800 }, ["#ffdf8f", "#ffffff"], ["circle", "star"], [8, 22], "pulse"),
    ],
    over: () => [
      shape("rect", 538, 0, 4, 130, "#ffdf8f", { enter: "rise" }), dot(540, 430, 620, "#ffb52e", { enter: "zoom" }), dot(540, 430, 580, "#2b1555", { enter: "zoom" }),
      ...Array.from({ length: 10 }, (_, index) => { const { x, y } = at(540, 430, index * 36 - 90, 300); return dot(x, y, 54, index % 2 ? "#38c6b4" : "#ff5d73", { enter: "zoom", delay: 0.2 + index * 0.05 }); }),
      star(540, 440, 580, "#ff5d73", { enter: "zoom", delay: 0.2 }), star(540, 438, 400, "#ffb52e", { enter: "zoom", delay: 0.3 }), star(540, 436, 240, "#fff3c4", { enter: "zoom", delay: 0.4, loop: "pulse" }),
      ...[-1, 1].flatMap((side) => [pen(Array.from({ length: 7 }, (_, index) => [{ x: 540 + side * 190, y: 690 }, { x: 540 + side * (190 + (index - 3) * 15), y: 900 }]), 7, "#38c6b4", { delay: 0.5 }), star(540 + side * 190, 690, 90, "#ffdf8f", { enter: "zoom", delay: 0.6 })]),
      shape("wave", -330, 1720, 1500, 400, "#1c0d3b", { enter: "rise" }), ...[150, 330, 760, 930].flatMap((x, index) => [shape("rounded", x - 16, 1700 - (index % 2) * 40, 32, 200, "#fff3c4", { enter: "rise", delay: 0.2 }), leaf({ x, y: 1696 - (index % 2) * 40 }, -90, 64, "#ffb52e", { enter: "zoom", delay: 0.8, loop: "pulse" })]),
    ],
  },
  // Vietnam: yellow apricot blossom, square rice cakes and red envelopes.
  tet: {
    background: solid("#fff3cf"), panel: solid("#fffaf0"), heading: "#b8141f", ink: "#4a2a1c", soft: "#2f6b3a", title: "brush", body: "literary", accents: ["#f7c52d", "#d3222f", "#3f8a4c", "#6b4329"], weather: "petals",
    slot: { x: 130, y: 640, w: 820, h: 800 }, headline: 150,
    art: () => [dot(250, 250, 300, "#ffe08a", { enter: "rise", duration: 1.4 })],
    over: () => [
      ...plumBranch([{ x: 1100, y: 640 }, { x: 900, y: 470 }, { x: 700, y: 420 }, { x: 480, y: 270 }, { x: 260, y: 230 }], { bark: "#6b4329", petals: ["#f7c52d", "#ffdc5e"], heart: "#d9791c" }, [[950, 480, 170], [830, 380, 140], [720, 470, 120], [640, 310, 170], [500, 330, 130], [420, 190, 150], [270, 260, 120], [990, 620, 110], [560, 200, 40], [340, 330, 38], [800, 530, 40]]),
      shape("wave", -330, 1700, 1500, 420, "#d3222f", { enter: "rise" }),
      ...grouped(...[[260, 1640, 230], [430, 1700, 200]].flatMap(([x = 0, y = 0, size = 0]) => [centered("rounded", x, y, size, size, "#3f8a4c", { enter: "rise", delay: 0.2 }), centered("rounded", x, y, size * 0.86, size * 0.86, "#56a562", { enter: "rise", delay: 0.2 }), ...[-0.17, 0.17].flatMap((aside) => [centered("rect", x + size * aside, y, 9, size, "#f3e2b3", { enter: "rise", delay: 0.2 }), centered("rect", x, y + size * aside, size, 9, "#f3e2b3", { enter: "rise", delay: 0.2 })])])),
      ...grouped(...[[720, 1650, -14], [850, 1670, 8]].flatMap(([x = 0, y = 0, turn = 0]) => [centered("rect", x, y, 170, 270, "#b8141f", { rotate: turn, enter: "rise", delay: 0.3 }), centered("rect", x, y, 150, 250, "#d3222f", { rotate: turn, enter: "rise", delay: 0.3 }), dot(x, y, 84, "#f7c52d", { enter: "zoom", delay: 0.6 }), centered("flower", x, y, 54, 54, "#b8141f", { enter: "zoom", delay: 0.7 })])),
      shape("wave", -140, 1790, 1360, 340, "#f7c52d", { enter: "rise", delay: 0.1 }),
    ],
  },
  // Korea: a lucky pouch before the full moon, over sleeves of many colours.
  seollal: {
    background: solid("#eef1ee"), panel: solid("#ffffff"), heading: "#8f2038", ink: "#2f3540", soft: "#3a5f7d", title: "classic", body: "slender", accents: ["#d8344b", "#2f6fb5", "#f2a33a", "#3f9d6b"],
    slot: { x: 130, y: 860, w: 820, h: 690 }, headline: 150,
    art: () => [dot(540, 430, 680, "#fff3cf", { enter: "rise", duration: 1.4 })],
    over: () => [
      ...grouped(
        shape("rect", 534, 0, 12, 260, "#2f6fb5", { enter: "rise" }), dot(540, 520, 400, "#d8344b", { enter: "rise" }), shape("rounded", 390, 290, 300, 150, "#d8344b", { enter: "rise" }), ...[0, 1, 2, 3, 4].map((index) => leaf({ x: 424 + index * 58, y: 420 }, -90, 170, index % 2 ? "#b3243a" : "#e4566a", { enter: "rise" })),
        shape("rounded", 385, 396, 310, 26, "#2f6fb5", { enter: "rise" }), dot(540, 408, 62, "#f2a33a", { enter: "zoom", delay: 0.4 }), centered("rect", 540, 408, 26, 26, "#2f6fb5", { rotate: 45, enter: "zoom", delay: 0.4 }),
        ...flower(540, 570, 190, "#ffe3a3", "#d8344b", 0, 0.5), ...[-1, 1].flatMap((side) => [shape("rect", 540 + side * 210 - 4, 410, 8, 200, "#2f6fb5", { enter: "rise", delay: 0.3 }), shape("rounded", 540 + side * 210 - 20, 600, 40, 120, "#f2a33a", { enter: "rise", delay: 0.3 })]),
      ),
      ...angled(1640), ...plumBranch([{ x: -20, y: 860 }, { x: 110, y: 700 }, { x: 170, y: 520 }], { bark: "#5a3a2c", petals: ["#ffd3dc", "#f29aa8"], heart: "#f2a33a" }, [[60, 760, 110], [150, 640, 120], [180, 480, 100], [80, 620, 34]]),
    ],
  },
  // Singapore, Penang and Malacca: old shop houses under lanterns.
  shophouse: {
    background: solid("#fde6d8"), panel: solid("#fffaf4"), heading: "#b0182a", ink: "#3f2c2c", soft: "#1f6a68", title: "classic", body: "round", accents: ["#d3222f", "#2f9a94", "#f3b23d", "#e98aa0"],
    slot: { x: 130, y: 440, w: 820, h: 760 }, headline: 150,
    art: () => [...lantern(150, 90, 170, "#d3222f", "#e8564f", "#e2ae48", 0.1), ...lantern(540, 40, 200, "#d3222f", "#e8564f", "#e2ae48", 0.2), ...lantern(930, 90, 170, "#d3222f", "#e8564f", "#e2ae48", 0.3)],
    over: () => [
      ...shophouse(0, 262, 1370, { wall: "#8fcfc6", trim: "#fffaf4", shutter: "#1f7f7a", roof: "#b5573c" }, 0.1), ...shophouse(272, 262, 1300, { wall: "#f3b8c4", trim: "#fffaf4", shutter: "#a83a5c", roof: "#b5573c" }, 0.2),
      ...shophouse(544, 262, 1360, { wall: "#f8d37a", trim: "#fffaf4", shutter: "#2f6fa5", roof: "#b5573c" }, 0.3), ...shophouse(816, 264, 1310, { wall: "#a9c6ea", trim: "#fffaf4", shutter: "#c4442f", roof: "#b5573c" }, 0.4), shape("rect", 0, 1890, 1080, 30, "#8a6a5c"),
    ],
  },
  // The United States: pennants, a letter jacket and a cap.
  varsity: {
    background: solid("#7d1628"), panel: solid("#fff8ea"), heading: "#7d1628", ink: "#2c2a35", soft: "#7a4d10", title: "tall", body: "clean", accents: ["#f0b429", "#1f3560", "#fff8ea", "#a8253a"],
    slot: { x: 190, y: 620, w: 700, h: 790 }, headline: 220, isCover: true,
    art: () => [
      ...[1500, 1560].map((y) => shape("rect", 0, y, 1080, 34, "#f0b429", { enter: "fade" })), pen([[{ x: 0, y: 60 }, { x: 270, y: 128 }, { x: 540, y: 150 }, { x: 810, y: 128 }, { x: 1080, y: 60 }]], 6, "#fff8ea"),
      ...([[60, 85, 10], [240, 122, 5], [420, 142, 2], [660, 142, -2], [840, 122, -5], [1020, 85, -10]] as const).flatMap(([x, y, turn], index) => [centered("triangle", x, y + 115, 160, 230, index % 2 ? "#f0b429" : "#1f3560", { rotate: 180 + turn, enter: "rise", delay: index * 0.06 }), star(x, y + 75, 58, index % 2 ? "#7d1628" : "#fff8ea", { enter: "zoom", delay: 0.4 + index * 0.06 })]),
      shape("rounded", 110, 560, 860, 910, "#f0b429", { enter: "zoom" }), shape("rounded", 126, 576, 828, 878, "#7d1628", { enter: "zoom" }), shape("rounded", 140, 590, 800, 850, "#fff8ea", { enter: "zoom" }),
    ],
    over: () => [
      ...grouped(...cap(540, 490, 330, -5, { board: "#1f3560", under: "#33507f", tassel: "#f0b429" }, 0.4)),
      ...grouped(centered("rounded", 540, 1740, 560, 110, "#fff8ea", { enter: "rise", delay: 0.2 }), ...[-1, 1].flatMap((side) => [centered("circle", 540 + side * 280, 1740, 60, 124, "#e6d5ae", { enter: "rise", delay: 0.2 }), centered("circle", 540 + side * 280, 1740, 32, 70, "#c9b27c", { enter: "rise", delay: 0.2 })]), shape("rect", 515, 1680, 50, 120, "#1f3560", { enter: "rise", delay: 0.4 }), ...[-1, 1].map((side) => leaf({ x: 540, y: 1770 }, 90 - side * 28, 130, "#1f3560", { enter: "zoom", delay: 0.6 })), dot(540, 1740, 90, "#f0b429", { enter: "zoom", delay: 0.6 }), star(540, 1740, 54, "#7d1628", { enter: "zoom", delay: 0.7 })),
      ...[110, 970].flatMap((x) => [star(x, 1710, 90, "#f0b429", { enter: "zoom", delay: 0.6, loop: "pulse" }), star(x, 1830, 54, "#fff8ea", { enter: "zoom", delay: 0.7, loop: "pulse" })]),
    ],
  },
  // Britain: garden roses in a teacup.
  teacup: {
    background: solid("#eaf0ea"), panel: solid("#fffdf8"), heading: "#9a3350", ink: "#33403a", soft: "#456b57", title: "script", body: "literary", accents: ["#e19aab", "#8fb39b", "#6f9fc0", "#f0d9a5", "#c65a78"],
    slot: { x: 150, y: 210, w: 780, h: 810 }, headline: 180,
    art: () => [...Array.from({ length: 12 }, (_, index) => dot(index * 98, 6, 112, "#ffffff", { enter: "none" }))],
    over: () => [
      shape("rect", 0, 1720, 1080, 200, "#d5e3da", { enter: "none" }), centered("circle", 540, 1790, 860, 130, "#ffffff", { enter: "rise" }), centered("circle", 540, 1782, 640, 80, "#dce7ef", { enter: "rise" }),
      ...sprig({ x: 420, y: 1390 }, -128, 300, 4, "#8fb39b", { enter: "fade", delay: 0.3 }), ...sprig({ x: 660, y: 1390 }, -52, 300, 4, "#8fb39b", { enter: "fade", delay: 0.3 }),
      arc(800, 1520, 92, -100, 110, 34, "#ffffff"), shape("arch", 280, 1410, 520, 360, "#ffffff", { rotate: 180, enter: "rise" }),
      ...([[400, 1370, 210, "#e19aab"], [660, 1360, 220, "#c65a78"], [530, 1270, 230, "#f3c4cd"], [310, 1300, 130, "#ffffff"], [770, 1290, 140, "#f0d9a5"], [540, 1400, 150, "#e19aab"]] as const).flatMap(([x, y, size, color], index) => [centered("flower", x, y, size, size, color, { rotate: index * 25, enter: "zoom", delay: 0.4 + index * 0.08 }), centered("flower", x, y, size * 0.55, size * 0.55, "#ffffff", { rotate: index * 25 + 36, opacity: 0.45, enter: "zoom", delay: 0.5 + index * 0.08 }), dot(x, y, size * 0.17, "#f0d9a5", { enter: "zoom", delay: 0.6 + index * 0.08 })]),
      shape("rounded", 270, 1424, 540, 22, "#6f9fc0", { enter: "rise" }), ...[400, 540, 680].flatMap((x) => [heart(x, 1560, 70, "#e19aab", { enter: "zoom", delay: 0.7 }), leaf({ x: x + 34, y: 1580 }, 30, 60, "#8fb39b", { enter: "zoom", delay: 0.8 })]),
    ],
  },
} satisfies Partial<Record<Sample, Look>>;

/** The sleeves of a children's hanbok, from this height to the foot of the sheet. */
function angled(y: number): DesignElement[] {
  const step = 1080 / 14;
  return [shape("rect", 0, y - 26, 1080, 26, "#ffffff"), ...Array.from({ length: 14 }, (_, index) => shape("rect", index * step, y, step + 1, 1920 - y, STRIPES[index % STRIPES.length] ?? "#d8344b", { enter: "rise", delay: index * 0.03 })), shape("rect", 0, y + 40, 1080, 8, "#ffffff", { opacity: 0.8 })];
}
