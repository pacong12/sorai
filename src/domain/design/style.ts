import { around } from "./geometry";
import { decorPicture } from "./decor";
import { DESIGN_FONTS, widthOf } from "./fonts";
import { hasOwnSizes, type ButtonElement, type CardDesign, type CountdownElement, type Design, type DesignElement, type DrawElement, type Entrance, fillText, type Names, type Paint, type PhotoElement, type Shape, type Sheet, SHEET_HEIGHTS, SHEET_WIDTH, sheetOf, sizeOf, type TextElement } from "./model";

/**
 * How a design looks, as CSS. The editor puts it on React elements and the guest page writes it into a style sheet,
 * so both show the same thing. Everything is relative to the sheet, whose width is 100cqw.
 */
export type Style = Record<string, string>;

const share = (value: number, of: number) => `${Math.round((value / of) * 1e5) / 1e3}%`;
const wide = (value: number) => `${Math.round((value / SHEET_WIDTH) * 1e5) / 1e3}cqw`;

export const paintCss = (paint: Paint): string => (paint.type === "solid" ? paint.color : `linear-gradient(${paint.angle}deg, ${paint.from}, ${paint.to})`);

export function sheetStyle(design: Design): Style {
  const { width, height } = sheetOf(design);
  return { aspectRatio: `${width} / ${height}`, background: paintCss(design.background) };
}

export const fontStack = (font: keyof typeof DESIGN_FONTS) => `"${DESIGN_FONTS[font].family}", ${DESIGN_FONTS[font].fallback}`;

/** The outer box: where it lies and how it is turned. A text is as tall as its lines. */
export function boxStyle(element: DesignElement, design: Pick<Design, "size">): Style {
  const { width, height } = sheetOf(design);
  return {
    left: share(element.x, width),
    top: share(element.y, height),
    width: share(element.w, width),
    ...(element.type === "text" ? {} : { height: share(element.h, height) }),
    ...(element.rotate ? { transform: `rotate(${element.rotate}deg)` } : {}),
    ...(element.opacity < 1 ? { opacity: String(element.opacity) } : {}),
  };
}

/** What stands within this much of the top or bottom of a cover belongs to that edge. */
const NEAR_EDGE = 0.32;
/** On a cover as tall as the screen: what touches an edge stays at it, the rest stays in the middle. A group goes where all of it belongs, so it never comes apart. */
function coverBoxStyle(element: DesignElement, design: Pick<Design, "size" | "elements">): Style {
  const { height } = sheetOf(design);
  const group = element.group === null ? [] : design.elements.filter((other) => other.group === element.group);
  const isDrawn = group.length > 0 && !group.some((other) => "font" in other);
  const box = isDrawn ? around(group) : element;
  const isAtTop = isDrawn ? box.y <= height * 0.02 && box.y + box.h <= height * NEAR_EDGE : element.y <= height * 0.02;
  const isAtBottom = isDrawn ? box.y >= height * (1 - NEAR_EDGE) && box.y + box.h >= height * (1 - NEAR_EDGE / 2) : element.type !== "text" && element.y + element.h >= height * 0.98;
  const place = isAtTop ? 0 : isAtBottom ? 1 : 0.5;
  return {
    ...boxStyle(element, design),
    top: `calc(${place * 100}% + ${wide(element.y - place * height)})`,
    ...(element.type === "text" ? {} : { height: isAtTop && isAtBottom ? "100%" : wide(element.h) }),
  };
}

