import { bauble, cake, centered, dot, flower, heart, lantern, leaf, polaroid, rays, scatter, shape, sprig, star } from "./art";
import { behind, contrast } from "./checks";
import { defaultFont, DESIGN_FONTS, type DesignFont, widthOf } from "./fonts";
import { outline } from "./geometry";
import { dome, minaret } from "./moment-art";
import { COUNTRY_LOOKS } from "./country-looks";
import { MOMENT_LOOKS } from "./moment-looks";
import { mix, readableOn } from "./palette";
import type { Locale } from "../../i18n/locales";
import { type Sample, SAMPLES } from "./sample-names";
import { roomFor, usualNames } from "./style";
import { eightPoint, eucalyptus, frangipani, gunungan, kawung, rumahGadang, songket, splitGate } from "./wedding-art";
import { type ButtonAction, DATE_TOKEN, type Design, GUEST_TOKEN, MAX_TEXT, newButton, newPhoto, newText, PEOPLE_TOKEN, PLACE_TOKEN, TIME_TOKEN, SENDER_TOKEN, type DesignElement, fillText, type Paint, type TextElement, type Weather } from "./model";

export { type Sample, SAMPLES };
/** The words are the owner's own, or the example for their occasion. */
export type SampleWords = { title: string; message: string; dear: string; /** Instead of a name, for a link without one. */ you: string; locale: string; /** T-112: an invitation says who, when and where instead, and ends in a button. */ invite?: Invite | undefined };
export type Invite = { /** Who it is about, once the page says so. */ people: string; button: { does: ButtonAction; text: string } | null };

/** Where the words go; they are stacked and centered in it. */
type Slot = { x: number; y: number; w: number; h: number; align?: "start" | "center" };
export type Look = {
  background: Paint;
  /** Straight behind the words, when that is not the background. */
  panel: Paint;
  heading: string;
  ink: string;
  soft: string;
  title: DesignFont;
  body: DesignFont;
  /** The colors of the drawing, for a design that takes over this style. */
  accents: readonly [string, string, ...string[]];
  weather?: Weather;
  slot: Slot;
  /** The most a title can be, and what sets it apart. */
  headline: number;
  letters?: Partial<TextElement>;
  /** Where the button of an invitation goes when the words leave no room for it: on the background, this far down. */
  buttonY?: number;
  art: () => DesignElement[];
  /** Lies over the words' surroundings, never over the words. */
  over?: () => DesignElement[];
  /** On a long invitation the first sheet is this drawing with the words in it, instead of a frame for a photo. */
  isCover?: true;
};

/** Left edge, width and height of the houses, then the lit windows. */
const CITY = [[-20, 150, 300], [120, 110, 430], [220, 170, 260], [380, 120, 520], [490, 180, 340], [660, 110, 460], [760, 170, 280], [920, 180, 400]] as const;
const WINDOWS = [[150, 1540], [186, 1600], [150, 1700], [410, 1450], [452, 1520], [410, 1590], [452, 1720], [530, 1640], [610, 1700], [690, 1510], [726, 1580], [690, 1690], [960, 1570], [1020, 1640], [960, 1750], [40, 1690], [270, 1730], [330, 1790], [810, 1720], [870, 1790]] as const;

const burst = (x: number, y: number, size: number, color: string, delay: number): DesignElement[] => [...rays(x, y, 6, size, 7, color, { enter: "zoom", delay }), dot(x, y, size * 0.3, color, { enter: "zoom", delay })];

/** A fir of three layers, standing on y. */
const pine = (x: number, y: number, size: number, color: string, trunk: string): DesignElement[] => [
  shape("rect", x - size * 0.05, y - size * 0.2, size * 0.1, size * 0.22, trunk),
  ...[0, 1, 2].map((layer) => shape("triangle", x - size * (0.36 - layer * 0.08), y - size * (0.55 + layer * 0.27), size * (0.72 - layer * 0.16), size * 0.42, color)),
];

const fan = (from: { x: number; y: number }, turns: readonly number[], lengths: readonly number[], colors: readonly string[]): DesignElement[] => turns.map((degrees, index) => leaf(from, degrees, lengths[index] ?? 500, colors[index] ?? "#2f5d46", { enter: "fade", delay: index * 0.12 }));

