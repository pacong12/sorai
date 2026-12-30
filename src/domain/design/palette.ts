import { contrast } from "./checks";
import type { CardDesign, DesignElement } from "./model";
import { elementsOn } from "./sheets";
import { fontStack } from "./style";

const READABLE = 4.5;
const ERROR = "#d92d20";

/** The first of these that is easy to read on this ground. Black or white always is. */
export const readableOn = (ground: string, wanted: readonly string[] = []): string => [...wanted, "#ffffff", "#111111"].find((color) => contrast(ground, color) >= READABLE) ?? "#111111";
export const mix = (a: string, b: string, part: number) => `#${[1, 3, 5].map((at) => Math.round(Number.parseInt(a.slice(at, at + 2), 16) * (1 - part) + Number.parseInt(b.slice(at, at + 2), 16) * part).toString(16).padStart(2, "0")).join("")}`;

const sizeOf = (element: DesignElement) => (element.type === "text" ? element.size : 0);

/** Light paper with a seal that stands out on it, on the ground of the first sheet. */
function envelopeCss(ground: string, wanted: readonly string[]): string {
  const words = readableOn(ground, wanted);
  // Large letters, the seal and the button may be a little closer to the ground than small letters.
  const accent = wanted.find((color) => contrast(ground, color) >= 3) ?? words;
  const isDark = contrast(ground, "#ffffff") > contrast(ground, "#111111");
  const paper = isDark ? mix(accent, "#ffffff", 0.45) : mix("#ffffff", accent, 0.1);
  const seal = [isDark ? ground : accent, words, ground].find((color) => contrast(paper, color) >= 3) ?? "#7c2236";
  const on = readableOn(seal, [paper]);
  return `[data-body="plain"] .envelope-stage{color:${words};--color-primary:${seal};--color-primary-content:${on};--color-secondary:${accent};--color-secondary-content:${readableOn(accent, [ground])}}[data-body="plain"] .envelope-title{color:${accent}}[data-body="plain"] .envelope{--paper:${paper}}[data-body="plain"] .envelope-card{justify-content:center;background:${mix("#ffffff", accent, 0.03)}}[data-body="plain"] .envelope-card .font-card{color:${seal}}`;
}

/** T-112: what follows below a drawing continues in its colors and the letters of its title. Only our own names and checked colors, never free text. */
export function pageCss(card: CardDesign): string {
  const [first] = card.sheets;
  if (!first) return "";
  // The end of the last sheet is what the rest of the page touches.
  const { background } = card.sheets.at(-1) ?? first;
  const ground = background.type === "solid" ? background.color : background.to;
  const texts = elementsOn(card).filter((element) => element.type === "text").toSorted((a, b) => sizeOf(b) - sizeOf(a));
  const [title] = texts;
  const words = readableOn(ground, texts.slice(1).map(({ color }) => color).filter((color) => contrast(ground, color) >= 7));
  const buttons = elementsOn(card).flatMap((element) => (element.type === "button" ? [element.paint.type === "solid" ? element.paint.color : element.paint.from] : []));
  const strong = [...buttons, ...(title ? [title.color] : []), words].find((color) => contrast(ground, color) >= READABLE) ?? words;
  const onStrong = readableOn(strong, [ground]);
  const colors: Record<string, string> = {
    "base-100": ground, "base-200": mix(ground, words, 0.06), "base-300": mix(ground, words, 0.16), "base-content": words,
    primary: strong, "primary-content": onStrong, secondary: strong, "secondary-content": onStrong, accent: strong, "accent-content": onStrong,
    neutral: words, "neutral-content": ground, error: readableOn(ground, [ERROR, mix(ERROR, "#ffffff", 0.6)]),
  };
  const letters = title ? `font-family:${fontStack(title.font)};font-weight:400` : "";
  // A cake in one color would look like a hat box.
  const cake = card.opening === "cake" ? `[data-body="plain"] .cake{--color-secondary:${mix(strong, "#ffffff", 0.5)};--color-accent:${mix(strong, "#ffc85c", 0.6)}}` : "";
  const envelope = card.opening === "envelope" ? envelopeCss(first.background.type === "solid" ? first.background.color : first.background.from, [...buttons, ...(title ? [title.color] : [])]) : "";
  const body = Object.entries(colors).map(([name, color]) => `--color-${name}:${color}`).join(";");
  return `[data-body="plain"]{${body};color:${words}}${letters && `[data-body="plain"] .page-heading{${letters};font-size:2rem;line-height:1.2}`}${letters && card.opening ? `[data-body="plain"] :is(.envelope-card .font-card,.envelope-title,.envelope-seal,.cake-words h1){${letters}}` : ""}${cake}${envelope}`;
}
