import { around as boxAround, type Box, outline, touches } from "./geometry";
import { sheetAt } from "./sheets";
import { letterColors } from "./style";
import { type ButtonAction, type CardDesign, type Design, type DesignElement, type Paint, sheetOf } from "./model";

/** What an owner should look at before sending. None of it stops them. */
export const DESIGN_ISSUES = ["outside", "small_text", "low_contrast", "blurry_photo", "empty_text", "empty_frame", "dead_button", "empty_sheet"] as const;
export type DesignIssue = { code: (typeof DESIGN_ISSUES)[number]; /** Of the element, or of the sheet when that is empty. */ id: string };
export type CardIssue = DesignIssue & { sheet: number };

/** On a phone 390 px wide this is about 10 px. */
const READABLE_SIZE = 28;
/** WCAG asks 3:1 for large letters, and nearly all letters here are. */
const CONTRAST = 3;
/** Phones show three pixels for each one of ours; half as sharp still looks fine. */
const SHARP = 0.6;
/** This much of something may hang over the edge, on purpose. */
const MOSTLY_IN = 0.35;
/** Rays and hills start far outside; only a shape nobody sees is worth a word. */
const JUST_IN = 0.02;

const channels = (color: string) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
function luminance(color: string): number {
  const [r = 0, g = 0, b = 0] = channels(color).map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const colorsOf = (paint: Paint) => (paint.type === "solid" ? [paint.color] : [paint.from, paint.to]);
const covers = (over: Box, under: Box) => over.x <= under.x && over.y <= under.y && over.x + over.w >= under.x + under.w && over.y + over.h >= under.y + under.h;

/** The colors straight behind a text, or null when it lies on a picture and nobody can tell. */
export function behind(design: Design, text: DesignElement): string[] | null {
  const box = outline(text);
  const below = design.elements.slice(0, design.elements.indexOf(text)).toReversed();
  for (const element of below) {
    if ("font" in element || !touches(outline(element), box)) continue;
    if (element.type === "shape" && element.opacity > 0.8 && covers(outline(element), box)) return colorsOf(element.paint);
    if (element.type !== "decor" && element.type !== "draw") return null;
  }
  return colorsOf(design.background);
}

/** What the card cannot know by itself. */
export type Around = { photoWidths: ReadonlyMap<string, number>; /** What this page does not have, so a button for it is left out. */ missing?: ReadonlySet<ButtonAction> };

export function designIssues(design: Design, { photoWidths, missing }: Around): DesignIssue[] {
  const { width, height } = sheetOf(design);
  const issueOf = (element: DesignElement): DesignIssue["code"] | null => {
    const box = boxAround([element]);
    const seen = Math.max(0, Math.min(width, box.x + box.w) - Math.max(0, box.x)) * Math.max(0, Math.min(height, box.y + box.h) - Math.max(0, box.y));
    // A band that runs on over both sides is meant for wide screens: only its height can be out of sight.
    const isBand = !("font" in element) && box.x <= 0 && box.x + box.w >= width;
    if (seen < (isBand ? width : box.w) * box.h * ("font" in element ? 0.98 : element.type === "shape" ? JUST_IN : MOSTLY_IN)) return "outside";
    if (element.type === "photo") {
      if (!element.asset) return "empty_frame";
      const pixels = photoWidths.get(element.asset);
      return pixels !== undefined && pixels / element.zoom < element.w * SHARP ? "blurry_photo" : null;
    }
    if (!("font" in element)) return null;
    if (element.type === "button" && missing?.has(element.does)) return "dead_button";
    if (element.type !== "countdown" && !element.text.trim()) return "empty_text";
    if (element.size < READABLE_SIZE) return "small_text";
    const paint = element.type === "text" ? null : element.paint;
    const ground = paint ? colorsOf(paint) : behind(design, element);
    const letters = (element.type === "text" ? letterColors(element) : null) ?? [element.color];
    // Filled letters may fade in one place, as long as most of each word stands out.
    const faint = letters.filter((letter) => ground?.some((under) => contrast(under, letter) < CONTRAST)).length;
    return faint > letters.length / 2 ? "low_contrast" : null;
  };
  return design.elements.flatMap((element) => {
    const code = issueOf(element);
    return code ? [{ code, id: element.id }] : [];
  });
}

/** The same for every sheet, with where it is. One sheet alone may be empty: nothing was made yet. */
export function cardIssues(card: CardDesign, around: Around): CardIssue[] {
  return card.sheets.flatMap(({ id, elements }, sheet) => {
    const design = sheetAt(card, sheet);
    const found: DesignIssue[] = elements.length === 0 && card.sheets.length > 1 ? [{ code: "empty_sheet", id }] : design ? designIssues(design, around) : [];
    return found.map((issue) => ({ ...issue, sheet }));
  });
}