export const solid = (color: string): Paint => ({ type: "solid", color });
export const firstOf = (paint: Paint) => (paint.type === "solid" ? paint.color : paint.from);
export const LOOKS: Record<Sample, Look> = {
  // An arch of paper with flowers climbing over two of its corners.
  blossom: {
    background: solid("#f7c9d4"), panel: solid("#fffafa"), heading: "#a92f52", ink: "#4a2b36", soft: "#8a4a5e", title: "script", body: "slender", accents: ["#e8718f", "#4f8a63", "#f4a3b5", "#ffd36e", "#c7385f"], weather: "petals",
    slot: { x: 215, y: 540, w: 650, h: 840 }, headline: 150,
    art: () => [shape("arch", 110, 150, 860, 1620, "#fffafa", { enter: "rise" })],
    over: () => [
      ...sprig({ x: 330, y: 330 }, 150, 330, 4, "#4f8a63"), ...sprig({ x: 170, y: 330 }, 82, 270, 3, "#4f8a63"),
      ...flower(170, 260, 300, "#e8718f", "#ffd36e", 10, 0.3), ...flower(375, 175, 190, "#f4a3b5", "#c7385f", -15, 0.5), ...flower(105, 500, 170, "#f4a3b5", "#c7385f", 30, 0.6),
      ...sprig({ x: 770, y: 1660 }, -25, 330, 4, "#4f8a63"), ...sprig({ x: 900, y: 1620 }, -98, 250, 3, "#4f8a63"),
      ...flower(900, 1670, 310, "#e8718f", "#ffd36e", -8, 0.4), ...flower(690, 1770, 190, "#f4a3b5", "#c7385f", 20, 0.6), ...flower(975, 1420, 160, "#f4a3b5", "#c7385f", -25, 0.7),
    ],
  },
  // Big round letters over a cake as wide as the card.
  party: {
    background: solid("#ffcf4a"), panel: solid("#fff6dc"), heading: "#d6275f", ink: "#3d2352", soft: "#5a3470", title: "playful", body: "round", accents: ["#d6275f", "#2f7fd1", "#ffffff", "#7a3fb8", "#f28a2e"], weather: "confetti",
    slot: { x: 110, y: 170, w: 860, h: 1000 }, headline: 190, letters: { bold: true },
    art: () => [shape("wave", -120, 1480, 1320, 560, "#f28a2e"), ...cake(540, 1790, { sponge: "#d6275f", icing: "#ffffff", plate: "#7a3fb8", candle: "#2f7fd1", flame: "#f28a2e" })],
    over: () => [...scatter(9, { x: 60, y: 40, w: 960, h: 120 }, ["#d6275f", "#2f7fd1", "#ffffff", "#7a3fb8"], ["rect", "circle", "star"], [26, 48]), ...scatter(4, { x: 40, y: 1260, w: 130, h: 420 }, ["#2f7fd1", "#ffffff", "#7a3fb8"], ["rect", "circle", "star"], [28, 46]), ...scatter(4, { x: 910, y: 1260, w: 130, h: 420 }, ["#ffffff", "#7a3fb8", "#2f7fd1"], ["star", "rect", "circle"], [28, 46])],
  },
  // Two gold lines in the shape of an arch, and laurel at its foot.
  elegant: {
    background: solid("#10291f"), panel: solid("#163629"), heading: "#ffe6a3", ink: "#f3ead2", soft: "#cdbb87", title: "elegant", body: "slender", accents: ["#c79a3b", "#2f5c47", "#e3c06a", "#5f8a6f"],
    slot: { x: 210, y: 430, w: 660, h: 960 }, headline: 130, letters: { effect: "gradient", color2: "#e2b04a" },
    art: () => [shape("arch", 70, 110, 940, 1700, "#c79a3b"), shape("arch", 77, 117, 926, 1686, "#10291f"), shape("arch", 104, 144, 872, 1632, "#c79a3b"), shape("arch", 108, 148, 864, 1624, "#163629")],
    over: () => [...sprig({ x: 540, y: 1680 }, 190, 340, 6, "#5f8a6f", { enter: "fade" }), ...sprig({ x: 540, y: 1680 }, -10, 340, 6, "#5f8a6f", { enter: "fade" }), dot(540, 1680, 34, "#e3c06a", { enter: "zoom" }), star(540, 330, 74, "#e3c06a", { enter: "zoom", delay: 0.4 })],
  },
  // A sun coming up behind hills.
  sunny: {
    background: { type: "gradient", from: "#7fd0ea", to: "#fff0b0", angle: 180 }, panel: solid("#fff8df"), heading: "#c23f12", ink: "#33424d", soft: "#7a3d18", title: "brush", body: "clean", accents: ["#ffb52e", "#f2803a", "#3f9a5c", "#ffffff", "#2b7a4b"],
    slot: { x: 120, y: 90, w: 840, h: 800 }, headline: 170,
    art: () => [...rays(540, 1500, 9, 560, 34, "#ffd76a", { opacity: 0.75, enter: "fade" }), dot(540, 1500, 700, "#ffb52e", { enter: "rise", duration: 1.6 }), shape("wave", -140, 1430, 1360, 620, "#7cc07a", { enter: "rise", delay: 0.2 }), shape("wave", -330, 1560, 1500, 520, "#3f9a5c", { enter: "rise", delay: 0.35 }), shape("wave", -40, 1690, 1300, 420, "#2b7a4b", { enter: "rise", delay: 0.5 })],
    over: () => [...flower(170, 1740, 130, "#ffffff", "#ffb52e", 0, 0.9), ...flower(330, 1820, 100, "#ffffff", "#ffb52e", 20, 1), ...flower(880, 1800, 140, "#f2803a", "#ffffff", 10, 1.1), ...flower(720, 1850, 90, "#ffffff", "#ffb52e", -10, 1.2)],
  },
  // A full moon over dark hills.
  night: {
    background: { type: "gradient", from: "#0b1038", to: "#4a3a8c", angle: 180 }, panel: solid("#1a1f58"), heading: "#ffe3a0", ink: "#eef0ff", soft: "#c5c9f5", title: "classic", body: "literary", accents: ["#ffe9b8", "#2a2566", "#ffffff", "#1a1748", "#8f86d8"],
    slot: { x: 130, y: 640, w: 820, h: 820 }, headline: 140,
    art: () => [dot(540, 350, 560, "#ffe9b8", { opacity: 0.1, loop: "pulse" }), dot(540, 350, 400, "#ffe9b8", { enter: "rise", duration: 1.4 }), dot(470, 290, 90, "#f0d291", { enter: "rise", duration: 1.4 }), dot(620, 380, 130, "#f0d291", { enter: "rise", duration: 1.4 }), dot(500, 450, 54, "#f0d291", { enter: "rise", duration: 1.4 }), ...scatter(9, { x: 40, y: 70, w: 260, h: 520 }, ["#ffffff", "#ffe3a0"], ["star", "circle", "circle"], [10, 34], "pulse"), ...scatter(9, { x: 780, y: 70, w: 260, h: 520 }, ["#ffe3a0", "#ffffff"], ["circle", "star", "circle"], [10, 34], "pulse"), shape("wave", -140, 1480, 1360, 560, "#3a3280"), shape("wave", -330, 1590, 1500, 480, "#2a2566"), shape("wave", -40, 1710, 1300, 400, "#1a1748")],
  },
  // One heart that holds the words.
  love: {
    background: solid("#c81e45"), panel: solid("#ffe9ec"), heading: "#c01f45", ink: "#5a1c2c", soft: "#a02c48", title: "dancing", body: "literary", accents: ["#ff8fa6", "#ffd0d8", "#e8486b", "#8f0f2e"],
    slot: { x: 240, y: 660, w: 600, h: 640 }, buttonY: 1500, headline: 108, letters: { bold: true },
    art: () => [...rays(540, 960, 12, 1050, 60, "#d63256", { enter: "fade" }), heart(540, 990, 1050, "#8f0f2e", { enter: "zoom" }), heart(540, 965, 1000, "#ffe9ec", { enter: "zoom", delay: 0.1 })],
    over: () => [heart(190, 260, 210, "#ff8fa6", { rotate: -16, enter: "zoom", delay: 0.4, loop: "float" }), heart(410, 160, 110, "#ffd0d8", { rotate: 12, enter: "zoom", delay: 0.6, loop: "float" }), heart(880, 240, 160, "#ffd0d8", { rotate: 14, enter: "zoom", delay: 0.5, loop: "float" }), heart(200, 1680, 150, "#ffd0d8", { rotate: 10, enter: "zoom", delay: 0.6, loop: "float" }), heart(860, 1680, 230, "#ff8fa6", { rotate: 14, enter: "zoom", delay: 0.7, loop: "float" }), heart(640, 1780, 100, "#e8486b", { rotate: -12, enter: "zoom", delay: 0.8, loop: "float" })],
  },
  // Balls on strings above snow.
  christmas: {
    background: solid("#0f4a36"), panel: solid("#fffaf0"), heading: "#f3d58a", ink: "#fdf6e6", soft: "#cfe3d4", title: "script", body: "literary", accents: ["#c8283a", "#e9b949", "#ffffff", "#2f7d5c", "#e9f2ef"], weather: "snow",
    slot: { x: 120, y: 620, w: 840, h: 800 }, headline: 170,
    art: () => [...bauble(150, 250, 190, "#c8283a", "#ffffff", "#e9b949", 0.1), ...bauble(350, 110, 140, "#e9f2ef", "#ffffff", "#e9b949", 0.25), ...bauble(545, 300, 210, "#e9b949", "#ffffff", "#c8283a", 0.4), ...bauble(745, 130, 150, "#2f7d5c", "#ffffff", "#e9b949", 0.55), ...bauble(935, 270, 180, "#c8283a", "#ffffff", "#e9b949", 0.7), shape("wave", -140, 1500, 1360, 560, "#cfe0db", { enter: "rise" }), shape("wave", -330, 1620, 1500, 460, "#ffffff", { enter: "rise", delay: 0.2 })],
    over: () => [...pine(180, 1690, 300, "#2f7d5c", "#8a5a34"), ...pine(860, 1760, 380, "#1f5f45", "#8a5a34"), ...pine(690, 1740, 210, "#2f7d5c", "#8a5a34")],
  },
  // A window in the shape of an arch, a crescent and a skyline of domes.
  eid: {
    background: solid("#0d4a47"), panel: solid("#fbf3dc"), heading: "#0f5f56", ink: "#22403c", soft: "#7a5a16", title: "elegant", body: "literary", accents: ["#d9a63a", "#08302f", "#f2d48a", "#17706a"],
    slot: { x: 200, y: 580, w: 680, h: 750 }, headline: 130,
    art: () => [...rays(540, 420, 10, 900, 26, "#115a56", { enter: "fade" }), shape("arch", 120, 200, 840, 1330, "#d9a63a", { enter: "rise" }), shape("arch", 134, 214, 812, 1330, "#fbf3dc", { enter: "rise" }), dot(540, 420, 210, "#d9a63a", { enter: "zoom", delay: 0.4 }), dot(580, 392, 176, "#fbf3dc", { enter: "zoom", delay: 0.4 }), star(612, 402, 66, "#d9a63a", { enter: "zoom", delay: 0.7, loop: "pulse" })],
    over: () => [...dome(540, 1920, 460, 430, "#08302f", "#d9a63a"), ...dome(190, 1920, 280, 290, "#0a3b39", "#d9a63a"), ...dome(890, 1920, 280, 290, "#0a3b39", "#d9a63a"), ...minaret(345, 1920, 480, "#08302f", "#d9a63a"), ...minaret(735, 1920, 480, "#08302f", "#d9a63a")],
  },
  // A golden moon with the words in it, lanterns and plum blossom.
  lunar: {
    background: solid("#b5121f"), panel: solid("#ffe2a0"), heading: "#a8121f", ink: "#5a1a12", soft: "#8a3a10", title: "classic", body: "literary", accents: ["#f2b53a", "#8a0a16", "#ffb3bd", "#ffe2a0", "#d92a33"],
    slot: { x: 200, y: 590, w: 680, h: 740 }, headline: 130,
    art: () => [...[0, 1, 2].flatMap((row) => Array.from({ length: 5 - (row % 2) }, (_, index) => [dot(index * 270 + (row % 2) * 135, 1920 - row * 70, 300, "#c9202b"), dot(index * 270 + (row % 2) * 135, 1920 - row * 70, 200, "#a50f1b")]).flat()).toReversed(), dot(540, 960, 980, "#f2b53a", { enter: "zoom" }), dot(540, 960, 940, "#ffe2a0", { enter: "zoom" })],
    over: () => [...lantern(150, 130, 220, "#e8323c", "#ff6a55", "#f2b53a", 0.3), ...lantern(930, 60, 200, "#e8323c", "#ff6a55", "#f2b53a", 0.5), shape("rounded", 640, 1590, 480, 20, "#5a1a12", { rotate: -34 }), shape("rounded", 690, 1530, 230, 14, "#5a1a12", { rotate: -78 }), ...flower(700, 1690, 130, "#ffb3bd", "#d92a33", 0, 0.5), ...flower(840, 1560, 170, "#ffd3da", "#d92a33", 20, 0.6), ...flower(800, 1420, 110, "#ffb3bd", "#d92a33", -14, 0.7), ...flower(985, 1480, 150, "#ffb3bd", "#d92a33", 8, 0.8)],
  },
  // A city under fireworks.
  fireworks: {
    background: { type: "gradient", from: "#0a0a2e", to: "#6a1f6e", angle: 180 }, panel: solid("#1c1250"), heading: "#ffd86b", ink: "#fdf4ff", soft: "#e6c6f0", title: "tall", body: "round", accents: ["#ff5f8f", "#12093a", "#ffd86b", "#58d0f0", "#241257"], weather: "fireworks",
    slot: { x: 110, y: 420, w: 860, h: 920 }, headline: 250, letters: { effect: "gradient", color2: "#ff9d5c", spacing: 3 },
    art: () => [...burst(210, 230, 190, "#ff5f8f", 0.2), ...burst(560, 170, 130, "#58d0f0", 0.5), ...burst(880, 260, 210, "#ffd86b", 0.8), ...CITY.map(([x, w, h], index) => shape("rect", x, 1920 - h, w, h, index % 2 ? "#241257" : "#12093a", { enter: "rise", delay: index * 0.05 })), ...WINDOWS.map(([x, y]) => shape("rect", x, y, 22, 30, "#ffd86b", { enter: "fade", delay: 1 }))],
  },
  // Large leaves reaching in from the corners.
  thanks: {
    background: solid("#f4b183"), panel: solid("#fff9ec"), heading: "#2f5d46", ink: "#34433a", soft: "#a0471f", title: "handwritten", body: "clean", accents: ["#2f5d46", "#d9663a", "#6d9a6b", "#8fb58a"],
    slot: { x: 210, y: 540, w: 660, h: 840 }, headline: 200, letters: { bold: true },
    art: () => [...fan({ x: -10, y: 90 }, [8, 34, 60, 86], [560, 640, 600, 500], ["#6d9a6b", "#2f5d46", "#8fb58a", "#2f5d46"]), ...fan({ x: 1090, y: 1830 }, [188, 214, 240, 266], [560, 640, 600, 500], ["#6d9a6b", "#2f5d46", "#8fb58a", "#2f5d46"]), shape("blob", 90, 400, 900, 1120, "#fff9ec", { enter: "zoom" })],
    over: () => [...sprig({ x: 1010, y: 330 }, 128, 280, 4, "#d9663a"), ...sprig({ x: 70, y: 1600 }, -52, 280, 4, "#d9663a"), dot(860, 220, 46, "#d9663a", { enter: "zoom" }), dot(920, 150, 30, "#fff9ec", { enter: "zoom" }), dot(210, 1720, 46, "#d9663a", { enter: "zoom" }), dot(150, 1790, 30, "#fff9ec", { enter: "zoom" })],
  },
  // A rosette with rays behind it.
  congrats: {
    background: solid("#1c4fa0"), panel: solid("#fff8e2"), heading: "#ffd35a", ink: "#ffffff", soft: "#d3e2fb", title: "tall", body: "clean", accents: ["#ffc93c", "#2a63bd", "#f0563f", "#ffffff"], weather: "confetti",
    slot: { x: 120, y: 850, w: 840, h: 900 }, headline: 230,
    art: () => [...rays(540, 420, 9, 1700, 90, "#2a63bd", { enter: "fade" }), shape("ticket", 395, 500, 130, 290, "#f0563f", { rotate: 14, enter: "rise", delay: 0.2 }), shape("ticket", 555, 500, 130, 290, "#d8402b", { rotate: -14, enter: "rise", delay: 0.2 }), shape("flower", 310, 190, 460, 460, "#ffc93c", { enter: "zoom" }), shape("flower", 310, 190, 460, 460, "#ffc93c", { rotate: 36, enter: "zoom" }), dot(540, 420, 330, "#ffffff", { enter: "zoom", delay: 0.2 }), dot(540, 420, 294, "#f0563f", { enter: "zoom", delay: 0.25 }), star(540, 414, 210, "#ffffff", { enter: "zoom", delay: 0.5, loop: "pulse" })],
    over: () => [...scatter(7, { x: 40, y: 80, w: 220, h: 620 }, ["#ffc93c", "#ffffff", "#f0563f"], ["rect", "circle", "star"], [24, 46]), ...scatter(7, { x: 820, y: 80, w: 220, h: 620 }, ["#ffffff", "#f0563f", "#ffc93c"], ["star", "rect", "circle"], [24, 46])],
  },
  // Three prints that wait for photos.
  polaroid: {
    background: solid("#9cc7d8"), panel: solid("#ffffff"), heading: "#1f4a5e", ink: "#1f3a48", soft: "#2c5a70", title: "handwritten", body: "clean", accents: ["#ffffff", "#f6d65b", "#ef7f66", "#4f8fa8"],
    slot: { x: 120, y: 1130, w: 840, h: 740 }, headline: 130, letters: { bold: true },
    art: () => [dot(120, 170, 520, "#b3d6e3"), dot(980, 1020, 420, "#b3d6e3"), ...polaroid(320, 370, 480, -8, "#ffffff", "#f6d65b", 0.1), ...polaroid(770, 430, 440, 7, "#ffffff", "#ef7f66", 0.3), ...polaroid(530, 840, 440, -2, "#ffffff", "#f6d65b", 0.5)],
    over: () => [heart(930, 820, 110, "#ef7f66", { rotate: 14, enter: "zoom", delay: 0.8, loop: "pulse" }), star(140, 830, 100, "#f6d65b", { rotate: -12, enter: "zoom", delay: 0.9 })],
  },
  // One large photo in an arch.
  portrait: {
    background: solid("#e9d7f2"), panel: solid("#ffffff"), heading: "#5b2a7a", ink: "#3b2a4a", soft: "#7a3f8f", title: "elegant", body: "slender", accents: ["#5b2a7a", "#f2a65a", "#c79ad8", "#7fae8b"],
    slot: { x: 120, y: 1160, w: 840, h: 700 }, headline: 118,
    art: () => [dot(850, 260, 460, "#f2a65a", { enter: "zoom" }), shape("arch", 172, 102, 736, 1016, "#5b2a7a", { enter: "rise" }), { ...newPhoto({ x: 190, y: 120, w: 700, h: 980, asset: null, shape: "arch" }), enter: "rise" as const }],
    over: () => [...sprig({ x: 130, y: 1130 }, -80, 440, 5, "#7fae8b"), ...sprig({ x: 170, y: 1140 }, -48, 260, 3, "#5e9270"), ...flower(960, 1000, 190, "#c79ad8", "#5b2a7a", 12, 0.6), ...flower(890, 1110, 120, "#ffffff", "#f2a65a", -10, 0.8)],
  },
  // T-126, weddings only. Eucalyptus around a thin gold frame.
  greenery: {
    background: solid("#f3f1e7"), panel: solid("#fffefa"), heading: "#3d5a45", ink: "#36423a", soft: "#7a6230", title: "script", body: "slender", accents: ["#7f9f86", "#b8975a", "#a9bfa6", "#ffffff", "#56775f"],
    slot: { x: 210, y: 500, w: 660, h: 900 }, headline: 150,
    art: () => [shape("rect", 110, 170, 860, 1580, "#b8975a", { enter: "fade" }), shape("rect", 114, 174, 852, 1572, "#fffefa", { enter: "fade" })],
    over: () => [
      ...eucalyptus({ x: 20, y: 60 }, 14, 540, 4, ["#7f9f86", "#a9bfa6"], "#56775f"), ...eucalyptus({ x: 60, y: 20 }, 80, 540, 4, ["#a9bfa6", "#56775f"], "#56775f", 0.15),
      ...eucalyptus({ x: 1060, y: 1860 }, 194, 540, 4, ["#7f9f86", "#a9bfa6"], "#56775f"), ...eucalyptus({ x: 1020, y: 1900 }, 260, 540, 4, ["#a9bfa6", "#56775f"], "#56775f", 0.15),
      ...flower(130, 140, 210, "#ffffff", "#d9b45f", 10, 0.5), ...flower(290, 95, 130, "#f6e6da", "#b8975a", -15, 0.65), ...flower(950, 1780, 210, "#ffffff", "#d9b45f", -10, 0.5), ...flower(790, 1825, 130, "#f6e6da", "#b8975a", 20, 0.65),
    ],
  },
  // Batik kawung above and below, and the mountain of the shadow play.
  java: {
    background: solid("#3a1f12"), panel: solid("#faf0d9"), heading: "#7a3d14", ink: "#40261a", soft: "#85511f", title: "classic", body: "literary", accents: ["#c98f3c", "#5a3019", "#e8c98a", "#8c4a1d", "#f3e2b8"],
    slot: { x: 150, y: 710, w: 780, h: 880 }, headline: 136,
    art: () => [...kawung(108, "#c98f3c"), ...kawung(1812, "#c98f3c"), shape("rect", 0, 216, 1080, 1488, "#c98f3c", { enter: "fade" }), shape("rect", 0, 228, 1080, 1464, "#faf0d9", { enter: "fade" }), shape("rect", 44, 272, 992, 1376, "#c98f3c", { enter: "fade" }), shape("rect", 48, 276, 984, 1368, "#faf0d9", { enter: "fade" })],
    over: () => gunungan(540, 664, 366, { edge: "#c98f3c", fill: "#5a3019", tree: "#e8c98a" }),
  },
  // A rumah gadang under the edge of a songket.
  minang: {
    background: solid("#8c1220"), panel: solid("#fdf1d6"), heading: "#ffd772", ink: "#fff3dc", soft: "#f6cf9a", title: "elegant", body: "literary", accents: ["#e2ab3a", "#1d1210", "#f3cf73", "#b3202e", "#5d0a14"],
    slot: { x: 130, y: 260, w: 820, h: 900 }, headline: 140, letters: { effect: "gradient", color2: "#e8ae3c" },
    art: () => [...songket({ shoot: "#e2ab3a", diamond: "#f3cf73", line: "#1d1210" }), ...rumahGadang({ roof: "#1d1210", edge: "#e2ab3a", sky: "#8c1220", wall: "#b3202e", carving: "#5d0a14", ground: "#1d1210" })],
  },
  // The sun between the halves of a split gate, frangipani in the corners.
  bali: {
    background: solid("#fbe7c4"), panel: solid("#fffaf0"), heading: "#a03a1e", ink: "#4a2a20", soft: "#8f4a22", title: "script", body: "slender", accents: ["#b5512f", "#e9b04a", "#ffffff", "#7f3420", "#5f8a5a"],
    slot: { x: 150, y: 250, w: 780, h: 830 }, headline: 170,
    art: () => [dot(540, 1730, 720, "#f6b65a", { enter: "rise", duration: 1.6 }), dot(540, 1730, 540, "#ee8a3c", { enter: "rise", duration: 1.6 }), ...splitGate({ brick: "#b5512f", stone: "#e8cfa0", dark: "#7f3420" })],
    over: () => [
      ...[20, 62, 100].map((degrees, index) => leaf({ x: 20, y: 20 }, degrees, 300 - index * 20, index === 1 ? "#5f8a5a" : "#7fa673", { enter: "fade" })), ...[160, 118, 80].map((degrees, index) => leaf({ x: 1060, y: 20 }, degrees, 300 - index * 20, index === 1 ? "#5f8a5a" : "#7fa673", { enter: "fade" })),
      ...([[110, 110, 210, 0], [280, 70, 130, 25], [970, 110, 210, 15], [800, 70, 130, -20]] as const).flatMap(([x, y, size, turn], index) => frangipani(x, y, size, turn, 0.3 + index * 0.12, { petal: "#ffffff", glow: "#ffd35c", heart: "#ee8a3c" })),
    ],
  },
  // A white niche among eight-pointed stars, with a lamp hanging in it.
  nikah: {
    background: solid("#a9bba4"), panel: solid("#fffdf6"), heading: "#3f5f4c", ink: "#37463d", soft: "#7a622a", title: "elegant", body: "literary", accents: ["#c4a04f", "#93a98e", "#e4d3a2", "#3f5f4c"],
    slot: { x: 210, y: 660, w: 660, h: 940 }, headline: 130,
    art: () => [
      ...([[90, 90], [360, 90], [720, 90], [990, 90], [90, 360], [990, 360], [90, 1830], [360, 1830], [720, 1830], [990, 1830]] as const).flatMap(([x, y]) => eightPoint(x, y, 150, "#93a98e", "#c4d1bf")),
      shape("arch", 96, 150, 888, 1610, "#c4a04f", { enter: "rise" }), shape("arch", 106, 160, 868, 1590, "#fffdf6", { enter: "rise" }), shape("arch", 136, 190, 808, 1530, "#c4a04f", { enter: "rise" }), shape("arch", 140, 194, 800, 1522, "#fffdf6", { enter: "rise" }),
    ],
    over: () => [
      shape("rect", 538, 194, 4, 130, "#c4a04f", { enter: "fade", delay: 0.4 }), dot(540, 324, 30, "#c4a04f", { enter: "zoom", delay: 0.4 }), centered("triangle", 540, 372, 130, 80, "#c4a04f", { enter: "zoom", delay: 0.4 }),
      centered("hexagon", 540, 480, 170, 170, "#c4a04f", { enter: "zoom", delay: 0.4 }), centered("hexagon", 540, 480, 138, 138, "#fff0b8", { enter: "zoom", delay: 0.5 }), star(540, 480, 78, "#c4a04f", { enter: "zoom", delay: 0.7, loop: "pulse" }), shape("rounded", 490, 562, 100, 20, "#c4a04f", { enter: "zoom", delay: 0.4 }), dot(540, 604, 22, "#c4a04f", { enter: "zoom", delay: 0.4 }),
    ],
  },
  // One arch for each of the two, side by side.
  couple: {
    background: solid("#efd9cb"), panel: solid("#fffaf5"), heading: "#8a3f2c", ink: "#49302a", soft: "#8a4b37", title: "script", body: "slender", accents: ["#b5654a", "#d99a7c", "#8f9b74", "#ffffff", "#e7b98f"],
    slot: { x: 140, y: 970, w: 800, h: 800 }, headline: 160,
    art: () => [
      shape("rounded", 50, 560, 980, 1290, "#fffaf5", { enter: "rise" }),
      ...[90, 560].flatMap((x, index) => [shape("arch", x, 110, 430, 750, "#b5654a", { enter: "rise", delay: index * 0.2 }), { ...newPhoto({ x: x + 14, y: 124, w: 402, h: 722, asset: null, shape: "arch" }), enter: "rise" as const, delay: index * 0.2 }]),
    ],
    over: () => [...sprig({ x: 540, y: 850 }, 200, 300, 4, "#8f9b74", { enter: "fade" }), ...sprig({ x: 540, y: 850 }, -20, 300, 4, "#8f9b74", { enter: "fade" }), ...flower(540, 840, 170, "#e7a58c", "#fff0d6", 0, 0.5), ...flower(425, 870, 110, "#ffffff", "#d99a7c", 20, 0.65), ...flower(655, 870, 110, "#ffffff", "#d99a7c", -20, 0.65)],
  },
  ...MOMENT_LOOKS,
  ...COUNTRY_LOOKS,
};