/** Han, kana and Hangul are as wide as they are tall; other letters are about this wide. */
const SQUARE = /[\u1100-\u11ff\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/;
const LETTER_WIDTH = 0.53;
/** These never start a line, so the letter before them comes along. */
const NOT_FIRST = /[、。,!?・ー」)っゃゅょッャュョ]/;
/** How many lines a text of this size may take, on the safe side: words do not break where it would suit us, and some fonts are wider. */
export function roomFor(text: string, w: number, size: number): number {
  const widthOf = (part: string) => [...part].reduce((sum, letter) => sum + (SQUARE.test(letter) ? 1.02 : LETTER_WIDTH * 1.08), 0) * size;
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    let used = 0;
    let last = 0;
    lines += 1;
    for (const word of paragraph.match(SQUARE.test(paragraph) ? /./gu : /\S+\s*/g) ?? []) {
      const width = widthOf(word.trimEnd());
      // A word that fits on no line must not be broken: more lines than any box has.
      if (width > w) lines += 20;
      if (used > 0 && used + width > w) {
        lines += 1;
        used = NOT_FIRST.test(word) ? last : 0;
      }
      last = widthOf(word);
      used += last;
    }
  }
  return lines;
}
/** Room for words like these is there in every design. */
const usual = (length: number) => "x".repeat(length);
const USUAL_EVENT = { date: usual(28), time: usual(20), place: usual(24), title: usual(16), address: Array(6).fill(usual(7)).join(" ") };
/** Names as long as most are, to lay a text out before it is known who and where. */
export const usualNames = ({ guest, sender, event }: Names): Names => ({ guest: guest === null ? null : usual(12), sender, people: usual(16), persons: [usual(14), usual(14)].map((name) => ({ name, parents: Array(6).fill(usual(7)).join(" ") })), event: event && { ...event, ...USUAL_EVENT } });
/** About 11 px on a phone; a name that needs less takes another line. */
const SMALLEST_FIT = 32;

function linesOf(text: string, { w, spacing, font }: TextElement, size: number): number {
  const width = (line: string) => [...line].reduce((sum, letter) => sum + (SQUARE.test(letter) ? 1 : LETTER_WIDTH * widthOf(font)) + spacing / 100, 0) * size;
  return text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(width(line) / w)), 0);
}

/** The letter size for this guest and event. An estimate, since the server cannot measure letters, but the same one in the editor and on the page. */
export function fittedSize(text: TextElement, names: Names | null): number {
  if (!text.fit || !names) return text.size;
  const filled = fillText(text, names);
  if (text.lines) {
    let size = text.size;
    while (size > SMALLEST_FIT && roomFor(filled, text.w / widthOf(text.font), size) > text.lines) size -= 2;
    return size;
  }
  const room = linesOf(fillText(text, usualNames(names)), text, text.size);
  let scale = 1;
  while (text.size * scale > SMALLEST_FIT && linesOf(filled, text, text.size * scale) > room) scale -= 0.05;
  return Math.max(Math.min(SMALLEST_FIT, text.size), Math.round(text.size * scale));
}

/** Dark enough on a light card and light enough on a dark one. */
const GOLD = ["#96650f", "#d3a033", "#b07d1c", "#dcae45", "#96650f"];
/** From left to right; null = the letters have one color. */
export const letterColors = ({ effect, color, color2 }: TextElement): string[] | null => (effect === "gold" ? GOLD : effect === "gradient" ? [color, color2] : null);
const EDGE = 0.07;

/** A text on an arc across its box, as one line. An SVG, because only that keeps joined letters joined. */
export function curveOf(text: TextElement, names: Names) {
  const words = fillText(text, names).replace(/\s+/g, " ").trim();
  const half = (Math.abs(text.curve) / 2) * (Math.PI / 180);
  const radius = text.w / 2 / Math.sin(half);
  const rise = radius * (1 - Math.cos(half));
  const widthAt1 = [...words].reduce((sum, letter) => sum + (SQUARE.test(letter) ? 1 : LETTER_WIDTH) + text.spacing / 100, 0);
  const size = Math.round(Math.min(text.size, (radius * 2 * half) / Math.max(1, widthAt1)) * 10) / 10;
  const height = Math.round(rise + size * 1.5);
  const isUp = text.curve > 0;
  const y = Math.round(isUp ? rise + size * 1.05 : size * 1.05);
  return { words, size, width: text.w, height, path: `M0 ${y}A${Math.round(radius)} ${Math.round(radius)} 0 0 ${isUp ? 1 : 0} ${text.w} ${y}`, spacing: Math.round(size * text.spacing) / 100, edge: text.effect === "outline" ? { color: text.color2, width: Math.round(size * EDGE * 10) / 10 } : null, colors: letterColors(text) };
}

