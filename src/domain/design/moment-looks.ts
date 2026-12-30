import { centered, dot, flower, heart, leaf, scatter, shape, sprig, star } from "./art";
import { angpaoCloud, arc, balloon, butterfly, cap, cloud, coin, dome, fanous, gift, grouped, guidingStar, ketupat, laurel, minaret, plumBranch, rings, sheep, snowHouse, stalk, wreath } from "./moment-art";
import type { Sample } from "./sample-names";
import type { Look } from "./samples";
import { eightPoint } from "./wedding-art";

const solid = (color: string) => ({ type: "solid" as const, color });
const BALLOONS = [[150, 330, 230, "#e8506a", 0.1], [385, 220, 200, "#f6b83c", 0.25], [640, 250, 220, "#5b6fd6", 0.35], [900, 310, 240, "#36a894", 0.2], [80, 640, 170, "#f6b83c", 0.45], [1000, 650, 180, "#e8506a", 0.5]] as const;
const MEADOW = [[90, 420, 170, "#e8697c", "#ffd66b"], [235, 560, 150, "#f3b23d", "#8a4a1d"], [370, 360, 190, "#7f8fd8", "#ffe7a3"], [520, 520, 170, "#e8697c", "#ffd66b"], [665, 390, 150, "#ffffff", "#f3b23d"], [800, 580, 190, "#c77fc4", "#ffe7a3"], [960, 430, 170, "#f3b23d", "#8a4a1d"]] as const;