/** Drawn for two people who marry, so only their pages are offered them. */
const WEDDINGS: readonly Sample[] = ["greenery", "java", "minang", "bali", "nikah", "couple"];
const SAMPLES_OF: Record<string, readonly Sample[]> = {
  wedding: [...WEDDINGS, "elegant", "blossom", "portrait", "night", "love"],
  birthday: ["balloons", "party", "sadu", "polaroid", "sunny"],
  aqiqah: ["cradle", "lamb", "sadu", "sunny", "blossom", "night"],
  khitanan: ["sunny", "night", "elegant"],
  syukuran: ["thanks", "elegant"],
  graduation: ["caps", "laurel", "varsity", "sadu", "congrats", "portrait"],
  gathering: ["sunny", "party"],
  anniversary: ["love", "polaroid", "elegant"],
  engagement: ["rings", "mehndi", "blossom", "elegant", "love", ...WEDDINGS],
  baby_shower: ["cradle", "lamb", "sunny", "polaroid", "blossom"],
  housewarming: ["thanks", "sunny", "polaroid"],
  eid_fitr: ["eid", "ketupat", "fanous", "zellige", "truckart", "mehndi", "najd"],
  christmas: ["christmas", "wreath", "village", "bethlehem", "cedar", "kampung", "parol"],
  lunar_new_year: ["lunar", "plum", "angpao", "tet", "seollal", "shophouse"],
  new_year: ["fireworks", "night"],
  thank_you: ["thanks", "meadow", "teacup", "airmail", "blossom", "polaroid"],
  congratulations: ["congrats", "caps", "laurel", "varsity", "party"],
  birthday_card: ["party", "balloons", "polaroid", "sunny"],
  valentine: ["love", "portrait"],
  mothers_day: ["blossom", "meadow", "teacup", "portrait", "thanks"],
};
/** Belongs to one moment, so other pages are not offered it. */
export const OF_ONE_MOMENT: readonly Sample[] = ["christmas", "wreath", "village", "bethlehem", "eid", "ketupat", "fanous", "zellige", "lunar", "plum", "angpao", "caps", "laurel", "cradle", "lamb", "rings", "truckart", "mehndi", "najd", "sadu", "cedar", "kampung", "parol", "tet", "seollal", "shophouse", "varsity"];
/** T-131: what is at home where a language is spoken comes first there. */
const AT_HOME: Partial<Record<Locale, readonly Sample[]>> = { ar: ["cedar", "najd", "sadu", "fanous", "zellige"], ms: ["kampung", "ketupat", "shophouse"], hi: ["mehndi", "truckart"], ko: ["seollal"], en: ["truckart", "mehndi", "varsity", "teacup", "tet"], zh: ["shophouse"], id: ["ketupat"] };
export const ownSamplesIn = (occasion: string, locale: Locale): readonly Sample[] => ownSamples(occasion).toSorted((a, b) => Number(AT_HOME[locale]?.includes(b) ?? false) - Number(AT_HOME[locale]?.includes(a) ?? false));
/** The ones made for this occasion, the best first. */
export const ownSamples = (occasion: string): readonly Sample[] => SAMPLES_OF[occasion] ?? [];
/** The ones made for this occasion first. */
export function samplesFor(occasion: string): Sample[] {
  const own = ownSamples(occasion);
  return [...own, ...SAMPLES.filter((sample) => !own.includes(sample) && !OF_ONE_MOMENT.includes(sample) && !WEDDINGS.includes(sample))];
}