/** Curves through the middle between points, so a hand looks steadier than it was. */
export function strokePath(points: readonly number[]): string {
  const [x = 0, y = 0] = points;
  if (points.length < 4) return `M${x} ${y}h0.1`;
  let path = `M${x} ${y}`;
  for (let at = 2; at < points.length - 2; at += 2) {
    const [cx = 0, cy = 0, nx = 0, ny = 0] = points.slice(at, at + 4);
    path += `Q${cx} ${cy} ${(cx + nx) / 2} ${(cy + ny) / 2}`;
  }
  return `${path}L${points.at(-2)} ${points.at(-1)}`;
}
export const drawingOf = ({ strokes, vw, vh, w, line }: DrawElement) => ({ viewBox: `0 0 ${vw} ${vh}`, paths: strokes.map(strokePath), line: Math.round(((line * vw) / w) * 10) / 10 });

const SHADOW = "0 0.04em 0.18em rgb(0 0 0 / 0.45)";
function textStyle(text: TextElement, names: Names | null): Style {
  const colors = letterColors(text);
  const isPicture = colors !== null || text.curve !== 0;
  return {
    fontFamily: fontStack(text.font),
    fontSize: wide(fittedSize(text, names)),
    fontWeight: text.bold ? "700" : "400",
    ...(text.italic ? { fontStyle: "italic" } : {}),
    // The colors only show inside the box, and tails of letters such as g and y hang out of it.
    ...(colors && text.curve === 0 ? { backgroundImage: `linear-gradient(90deg, ${colors.join(", ")})`, backgroundClip: "text", color: "transparent", paddingBlock: "0.25em", marginBlock: "-0.25em" } : { color: text.color }),
    ...(text.effect === "outline" && text.curve === 0 ? { WebkitTextStroke: `${EDGE * 2}em ${text.color2}`, paintOrder: "stroke fill" } : {}),
    textAlign: text.align,
    // No single word or letter left alone on the last line.
    ...(text.align === "center" ? { textWrap: "balance" } : {}),
    lineHeight: String(text.leading),
    ...(text.lines && text.curve === 0 ? { minHeight: wide(text.lines * text.leading * text.size), alignContent: "center" } : {}),
    ...(text.spacing ? { letterSpacing: `${text.spacing / 100}em` } : {}),
    // A shadow of see-through letters would lie on top of their colors.
    ...(text.shadow ? (isPicture ? { filter: `drop-shadow(${SHADOW})` } : { textShadow: SHADOW }) : {}),
  };
}

const buttonTextWidth = (text: string) => Math.max(1, [...text].reduce((sum, letter) => sum + (SQUARE.test(letter) ? 1.02 : LETTER_WIDTH * 1.12), 0));
const buttonTextSize = ({ text, size, w, h }: ButtonElement) => Math.min(size, h * 0.7, (w * 0.9) / buttonTextWidth(text));

/** A long word on a button gets smaller letters rather than a second line. */
export function buttonStyle(button: ButtonElement): Style {
  const { font, bold, color, paint, round, w, h } = button;
  return { fontFamily: fontStack(font), fontSize: wide(buttonTextSize(button)), fontWeight: bold ? "700" : "400", color, background: paintCss(paint), borderRadius: wide((Math.min(w, h) / 2) * (round / 100)) };
}

