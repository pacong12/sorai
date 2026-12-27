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
  const body = Object.entries(colors).map(([name, color]) => `--color-${name}:${color}`).join(";");
  return `[data-body="plain"]{${body};color:${words}}${title ? `[data-body="plain"] .page-heading{font-family:${fontStack(title.font)};font-weight:400;font-size:2rem;line-height:1.2}` : ""}`;
}