/** The largest letters with which the words fill no more than this much of the width and height. */
export function largest(text: string, font: DesignFont, w: number, h: number, leading: number, from: number, to: number): { size: number; height: number } {
  const lines = (size: number, wide = w) => roomFor(text, wide / widthOf(font), size);
  const sizes = Array.from({ length: Math.floor((from - to) / 2) + 1 }, (_, index) => from - index * 2).filter((size) => lines(size) * size * leading <= h);
  // Rather a little smaller than a line more or less than counted: that would leave a gap.
  const size = sizes.find((each) => lines(each) === lines(each, w * 1.14)) ?? sizes[0] ?? to;
  return { size, height: lines(size) * size * leading };
}

const FACTS = [DATE_TOKEN, TIME_TOKEN, PLACE_TOKEN].join("\n");
/** Room for the real words, which are filled in later. */
export const roomOf = (text: string) => fillText({ text, noGuest: "" }, usualNames({ guest: "", sender: "", event: { date: "", time: "", place: "", title: "", address: "", startsAt: null, units: [] } }));

/** Two full names do not go on one line in letters fit for a title. */
export const NAME_LINES = 2;
export function namesIn(h: number, leading: number, most: number, lines = NAME_LINES): { size: number; height: number } {
  const size = Math.min(most, Math.floor(h / lines / leading));
  return { size, height: size * lines * leading };
}