/** Small letters on a narrow sheet get up to a quarter larger, as far as the button has room: a phone on its side shows a narrow cover. */
const READABLE = "11px";
const MOST_LARGER = 1.27;
function readableSize(element: DesignElement, names: Names): Style {
  if (element.type !== "text" && element.type !== "button") return {};
  if (element.type === "text" && element.curve !== 0) return {};
  const size = element.type === "text" ? fittedSize(element, names) : buttonTextSize(element);
  const most = element.type === "text" ? MOST_LARGER : Math.min(MOST_LARGER, element.w / (buttonTextWidth(element.text) * size));
  return { fontSize: `max(${wide(size)}, min(${READABLE}, ${wide(size * most)}))` };
}

const CELL_GAP = 0.02;
/** Four numbers next to each other, each over its word. The words share one size, in the variable of src/design.css. */
export function countdownStyle({ font, size, bold, color, paint, round, w, h }: CountdownElement, names: Names | null): Style {
  const cell = (w * (1 - 3 * CELL_GAP)) / 4;
  const longest = Math.max(4, ...(names?.event?.units ?? []).map((unit) => [...unit].reduce((sum, letter) => sum + (SQUARE.test(letter) ? 1.9 : 1), 0)));
  const digits = Math.min(size, cell / 1.9, h * 0.55);
  return {
    fontFamily: fontStack(font),
    fontSize: wide(digits),
    fontWeight: bold ? "700" : "400",
    color,
    gap: wide(w * CELL_GAP),
    "--dz-cell": paint ? paintCss(paint) : "none",
    "--dz-corner": wide((Math.min(cell, h) / 2) * (round / 100)),
    "--dz-unit": wide(Math.min(digits * 0.42, (cell * 0.88) / (longest * 0.58))),
  };
}

/** What is inside the box. Without names a text has the size its owner gave it. */
export function innerStyle(element: DesignElement, names: Names | null = null): Style {
  switch (element.type) {
    case "text":
      return textStyle(element, names);
    case "shape":
      return { background: paintCss(element.paint) };
    case "decor":
      return element.flip ? { transform: "scaleX(-1)" } : {};
    case "draw":
      return { color: element.color };
    case "photo":
      return element.fit === "whole" ? { background: element.ground } : {};
    case "button":
      return buttonStyle(element);
    case "countdown":
      return countdownStyle(element, names);
  }
}

const FILTERS: Record<PhotoElement["filter"], string> = { none: "", mono: "grayscale(1) contrast(1.08)", warm: "sepia(0.35) saturate(1.25)", soft: "saturate(0.75) contrast(0.88) brightness(1.08)", vivid: "saturate(1.5) contrast(1.08)" };