/** T-129: more designs for what people look for most: feasts, thanks, graduations and new babies. */
export const MOMENT_LOOKS = {
  // Rice pouches of woven palm leaf over a green village.
  ketupat: {
    background: solid("#fbf1d3"), panel: solid("#fffaf0"), heading: "#1f6b45", ink: "#2f3f2c", soft: "#85611a", title: "brush", body: "round", accents: ["#2f8a55", "#d9a63a", "#9fcf6b", "#17563a"],
    slot: { x: 130, y: 680, w: 820, h: 740 }, headline: 150,
    art: () => [
      ...([[110, 60, 130, 0.35], [320, 210, 170, 0.2], [560, 90, 210, 0.05], [790, 240, 160, 0.25], [975, 70, 130, 0.4]] as const).flatMap(([x, drop, size, delay]) => ketupat(x, drop, size, { string: "#d9a63a", dark: "#2f8a55", light: "#a9d672" }, delay)),
      shape("wave", -140, 1600, 1360, 480, "#a9d672", { enter: "rise" }),
    ],
    over: () => [...dome(540, 1800, 260, 240, "#17563a", "#d9a63a"), ...minaret(360, 1800, 260, "#17563a", "#d9a63a"), ...minaret(720, 1800, 260, "#17563a", "#d9a63a"), shape("wave", -330, 1720, 1500, 380, "#2f8a55", { enter: "rise", delay: 0.2 })],
  },
  // Lanterns and a thin moon in a violet night.
  fanous: {
    background: solid("#261650"), panel: solid("#33206a"), heading: "#ffd98a", ink: "#f6efff", soft: "#d9c6f7", title: "elegant", body: "literary", accents: ["#e0a63f", "#5a3d9e", "#ffe9b0", "#170c36"],
    slot: { x: 150, y: 780, w: 780, h: 690 }, headline: 150, letters: { effect: "gradient", color2: "#e9ab45" },
    art: () => [
      dot(540, 450, 620, "#33206a", { enter: "zoom" }), dot(540, 450, 420, "#ffd98a", { enter: "zoom", delay: 0.2 }), dot(610, 410, 360, "#33206a", { enter: "zoom", delay: 0.2 }), star(640, 420, 110, "#ffe9b0", { enter: "zoom", delay: 0.6, loop: "pulse" }),
      ...scatter(8, { x: 40, y: 40, w: 1000, h: 640 }, ["#ffe9b0", "#ffffff"], ["star", "circle"], [10, 26], "pulse"),
    ],
    over: () => [
      ...fanous(150, 250, 230, { metal: "#e0a63f", glow: "#fff3c4", glass: "#e8506a" }, 0.1), ...fanous(925, 170, 230, { metal: "#e0a63f", glow: "#fff3c4", glass: "#36b3a8" }, 0.25),
      shape("wave", -140, 1620, 1360, 460, "#452b86", { enter: "rise" }), ...dome(250, 1840, 230, 220, "#170c36", "#e0a63f"), ...minaret(420, 1840, 220, "#170c36", "#e0a63f"), shape("wave", -330, 1750, 1500, 360, "#170c36", { enter: "rise", delay: 0.2 }),
    ],
  },
  // A sheet of paper on a wall of star tiles.
  zellige: {
    background: solid("#0f6b73"), panel: solid("#fff7e6"), heading: "#0c5560", ink: "#23434a", soft: "#a04a1c", title: "roman", body: "slender", accents: ["#e08a4f", "#0b4f57", "#f2c66d", "#2f97a0"],
    slot: { x: 210, y: 560, w: 660, h: 900 }, headline: 104, letters: { bold: true },
    art: () => [
      ...[90, 270, 450, 630, 810, 990].flatMap((x) => [90, 1830].flatMap((y) => eightPoint(x, y, 118, "#e08a4f", "#fff7e6"))),
      ...[330, 640, 960, 1280, 1590].flatMap((y) => [60, 1020].flatMap((x) => [centered("rect", x, y, 84, 84, "#2f97a0", { rotate: 45, enter: "fade" }), dot(x, y, 40, "#f2c66d", { enter: "fade" })])),
      shape("arch", 130, 210, 820, 1500, "#f2c66d", { enter: "rise" }), shape("arch", 142, 222, 796, 1476, "#fff7e6", { enter: "rise" }),
    ],
    over: () => [dot(540, 420, 170, "#e08a4f", { enter: "zoom", delay: 0.4 }), dot(572, 402, 142, "#fff7e6", { enter: "zoom", delay: 0.4 }), star(592, 412, 54, "#0f6b73", { enter: "zoom", delay: 0.7, loop: "pulse" })],
  },
  // Plum blossom before a red sun.
  plum: {
    background: solid("#fdf5e8"), panel: solid("#ffffff"), heading: "#b3161f", ink: "#47231c", soft: "#8a3b22", title: "classic", body: "literary", accents: ["#d3222f", "#f29aa8", "#e2ae48", "#5a3426"], weather: "petals",
    slot: { x: 130, y: 860, w: 820, h: 700 }, headline: 150,
    art: () => [dot(690, 420, 620, "#d3222f", { enter: "rise", duration: 1.4 })],
    over: () => [
      ...plumBranch([{ x: -20, y: 700 }, { x: 210, y: 560 }, { x: 420, y: 520 }, { x: 640, y: 380 }, { x: 840, y: 340 }], { bark: "#5a3426", petals: ["#ffd9df", "#f29aa8"], heart: "#e2ae48" }, [[150, 560, 130], [300, 480, 170], [395, 600, 110], [520, 400, 150], [650, 300, 180], [760, 420, 120], [880, 300, 140], [230, 660, 38], [600, 500, 40], [950, 370, 36]]),
      ...plumBranch([{ x: 420, y: 520 }, { x: 440, y: 330 }, { x: 390, y: 180 }], { bark: "#5a3426", petals: ["#f29aa8", "#ffd9df"], heart: "#e2ae48" }, [[455, 270, 130], [380, 150, 110]]),
      shape("wave", -140, 1640, 1360, 460, "#e2ae48", { enter: "rise" }), shape("wave", -330, 1720, 1500, 380, "#d3222f", { enter: "rise", delay: 0.15 }), ...coin(170, 1840, 90, "#f4cd6e", "#b9801f", "#d3222f", 0.6), ...coin(910, 1850, 70, "#f4cd6e", "#b9801f", "#d3222f", 0.7),
    ],
  },
  // A red envelope closed with a coin.
  angpao: {
    background: solid("#f3c35a"), panel: solid("#c2161f"), heading: "#ffe39a", ink: "#fff3d6", soft: "#ffd9a0", title: "classic", body: "literary", accents: ["#8f0d17", "#f7d47c", "#c98a22", "#fff3d6"],
    slot: { x: 190, y: 850, w: 700, h: 800 }, headline: 140,
    art: () => [
      ...[0, 1, 2, 3].flatMap((row) => [30, 1050].map((x) => dot(x, 300 + row * 440, 220, "#eab344"))),
      shape("rounded", 104, 154, 884, 1640, "#a3741a", { opacity: 0.35 }), shape("rect", 110, 140, 860, 1640, "#c2161f", { enter: "rise" }),
      centered("triangle", 540, 385, 860, 490, "#a51019", { rotate: 180, enter: "rise" }),
      shape("rect", 142, 172, 796, 4, "#f7d47c", { enter: "fade" }), shape("rect", 142, 1744, 796, 4, "#f7d47c", { enter: "fade" }), shape("rect", 142, 172, 4, 1576, "#f7d47c", { enter: "fade" }), shape("rect", 934, 172, 4, 1576, "#f7d47c", { enter: "fade" }),
    ],
    over: () => [...coin(540, 620, 270, "#f7d47c", "#c98a22", "#c2161f", 0.4), ...angpaoCloud(270, 1700, 150, "#f7d47c"), ...angpaoCloud(810, 1700, 150, "#f7d47c"), ...coin(80, 1790, 130, "#f7d47c", "#c98a22", "#f3c35a", 0.6), ...coin(1000, 110, 120, "#f7d47c", "#c98a22", "#f3c35a", 0.7), ...coin(75, 110, 90, "#f7d47c", "#c98a22", "#f3c35a", 0.8)],
  },
  // A green ring with berries on plain paper.
  wreath: {
    background: solid("#f8f2e7"), panel: solid("#ffffff"), heading: "#a11f2d", ink: "#2e4035", soft: "#7a5a26", title: "script", body: "slender", accents: ["#2f6b4a", "#c8283a", "#6f9b72", "#e2ae48"], weather: "snow",
    slot: { x: 235, y: 610, w: 610, h: 660 }, headline: 140,
    art: () => wreath(540, 930, 455, { leaves: ["#2f6b4a", "#4f8a63", "#1f5238"], berry: "#c8283a", bow: "#c8283a", knot: "#8f1a28" }),
    over: () => [...scatter(6, { x: 70, y: 60, w: 940, h: 260 }, ["#e2ae48", "#c9d8c6"], ["star", "circle"], [22, 44], "pulse"), ...sprig({ x: 540, y: 1720 }, 186, 330, 3, "#4f8a63", { enter: "fade" }), ...sprig({ x: 540, y: 1720 }, -6, 330, 3, "#4f8a63", { enter: "fade" }), dot(520, 1710, 44, "#c8283a", { enter: "zoom" }), dot(562, 1728, 38, "#c8283a", { enter: "zoom" })],
  },
  // Lit windows under a white hill.
  village: {
    background: solid("#17284f"), panel: solid("#203763"), heading: "#ffe2a0", ink: "#eef4ff", soft: "#bfd2f2", title: "dancing", body: "round", accents: ["#e8c15e", "#34508a", "#ffffff", "#8f3340"], weather: "snow",
    slot: { x: 120, y: 330, w: 840, h: 820 }, headline: 160, letters: { bold: true },
    art: () => [dot(850, 210, 190, "#fdf0c8", { enter: "rise", duration: 1.4 }), ...scatter(9, { x: 40, y: 50, w: 700, h: 260 }, ["#ffffff", "#ffe2a0"], ["circle", "star", "circle"], [8, 24], "pulse"), shape("wave", -330, 1300, 1500, 700, "#34508a", { enter: "rise" }), shape("wave", -140, 1430, 1360, 620, "#a9c1e6", { enter: "rise", delay: 0.1 })],
    over: () => [
      ...snowHouse(210, 1660, 240, 180, { wall: "#8f3340", roof: "#5c1f2b", snow: "#ffffff", light: "#ffd670" }, 0.2), ...snowHouse(500, 1610, 200, 190, { wall: "#c98a4b", roof: "#7a4a24", snow: "#ffffff", light: "#ffd670" }, 0.3), ...snowHouse(800, 1690, 270, 200, { wall: "#3f6f78", roof: "#234650", snow: "#ffffff", light: "#ffd670" }, 0.4),
      shape("wave", -330, 1640, 1500, 460, "#ffffff", { enter: "rise", delay: 0.2 }),
    ],
  },
  // The star over a small town between the dunes.
  bethlehem: {
    background: solid("#1b2658"), panel: solid("#24306a"), heading: "#ffe7ae", ink: "#f1f3ff", soft: "#c9d0f3", title: "elegant", body: "literary", accents: ["#f3cf73", "#3d4a94", "#d59a5c", "#0f1638"],
    slot: { x: 140, y: 740, w: 800, h: 660 }, headline: 140,
    art: () => [...scatter(14, { x: 40, y: 40, w: 1000, h: 640 }, ["#ffffff", "#f3cf73"], ["circle", "circle", "star"], [7, 20], "pulse"), ...guidingStar(540, 330, 230, "#ffe7ae", "#f3cf73")],
    over: () => [
      shape("wave", -140, 1540, 1360, 540, "#8d6480", { enter: "rise" }),
      ...([[390, 110, 170], [500, 130, 230], [640, 120, 190], [745, 90, 140]] as const).flatMap(([x, w, h], index) => [shape("rect", x - w / 2, 1720 - h, w, h, index % 2 ? "#f0d3a2" : "#dfb987", { enter: "rise", delay: 0.2 }), shape("arch", x - 15, 1720 - h + 34, 30, 46, "#5c3b52", { enter: "rise", delay: 0.2 })]), dot(500, 1490, 100, "#f0d3a2", { enter: "rise", delay: 0.2 }),
      ...([[170, 1760, 300], [930, 1740, 260]] as const).flatMap(([x, y, h]) => [shape("rounded", x - 9, y - h, 18, h, "#4a2c3c", { enter: "rise", delay: 0.3 }), ...[-160, -125, -90, -55, -20].map((degrees) => leaf({ x, y: y - h }, degrees, 130, "#3f6a58", { enter: "fade", delay: 0.6 }))]),
      shape("wave", -330, 1660, 1500, 440, "#d59a5c", { enter: "rise", delay: 0.15 }), shape("wave", -40, 1780, 1300, 340, "#b97a42", { enter: "rise", delay: 0.25 }),
    ],
  },
  // Wild flowers as tall as the grass.
  meadow: {
    background: solid("#fdf4dc"), panel: solid("#fffdf6"), heading: "#a8385a", ink: "#3d4632", soft: "#6b5b1f", title: "dancing", body: "round", accents: ["#e8697c", "#5f9a63", "#f3b23d", "#7f8fd8", "#c77fc4"],
    slot: { x: 130, y: 210, w: 820, h: 900 }, headline: 190, letters: { bold: true },
    art: () => [shape("wave", -140, 1560, 1360, 520, "#cfe3a8", { enter: "rise" })],
    over: () => [...MEADOW.flatMap(([x, h, size, petals, middle], index) => stalk(x, 1860, h, size, petals, middle, index % 2 ? "#5f9a63" : "#3f7a4c", index * 0.08)), shape("wave", -330, 1780, 1500, 320, "#5f9a63", { enter: "rise" }), ...butterfly(170, 150, 120, "#7f8fd8", "#3d4632", 18, 0.8), ...butterfly(905, 1180, 96, "#f3b23d", "#3d4632", -20, 1)],
  },
  // A letter with a striped edge, a stamp and a postmark.
  airmail: {
    background: solid("#f4ead8"), panel: solid("#fffdf7"), heading: "#24477f", ink: "#2c3442", soft: "#a83246", title: "handwritten", body: "literary", accents: ["#c93a4b", "#2f5fa8", "#8fb7dd", "#f0b64a"],
    slot: { x: 150, y: 680, w: 780, h: 920 }, headline: 220, letters: { bold: true },
    art: () => [...Array.from({ length: 14 }, (_, index) => centered("rect", 540, 960 + (index - 6.5) * 226, 3000, 78, index % 2 ? "#2f5fa8" : "#c93a4b", { rotate: -45, enter: "none" })), shape("rect", 56, 56, 968, 1808, "#fffdf7", { enter: "none" })],
    over: () => [
      ...Array.from({ length: 6 }, (_, index) => [0, 1].map((edge) => dot(690 + edge * 260, 156 + index * 60, 26, "#d8cdb8", { enter: "zoom" }))).flat(), shape("rect", 690, 130, 260, 350, "#ffffff", { enter: "zoom" }), shape("rect", 712, 152, 216, 306, "#8fb7dd", { enter: "zoom" }), ...stalk(820, 440, 170, 150, "#c93a4b", "#f0b64a", "#3f7a4c", 0.4),
      arc(560, 330, 130, 0, 360, 6, "#7b8496", { delay: 0.6 }), arc(560, 330, 96, 0, 360, 4, "#7b8496", { delay: 0.6 }), ...[-34, 0, 34].map((aside) => shape("wave", 440, 316 + aside, 420, 16, "#7b8496", { opacity: 0.55, enter: "fade", delay: 0.7 })),
      heart(230, 330, 130, "#c93a4b", { rotate: -14, enter: "zoom", delay: 0.8, loop: "pulse" }), ...sprig({ x: 540, y: 1740 }, 184, 260, 4, "#8fb7dd", { enter: "fade" }), ...sprig({ x: 540, y: 1740 }, -4, 260, 4, "#8fb7dd", { enter: "fade" }), heart(540, 1742, 60, "#c93a4b", { enter: "zoom" }),
    ],
  },
  // Caps thrown into a yellow sky.
  caps: {
    background: solid("#ffd35e"), panel: solid("#fff6da"), heading: "#1e2d5c", ink: "#26304f", soft: "#7a3b12", title: "tall", body: "clean", accents: ["#1e2d5c", "#e4573d", "#ffffff", "#2f8f8a"], weather: "confetti",
    slot: { x: 130, y: 720, w: 820, h: 860 }, headline: 220, isCover: true,
    art: () => [centered("circle", 540, 60, 1500, 1100, "#ffe08a", { enter: "fade" }), ...([[540, 330, 360, -8, 0.1], [200, 210, 230, -22, 0.25], [880, 230, 240, 18, 0.2], [180, 530, 200, 14, 0.4], [900, 550, 210, -14, 0.35]] as const).flatMap(([x, y, size, turn, delay]) => cap(x, y, size, turn, { board: "#1e2d5c", under: "#33468a", tassel: "#e4573d" }, delay))],
    over: () => [
      ...grouped(...([[1850, 760, "#e4573d", "#ffffff"], [1766, 640, "#2f8f8a", "#ffe08a"], [1682, 700, "#1e2d5c", "#ffd35e"]] as const).flatMap(([y, w, cover, band], index) => [shape("rounded", 540 - w / 2 + (index % 2 ? 30 : 0), y - 6, w, 80, cover, { enter: "rise", delay: 0.2 }), shape("rect", 540 - w / 2 + (index % 2 ? 30 : 0) + 70, y - 6, 26, 80, band, { enter: "rise", delay: 0.2 })])),
    ],
  },
  // Gold laurel around a cap, on navy.
  laurel: {
    background: solid("#14213f"), panel: solid("#1b2c54"), heading: "#ffe1a1", ink: "#eef2fb", soft: "#c3cfe8", title: "elegant", body: "slender", accents: ["#d9a441", "#2f4a86", "#f3cf73", "#0c1530"],
    slot: { x: 170, y: 800, w: 740, h: 900 }, headline: 140, letters: { effect: "gradient", color2: "#e0a63f" }, isCover: true,
    art: () => [
      shape("rect", 56, 56, 968, 1808, "#d9a441", { enter: "fade" }), shape("rect", 60, 60, 960, 1800, "#14213f", { enter: "fade" }), shape("rect", 80, 80, 920, 1760, "#d9a441", { enter: "fade" }), shape("rect", 82, 82, 916, 1756, "#1b2c54", { enter: "fade" }),
      ...[[80, 80], [1000, 80], [80, 1840], [1000, 1840]].map(([x = 0, y = 0]) => centered("rect", x, y, 46, 46, "#d9a441", { rotate: 45, enter: "zoom" })),
      ...laurel(540, 450, 240, "#d9a441", "#f3cf73"),
    ],
    over: () => [...cap(540, 440, 290, -6, { board: "#f6f1e2", under: "#d9cfb4", tassel: "#d9a441" }, 0.4), star(540, 200, 60, "#f3cf73", { enter: "zoom", delay: 0.8, loop: "pulse" })],
  },
  // A sleepy moon with stars on strings.
  cradle: {
    background: solid("#cfe4f3"), panel: solid("#f4faff"), heading: "#2c5a86", ink: "#2f4458", soft: "#6a4a7a", title: "playful", body: "round", accents: ["#f6d886", "#9cc3e2", "#f3a9b6", "#ffffff"],
    slot: { x: 130, y: 720, w: 820, h: 760 }, headline: 120, letters: { bold: true }, isCover: true,
    art: () => [
      dot(500, 390, 500, "#fff3c9", { enter: "zoom" }), dot(500, 390, 440, "#f6d886", { enter: "zoom", delay: 0.1 }), dot(590, 340, 380, "#cfe4f3", { enter: "zoom", delay: 0.1 }),
      // One closed eye and a cheek on the moon.
      arc(368, 420, 26, 20, 160, 7, "#8a6424", { delay: 0.5 }), dot(372, 490, 36, "#f3a9b6", { enter: "zoom", delay: 0.5 }),
      ...([[620, 270, 84, "#f3a9b6"], [760, 400, 104, "#ffffff"], [900, 230, 80, "#f6d886"], [130, 330, 80, "#ffffff"], [230, 170, 64, "#f3a9b6"]] as const).flatMap(([x, y, size, color], index) => grouped(shape("rect", x - 2, 0, 4, y, "#ffffff", { enter: "rise", delay: index * 0.08 }), star(x, y, size, color, { enter: "rise", delay: index * 0.08, loop: "float" }))),
    ],
    over: () => [...grouped(...cloud(140, 1680, 420, "#ffffff"), ...cloud(930, 1660, 460, "#ffffff", 0.1), shape("rect", -20, 1700, 1120, 240, "#ffffff", { enter: "fade" }), ...cloud(520, 1780, 560, "#e6f1fa", 0.2)), ...cloud(860, 640, 200, "#ffffff", 0.3)],
  },
  // Three sheep on a spring hill.
  lamb: {
    background: solid("#dff0f2"), panel: solid("#ffffff"), heading: "#3b6b3c", ink: "#34443a", soft: "#87561c", title: "handwritten", body: "round", accents: ["#8cc07a", "#f3b23d", "#ffffff", "#f2a3ac", "#4c3f3a"],
    slot: { x: 130, y: 290, w: 820, h: 900 }, headline: 124, letters: { bold: true }, isCover: true,
    art: () => [dot(900, 150, 190, "#ffd978", { enter: "rise", loop: "pulse" }), ...cloud(200, 190, 260, "#ffffff"), ...cloud(620, 150, 190, "#ffffff", 0.1), shape("wave", -330, 1380, 1500, 700, "#b7dba0", { enter: "rise" }), shape("wave", -140, 1510, 1360, 560, "#8cc07a", { enter: "rise", delay: 0.1 })],
    over: () => [
      ...grouped(...sheep(270, 1700, 330, 1, { wool: "#ffffff", skin: "#4c3f3a", cheek: "#f2a3ac" }, 0.2)), ...grouped(...sheep(800, 1690, 300, -1, { wool: "#fdf3e2", skin: "#4c3f3a", cheek: "#f2a3ac" }, 0.3)), ...grouped(...sheep(545, 1790, 200, 1, { wool: "#ffffff", skin: "#6a5850", cheek: "#f2a3ac" }, 0.45)),
      ...grouped(...flower(90, 1800, 90, "#ffffff", "#f3b23d", 0, 0.6)), ...grouped(...flower(990, 1790, 100, "#f2a3ac", "#ffffff", 15, 0.7)), ...grouped(...flower(380, 1860, 80, "#f2a3ac", "#ffffff", 30, 0.8)), ...grouped(...flower(740, 1850, 90, "#ffffff", "#f3b23d", 10, 0.9)),
    ],
  },
  // Balloons let go over a pile of presents.
  balloons: {
    background: solid("#cdeaf5"), panel: solid("#ffffff"), heading: "#c22f52", ink: "#2c3a58", soft: "#4b4fa0", title: "playful", body: "round", accents: ["#e8506a", "#5b6fd6", "#f6b83c", "#36a894"], weather: "confetti",
    slot: { x: 160, y: 600, w: 760, h: 860 }, headline: 170, letters: { bold: true }, isCover: true,
    art: () => [...BALLOONS.flatMap(([x, y, size, color, delay]) => balloon(x, y, size, color, "#ffffff", "#8fa9b8", 420, delay)), shape("rounded", 110, 540, 860, 980, "#ffffff", { enter: "zoom", delay: 0.2 })],
    over: () => [shape("wave", -330, 1720, 1500, 380, "#f6b83c", { enter: "rise" }), ...grouped(...gift(230, 1800, 270, 200, "#5b6fd6", "#ffd978", 0.3)), ...grouped(...gift(540, 1840, 290, 240, "#e8506a", "#ffffff", 0.4)), ...grouped(...gift(845, 1800, 250, 180, "#36a894", "#ffd978", 0.5))],
  },
  // Two rings among flowers.
  rings: {
    background: solid("#f3dfd8"), panel: solid("#fffaf6"), heading: "#8c3a4e", ink: "#4b3036", soft: "#85572a", title: "script", body: "slender", accents: ["#cf9b46", "#d98a9a", "#8fa083", "#ffffff", "#e9c27c"],
    slot: { x: 180, y: 760, w: 720, h: 830 }, headline: 170, isCover: true,
    art: () => [shape("rounded", 70, 90, 940, 1740, "#e9c27c", { enter: "fade" }), shape("rounded", 76, 96, 928, 1728, "#fffaf6", { enter: "fade" }), ...rings(540, 500, 150, "#cf9b46", "#e9c27c", "#6db3c9")],
    over: () => [
      ...sprig({ x: 70, y: 470 }, -80, 200, 4, "#8fa083"), ...sprig({ x: 340, y: 115 }, 12, 240, 4, "#8fa083"), ...flower(120, 170, 230, "#d98a9a", "#ffe9c2", 0, 0.3), ...flower(285, 135, 140, "#ffffff", "#e9c27c", 20, 0.45), ...flower(85, 300, 140, "#f0c2c0", "#cf9b46", -12, 0.5),
      ...sprig({ x: 1010, y: 1450 }, 100, 200, 4, "#8fa083"), ...sprig({ x: 740, y: 1805 }, 192, 240, 4, "#8fa083"), ...flower(960, 1750, 230, "#d98a9a", "#ffe9c2", 0, 0.3), ...flower(795, 1785, 140, "#ffffff", "#e9c27c", 20, 0.45), ...flower(995, 1620, 140, "#f0c2c0", "#cf9b46", -12, 0.5),
    ],
  },
} satisfies Partial<Record<Sample, Look>>;