export function sampleDesign(sample: Sample, { title, message, dear, you, locale, invite }: SampleWords): Design {
  const look = LOOKS[sample];
  const { slot } = look;
  const words = invite ? FACTS : message.slice(0, MAX_TEXT);
  const [titleFont, bodyFont] = [defaultFont(locale, look.title), defaultFont(locale, look.body)];
  const line = 1.2;
  // Joined and hand-drawn letters reach further up and down than others.
  const leading = titleFont === "brush" || titleFont === "arabic" ? 1.45 : titleFont === "tall" ? 1 : 1.12;
  const [greetingSize, senderSize] = [46, 58];
  const isNamed = invite !== undefined && invite.people !== "" && title.includes(invite.people);
  // An invitation has more on it, so it stands closer together.
  const gap = invite ? Math.min(40, slot.h * 0.038) : Math.min(54, slot.h * 0.055);
  const over = invite && !isNamed ? largest(title, bodyFont, slot.w, 66, line, 54, 30) : null;
  const heading = invite && !isNamed ? PEOPLE_TOKEN : title;
  const headline = heading === PEOPLE_TOKEN ? namesIn(slot.h * 0.32, leading, look.headline) : largest(roomOf(heading), titleFont, slot.w, slot.h * (invite ? 0.32 : 0.42), leading, look.headline, 56);
  const button = invite?.button ? { height: 104, width: Math.min(560, slot.w * 0.66) } : null;
  // Without a button an invitation has nothing below the place.
  const last = invite ? (look.buttonY ? 0 : (button?.height ?? 0)) : senderSize * line;
  const rows = [greetingSize * line, headline.height, ...(over ? [over.height] : []), ...(last ? [last] : [])];
  const taken = rows.reduce((sum, height) => sum + height, 0) + rows.length * gap;
  const body = largest(roomOf(words), bodyFont, slot.w, slot.h - taken, 1.4, bodyFont === "slender" ? 62 : slot.w > 700 ? 54 : 50, 28);
  // What is left over goes between the lines, as far as they still belong together.
  const loose = invite ? Math.min(44, Math.max(0, slot.h - taken - body.height) / (rows.length + 1)) : 0;
  let y = slot.y + Math.max(0, (slot.h - taken - body.height - loose * rows.length) / 2);
  const place = <T extends DesignElement>(height: number, make: (y: number) => T): T => {
    const element = make(y);
    y += height + gap + loose;
    return element;
  };
  const text = (height: number, at: Partial<TextElement> & { text: string }) => place(height, (y) => newText({ x: slot.x, w: slot.w, y, h: Math.round(height), font: bodyFont, color: look.ink, align: slot.align ?? "center", ...at }));
  const bold = (font: DesignFont, letters = look.letters) => ({ ...letters, bold: (letters?.bold ?? false) && DESIGN_FONTS[font].bold });
  const onButton = readableOn(look.heading, [firstOf(look.panel), look.ink]);
  const elements: DesignElement[] = [
    ...look.art(),
    text(greetingSize * line, { text: `${dear} ${GUEST_TOKEN}`.trim(), noGuest: you, size: greetingSize, color: look.soft, enter: "fade", delay: 0.5 }),
    ...(over ? [text(over.height, { text: title, size: over.size, enter: "fade", delay: 0.7 })] : []),
    text(headline.height, { text: heading, ...(heading === PEOPLE_TOKEN ? { lines: NAME_LINES } : {}), size: headline.size, font: titleFont, color: look.heading, leading, enter: "letters", delay: 0.8, ...bold(titleFont) }),
    ...(words ? [text(body.height, { text: words, size: body.size, leading: 1.4, enter: "rise", delay: 1.6 })] : []),
    ...(invite ? [] : [text(senderSize * line, { text: SENDER_TOKEN, size: senderSize, font: titleFont, color: look.heading, enter: "fade", delay: 2.2, bold: bold(titleFont).bold })]),
    ...(look.over?.() ?? []),
  ];
  // Above all else, so nothing drawn covers it.
  const action = invite?.button;
  if (action && button)
    elements.push(place(button.height, (y) => newButton({ ...action, x: slot.x + (slot.w - button.width) / 2, y: look.buttonY ?? y, w: button.width, h: button.height, font: bodyFont, size: 42, bold: DESIGN_FONTS[bodyFont].bold, color: look.buttonY ? readableOn(firstOf(look.panel), [look.heading, look.ink]) : onButton, paint: solid(look.buttonY ? firstOf(look.panel) : look.heading), enter: "rise", delay: 2.2 })));
  return { version: 1, size: "tall", background: look.background, weather: look.weather ?? "none", elements };
}