/** The largest box that lies inside each outline of src/design.css, in percent: left, top, width, height. */
const ROOM: Record<Exclude<Shape, "rounded">, readonly [number, number, number, number]> = {
  rect: [0, 0, 100, 100], circle: [14.7, 14.7, 70.6, 70.6], heart: [18, 18, 64, 42], arch: [12, 30, 76, 70], star: [32, 36, 36, 33],
  flower: [18, 23, 64, 58], hexagon: [14, 22, 72, 56], blob: [18, 21, 66, 61], ticket: [10, 10, 80, 80], leaf: [29.3, 29.3, 41.4, 41.4], wave: [0, 54, 100, 46], triangle: [25, 50, 50, 50],
};
const ROUND_EDGE = 1.8;
/** The part of the frame its photo is laid out in, in sheet points. */
export function roomIn({ shape, fit, w, h }: PhotoElement) {
  if (fit === "fill") return { x: 0, y: 0, w, h };
  if (shape === "rounded") {
    const edge = (ROUND_EDGE * SHEET_WIDTH) / 100;
    return { x: edge, y: edge, w: Math.max(1, w - 2 * edge), h: Math.max(1, h - 2 * edge) };
  }
  const [left, top, width, height] = ROOM[shape];
  return { x: (left * w) / 100, y: (top * h) / 100, w: (width * w) / 100, h: (height * h) / 100 };
}
const wholeIn = (shape: Shape): Style => {
  const placed = { objectFit: "contain", position: "relative" };
  // Its corners are as round on a small frame as on a large one, so they take a fixed edge.
  if (shape === "rounded") return { ...placed, left: `${ROUND_EDGE}cqw`, top: `${ROUND_EDGE}cqw`, width: `calc(100% - ${2 * ROUND_EDGE}cqw)`, height: `calc(100% - ${2 * ROUND_EDGE}cqw)` };
  const [left, top, width, height] = ROOM[shape];
  return { ...placed, left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` };
};

export const photoStyle = ({ shape, fit, zoom, focusX, focusY, filter, light }: PhotoElement): Style => ({
  ...(fit === "whole" ? wholeIn(shape) : {}),
  ...(filter !== "none" || light !== 100 ? { filter: [FILTERS[filter], light === 100 ? "" : `brightness(${light / 100})`].filter(Boolean).join(" ") } : {}),
  objectPosition: `${focusX}% ${focusY}%`,
  ...(zoom > 1 ? { transform: `scale(${zoom})`, transformOrigin: `${focusX}% ${focusY}%` } : {}),
});

/** Letters on an arc or filled together cannot come one by one, so those fade in. */
export const entranceOf = (element: DesignElement): Entrance => (element.enter === "letters" && (element.type !== "text" || element.curve !== 0 || letterColors(element) !== null) ? "fade" : element.enter);
/** Letters come one by one through letterDelay instead. */
export const isLetters = (element: DesignElement) => entranceOf(element) === "letters";
/** Pieces of the weather; src/design.css scatters them. */
export const WEATHER_PIECES = 24;
export const enterStyle = (element: DesignElement): Style => (element.enter === "none" || isLetters(element) ? {} : { animationDelay: `${element.delay}s`, animationDuration: `${element.duration}s` });

/** Joined letters fall apart when each gets its own box, so these scripts come word by word. */
const JOINED = /[\u0600-\u06ff\u0750-\u077f\u0900-\u097f]/;
/** More pieces than this would keep a guest waiting and the page busy. */
const MAX_PIECES = 160;

/** A text cut into what appears in turn. Put back together, the pieces are the text. */
export function letterPieces(text: string): string[] {
  const words = text.match(/\S+\s*|\s+/g) ?? [];
  if (JOINED.test(text)) return words;
  const letters = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map(({ segment }) => segment);
  return letters.length > MAX_PIECES ? words : letters;
}

/** The whole text takes `duration` times as long as one piece would, up to four seconds. */
export function letterDelay({ delay, duration }: Pick<DesignElement, "delay" | "duration">, index: number, count: number): string {
  const total = Math.min(4, Math.max(duration, count * 0.045 * duration));
  return `${Math.round((delay + (total * index) / Math.max(1, count)) * 100) / 100}s`;
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const rule = (selector: string, style: Style): string => {
  const body = Object.entries(style).map(([name, value]) => `${kebab(name)}:${value}`).join(";");
  return body && `${selector}{${body}}`;
};

export const elementDomId = (id: string) => `dz-${id}`;
export const sheetDomId = (id: string) => `dzs-${id}`;
export const groundDomId = (id: string) => `dzg-${id}`;
/** As wide as a phone, and wider where there is room. A cover is also no taller than the screen, unless its letters would be too small to read. */
const LONG_WIDTH = "100vw, 36rem";
/** Lies across the whole sheet: on a screen wider than the sheet it goes on to both edges. */
export const isAcross = ({ type, rotate, x, w, ...element }: DesignElement): boolean => rotate === 0 && x <= 0 && x + w >= SHEET_WIDTH && (type === "decor" || (type === "shape" && "shape" in element && (element.shape === "rect" || element.shape === "wave")));
function acrossStyle(element: DesignElement): Style {
  // One hill is drawn wider: it need not stand in the middle, and on a phone it stays as it is.
  if (element.type === "shape" && element.shape === "wave") {
    const width = `max(100%, 100vw + ${wide(Math.abs(2 * element.x + element.w - SHEET_WIDTH) + 60)})`;
    return { width, marginLeft: `calc(50% - ${width} / 2)` };
  }
  return {
    width: "100vw",
    marginInline: "calc(50% - 50vw)",
    // The same picture again and again, with one in the middle.
    ...(element.type === "decor" ? { background: `url("${decorPicture(element.name)}") 50% 0 / ${wide(element.w)} 100% repeat-x` } : {}),
  };
}
/** What was drawn over one side edge of the sheet hangs over that edge of the screen, however wide it is. */
function hangingAt({ type, x, w }: DesignElement): string {
  if (type !== "draw" || w >= SHEET_WIDTH) return "0px";
  if (x < 0 && x + w < SHEET_WIDTH / 2) return "50cqw - 50vw";
  return x + w > SHEET_WIDTH && x > SHEET_WIDTH / 2 ? "50vw - 50cqw" : "0px";
}
/** How far something moves as the guest leans the cover, in cqw: what lies under the words little, what lies over them more. */
const FAR_AWAY = 1;
const NEARBY = 2.4;
/** T-132: null = it stands still, as the words do and the paper they are on, and whatever would leave a gap at the edge of the screen. */
function depthOf(element: DesignElement, { elements }: Pick<Design, "elements">): number | null {
  const group = element.group === null ? [element] : elements.filter((other) => other.group === element.group);
  if (group.some((other) => "font" in other)) return null;
  const isWave = element.type === "shape" && element.shape === "wave";
  if (!isWave && element.x <= 0 && element.x + element.w >= SHEET_WIDTH) return null;
  const texts = elements.filter((other) => other.type === "text");
  const box = around(group);
  if (element.type === "shape" && texts.some(({ x, y, w, h }) => x + w / 2 > box.x && x + w / 2 < box.x + box.w && y + h / 2 > box.y && y + h / 2 < box.y + box.h)) return null;
  const first = texts[0];
  // Everything on one side of the words moves alike, so what was drawn together stays together.
  return first && elements.indexOf(element) < elements.indexOf(first) ? FAR_AWAY : NEARBY;
}
function placeStyle(element: DesignElement, sheet: Pick<Design, "elements">, isCover: boolean): Style {
  const edge = hangingAt(element);
  const depth = isCover ? depthOf(element, sheet) : null;
  if (depth === null) return edge === "0px" ? {} : { translate: `calc(${edge})` };
  // A hill stays on the ground. What is far away falls behind as the cover scrolls off.
  const down = element.type === "shape" && element.shape === "wave" ? "0px" : `calc(var(--lean-y,0)*${-depth}cqw${depth === FAR_AWAY ? " + var(--gone,0)*14cqw" : ""})`;
  return { translate: `calc(${edge} + var(--lean-x,0)*${-depth}cqw) ${down}` };
}
/** T-130: around a closed envelope lies what the first sheet has at its edges. */
export function envelopeSheet({ sheets: [first], size }: CardDesign): Sheet | null {
  if (!first) return null;
  const { width, height } = sheetOf({ size: first.size ?? size });
  const isAtEdge = (element: DesignElement) => {
    const group = element.group === null ? [element] : first.elements.filter((other) => other.group === element.group);
    if (group.some(({ type }) => type !== "decor" && type !== "draw" && type !== "shape")) return false;
    const box = around(group);
    // The middle is for the names and the envelope.
    if (box.y + box.h > height * 0.18 && box.y < height * 0.72) return false;
    return box.x <= 0 || box.x + box.w >= width;
  };
  return { ...first, id: `${first.id}e`, weather: "none", elements: first.elements.filter(isAtEdge).map((element) => ({ ...element, id: `${element.id}e` })) };
}
/** Kept free under a card of several sheets, for the buttons that turn them. */
const TURN_ROOM = "3.75rem";
/** The same for a book and a folded card, with their edges. */
const THING_ROOM = "6rem";

function elementRules(sheet: Pick<Design, "size" | "elements">, names: Names, isLong: boolean, isCover: boolean): string[] {
  return sheet.elements.flatMap((element) => {
    const at = `#${elementDomId(element.id)}`;
    const count = element.type === "text" && isLetters(element) ? letterPieces(fillText(element, names)).length : 0;
    return [
      rule(at, { ...(isCover ? coverBoxStyle(element, sheet) : boxStyle(element, sheet)), ...(isLong ? placeStyle(element, sheet, isCover) : {}) }),
      rule(`${at}>.dz-enter`, enterStyle(element)),
      rule(`${at} .dz-in`, { ...innerStyle(element, names), ...(isLong ? readableSize(element, names) : {}) }),
      isLong && isAcross(element) ? rule(`${at} .dz-in`, acrossStyle(element)) : "",
      element.type === "photo" ? rule(`${at} img`, photoStyle(element)) : "",
      ...Array.from({ length: count }, (_, index) => rule(`${at} .dz-in>span:nth-child(${index + 1})`, { animationDelay: letterDelay(element, index, count) })),
    ];
  });
}

