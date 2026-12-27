import { addElements, patchElements } from "./edit";
import { type Design, type DrawElement, MAX_INK, MIN_SIDE, newDraw } from "./model";

export type Pen = { color: string; line: number };
/** Points closer than this say nothing new. */
export const STROKE_STEP = 4;
const MAX_STROKES = 200;

const inkOf = (strokes: readonly (readonly number[])[]) => strokes.reduce((sum, { length }) => sum + length, 0);

/** Every other point goes until the line fits; its ends stay. */
function thin(points: readonly number[]): number[] {
  let left = [...points];
  while (left.length > MAX_INK) left = left.filter((_, at) => at % 4 < 2 || at >= left.length - 2);
  return left;
}

/** A box just around the lines, with the lines measured from its corner. */
function drawnFrom(strokes: readonly (readonly number[])[], { color, line }: Pen): DrawElement {
  const edge = Math.ceil(line / 2);
  const sides = [0, 1].map((side) => {
    const all = strokes.flatMap((stroke) => stroke.filter((_, at) => at % 2 === side));
    const from = Math.min(...all) - edge;
    return { from, length: Math.max(MIN_SIDE, Math.max(...all) + edge - from) };
  });
  const [x = { from: 0, length: MIN_SIDE }, y = x] = sides;
  return newDraw({ x: x.from, y: y.from, w: x.length, h: y.length, vw: x.length, vh: y.length, color, line, strokes: strokes.map((stroke) => stroke.map((value, at) => value - (at % 2 === 0 ? x.from : y.from))) });
}

/**
 * One more line, in sheet points. It joins the drawing it was started on, so a signature is one thing; a new pen,
 * a full drawing or one that was moved since starts another. null = the canvas is full.
 */
export function addStroke(design: Design, id: string | null, points: readonly number[], pen: Pen): { design: Design; id: string } | null {
  const stroke = thin(points);
  const last = design.elements.find((element): element is DrawElement => element.id === id && element.type === "draw");
  const joins = last && last.color === pen.color && last.line === pen.line && last.w === last.vw && last.h === last.vh && last.rotate === 0 && last.strokes.length < MAX_STROKES && inkOf(last.strokes) + stroke.length <= MAX_INK;
  if (!joins) {
    const drawing = drawnFrom([stroke], pen);
    const next = addElements(design, [drawing]);
    return next && { design: next, id: drawing.id };
  }
  const before = last.strokes.map((each) => each.map((value, at) => Math.round(value + (at % 2 === 0 ? last.x : last.y))));
  const { x, y, w, h, vw, vh, strokes } = drawnFrom([...before, stroke], pen);
  return { design: patchElements(design, new Set([last.id]), () => ({ ...last, x, y, w, h, vw, vh, strokes })), id: last.id };
}