/** T-130: a card with an outside and an inside: the front without the message, then the message on plain paper. */
export function coupleOf(sample: Sample, words: SampleWords): [Design, Design] {
  const { panel, ink, heading, accents, title, body } = LOOKS[sample];
  const ground = firstOf(panel);
  const [titleFont, bodyFont] = [defaultFont(words.locale, title), defaultFont(words.locale, body)];
  const message = largest(words.message.slice(0, MAX_TEXT), bodyFont, 800, 1000, 1.45, 72, 32);
  const top = Math.round((1920 - message.height - 200) / 2);
  const line = accents.find((color) => contrast(ground, color) >= 1.5) ?? heading;
  const elements: DesignElement[] = [
    ...[60, 1850].map((y) => shape("rect", 60, y, 960, 6, line, { enter: "fade" })),
    ...[60, 1014].map((x) => shape("rect", x, 60, 6, 1796, line, { enter: "fade" })),
    newText({ x: 140, y: top, w: 800, h: Math.round(message.height), text: words.message.slice(0, MAX_TEXT), size: message.size, leading: 1.45, font: bodyFont, color: readableOn(ground, [ink, heading]), align: "center", enter: "rise", delay: 0.4 }),
    newText({ x: 140, y: top + Math.round(message.height) + 80, w: 800, h: 120, text: SENDER_TOKEN, size: 76, font: titleFont, color: readableOn(ground, [heading, ink]), align: "center", enter: "fade", delay: 1 }),
  ];
  const front = sampleDesign(sample, { ...words, message: "" });
  // The name is under the message, inside.
  return [{ ...front, elements: front.elements.filter((element) => element.type !== "text" || element.text !== SENDER_TOKEN) }, { version: 1, size: "tall", background: panel, weather: "none", elements }];
}