/** The style sheet of a guest page. Every value comes from cardSchema: numbers, colors and names from our own lists, never free text. */
export function designCss(card: CardDesign, names: Names): string {
  const { width, height } = sheetOf(card);
  const isLong = card.flow === "scroll";
  const ground = card.opening === "envelope" ? envelopeSheet(card) : null;
  const tall = card.sheets.length > 1 ? `(100svh - ${TURN_ROOM})` : "100svh";
  // A book and a folded card are things to hold, with something of the table around them.
  const isThing = card.sheets.length > 1 && (card.flow === "book" || card.flow === "fold");
  const room = `${isThing ? `100vw - 2rem, (100svh - ${THING_ROOM})` : `100vw, ${tall}`} * ${Math.round((width / height) * 1e4) / 1e4}`;
  return [
    rule(".dz", isLong ? { width: `min(${LONG_WIDTH})` } : { aspectRatio: `${width} / ${height}`, width: `min(${room})` }),
    // An open card lies there with both halves.
    isThing && card.flow === "fold" ? `@media (orientation:landscape){.dz{width:min(46vw, ${room})}}` : "",
    isLong ? rule("[data-long-cover] .dz", { width: `min(${LONG_WIDTH}, max(14rem, 100svh * ${width / SHEET_HEIGHTS.tall}))` }) : "",
    // The ground of a long page reaches both edges of the screen, so it belongs to what is around the sheet.
    ...(isLong ? card.sheets.map((sheet) => rule(`#${groundDomId(sheet.id)}`, { background: paintCss(sheet.background) })) : []),
    ...card.sheets.map((sheet) => rule(`#${sheetDomId(sheet.id)}`, { ...(hasOwnSizes(card) ? { aspectRatio: `${width} / ${sheetOf({ size: sizeOf(card, sheet) }).height}` } : {}), ...(isLong ? {} : { background: paintCss(sheet.background) }) })),
    ...card.sheets.flatMap((sheet, index) => elementRules({ size: sizeOf(card, sheet), elements: sheet.elements }, names, isLong, isLong && index === 0)),
    ...(ground ? [`.envelope-ground{background:${paintCss(ground.background)}}`, rule(".envelope-ground>.dz", { width: `min(${LONG_WIDTH}, max(14rem, 100svh * ${width / SHEET_HEIGHTS.tall}))` }), ...elementRules({ size: sizeOf(card, ground), elements: ground.elements }, names, true, true)] : []),
  ].join("");
}