export const blankDesign = (): Design => ({ version: 1, size: "tall", background: solid("#ffffff"), weather: "none", elements: [] });

/** What a button for the style of a sample shows. */
export const styleOf = (sample: Sample, locale: string) => ({ font: defaultFont(locale, LOOKS[sample].title), background: LOOKS[sample].background, panel: LOOKS[sample].panel, heading: LOOKS[sample].accents.find((color) => contrast(color, firstOf(LOOKS[sample].panel)) >= 1.5) ?? LOOKS[sample].heading });

const READABLE = 4.5;
/** Two colors this close, over red, green and blue together, are nearly one. */
const QUIET = 72;
const apart = (a: string, b: string) => [1, 3, 5].reduce((sum, at) => sum + Math.abs(Number.parseInt(a.slice(at, at + 2), 16) - Number.parseInt(b.slice(at, at + 2), 16)), 0);
const holds = (over: DesignElement, under: DesignElement) => {
  const [a, b] = [outline(over), outline(under)];
  return a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;
};

/** The colors and letters of a sample on what is already there; nothing moves. */
export function restyle(design: Design, sample: Sample, locale: string): Design {
  const look = LOOKS[sample];
  const texts = design.elements.filter((element) => element.type === "text");
  const biggest = Math.max(...texts.map(({ size }) => size));
  const panel = design.elements.findLast((element) => element.type === "shape" && element.opacity > 0.8 && element.rotate % 180 === 0 && texts.some((text) => holds(element, text)));
  const ground = firstOf(design.background);
  // Parts that had one color keep one color between them.
  const swapped = new Map<string, string>([[ground, firstOf(look.background)]]);
  if (panel?.type === "shape") swapped.set(firstOf(panel.paint), firstOf(look.panel));
  const swap = (color: string) => {
    // What hardly stood out from the background stays that quiet.
    const known = swapped.get(color) ?? (apart(color, ground) < QUIET ? mix(firstOf(look.background), look.accents[0], 0.18) : undefined) ?? look.accents[(swapped.size - 1) % look.accents.length] ?? look.heading;
    swapped.set(color, known);
    return known;
  };
  const painted: Design = {
    ...design,
    background: look.background,
    elements: design.elements.map((element) => {
      if (element.type === "shape") return { ...element, paint: element === panel ? look.panel : solid(swap(firstOf(element.paint))) };
      if (element.type === "draw") return { ...element, color: swap(element.color) };
      if (element.type === "button" || element.type === "countdown") {
        const font = defaultFont(locale, look.body);
        const letters = { font, bold: element.bold && DESIGN_FONTS[font].bold };
        if (element.type === "button") return { ...element, ...letters, paint: solid(look.heading), color: readableOn(look.heading, [firstOf(look.panel), look.ink]) };
        const ground = firstOf(look.panel);
        return { ...element, ...letters, paint: element.paint && solid(ground), color: element.paint ? readableOn(ground, [look.heading, look.ink]) : look.heading };
      }
      if (element.type !== "text") return element;
      const isTitle = element.size === biggest;
      const font = defaultFont(locale, isTitle ? look.title : look.body);
      return { ...element, font, size: Math.max(28, Math.round(element.size * Math.min(1, widthOf(element.font) / widthOf(font)))), bold: element.bold && DESIGN_FONTS[font].bold, color: isTitle ? look.heading : look.ink, effect: isTitle ? (look.letters?.effect ?? "none") : element.effect };
    }),
  };
  // Letters may now lie on a color they were not chosen for.
  const elements = painted.elements.map((element) => {
    if (element.type !== "text" && !(element.type === "countdown" && !element.paint)) return element;
    // Lying across a drawing, letters are held against the background.
    const under = behind(painted, element) ?? (painted.background.type === "solid" ? [painted.background.color] : [painted.background.from, painted.background.to]);
    const clear = (color: string) => under.every((each) => contrast(each, color) >= READABLE);
    if (element.type === "text" && element.effect === "gold" && !under.every((each) => contrast(each, "#b07d1c") >= 3)) return { ...element, effect: "none" as const, color: [look.heading, look.ink, "#ffffff", "#111111"].find(clear) ?? element.color };
    return { ...element, color: [element.color, look.ink, look.heading, "#ffffff", "#111111"].find(clear) ?? element.color };
  });
  return { ...painted, elements };
}
