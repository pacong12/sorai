/** Where things lie on the sheet. Pure sums, shared by the editor's pointer, keyboard and buttons. */
export type Box = { x: number; y: number; w: number; h: number };
export type Turned = Box & { rotate: number };
export type Point = { x: number; y: number };

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const turn = ({ x, y }: Point, degrees: number): Point => {
  const [cos, sin] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
  return { x: x * cos - y * sin, y: x * sin + y * cos };
};
const middle = ({ x, y, w, h }: Box): Point => ({ x: x + w / 2, y: y + h / 2 });

/** The upright box around something that may be turned. */
export function outline(box: Turned): Box {
  const center = middle(box);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx = 0, sy = 0]) => turn({ x: (sx * box.w) / 2, y: (sy * box.h) / 2 }, box.rotate));
  const [halfW, halfH] = [Math.max(...corners.map(({ x }) => x)), Math.max(...corners.map(({ y }) => y))];
  return { x: center.x - halfW, y: center.y - halfH, w: 2 * halfW, h: 2 * halfH };
}

export function around(boxes: readonly Turned[]): Box {
  const all = boxes.map(outline);
  const [x, y] = [Math.min(...all.map((box) => box.x)), Math.min(...all.map((box) => box.y))];
  return { x, y, w: Math.max(...all.map((box) => box.x + box.w)) - x, h: Math.max(...all.map((box) => box.y + box.h)) - y };
}

export const touches = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export type Guide = { axis: "x" | "y"; at: number };
type Sheet = { width: number; height: number };

function snapAxis(start: number, size: number, targets: readonly number[], reach: number): { shift: number; at: number | null } {
  let best: { shift: number; at: number | null } = { shift: 0, at: null };
  let distance = reach;
  for (const edge of [start + size / 2, start, start + size])
    for (const target of targets)
      if (Math.abs(target - edge) < distance) {
        distance = Math.abs(target - edge);
        best = { shift: target - edge, at: target };
      }
  return best;
}

/** An empty stretch between two things: from and to along the axis, drawn at `at` across it. */
export type Gap = { axis: "x" | "y"; from: number; to: number; at: number };
type Span = { start: number; end: number; low: number; high: number };

/** Keeps the distance other things have to each other: halfway between two of them, or as far past one as those two are apart. */
function snapGap(moving: Span, others: readonly Span[], reach: number): { shift: number; gaps: Omit<Gap, "axis">[] } | null {
  const row = others.filter(({ low, high }) => low < moving.high && high > moving.low).toSorted((a, b) => a.start - b.start);
  const size = moving.end - moving.start;
  let best: ReturnType<typeof snapGap> = null;
  let distance = reach;
  const offer = (start: number, gaps: readonly (readonly [from: number, to: number])[]) => {
    const shift = start - moving.start;
    if (Math.abs(shift) >= distance) return;
    distance = Math.abs(shift);
    best = { shift, gaps: gaps.map(([from, to]) => ({ from, to, at: (moving.low + moving.high) / 2 })) };
  };
  row.forEach((left, index) => {
    // The next one along, not one that lies partly beneath it.
    const right = row.slice(index + 1).find(({ start }) => start > left.end);
    if (!right) return;
    const gap = right.start - left.end;
    if (gap > size) {
      const start = left.end + (gap - size) / 2;
      offer(start, [[left.end, start], [start + size, right.start]]);
    }
    offer(right.end + gap, [[left.end, right.start], [right.end, right.end + gap]]);
    offer(left.start - gap - size, [[left.start - gap, left.start], [left.end, right.start]]);
  });
  return best;
}

const across = ({ x, y, w, h }: Box): Span => ({ start: x, end: x + w, low: y, high: y + h });
const down = ({ x, y, w, h }: Box): Span => ({ start: y, end: y + h, low: x, high: x + w });

/** Pulls a moving box to the middle and edges of the sheet and of whatever else lies on it, or else to equal distances. */
export function snapMove(box: Box, others: readonly Box[], sheet: Sheet, reach: number): { dx: number; dy: number; guides: Guide[]; gaps: Gap[] } {
  const x = snapAxis(box.x, box.w, [sheet.width / 2, 0, sheet.width, ...others.flatMap((other) => [other.x + other.w / 2, other.x, other.x + other.w])], reach);
  const y = snapAxis(box.y, box.h, [sheet.height / 2, 0, sheet.height, ...others.flatMap((other) => [other.y + other.h / 2, other.y, other.y + other.h])], reach);
  const gapX = x.at === null ? snapGap(across(box), others.map(across), reach) : null;
  const gapY = y.at === null ? snapGap(down(box), others.map(down), reach) : null;
  return {
    dx: gapX?.shift ?? x.shift,
    dy: gapY?.shift ?? y.shift,
    guides: [...(x.at === null ? [] : [{ axis: "x" as const, at: x.at }]), ...(y.at === null ? [] : [{ axis: "y" as const, at: y.at }])],
    gaps: [...(gapX?.gaps.map((gap) => ({ axis: "x" as const, ...gap })) ?? []), ...(gapY?.gaps.map((gap) => ({ axis: "y" as const, ...gap })) ?? [])],
  };
}

/** Equal distances between three or more: the outer two stay, the others move. The shift of each, in the order given. */
export function spreadShifts(boxes: readonly Box[], axis: "x" | "y"): number[] {
  const spans = boxes.map(axis === "x" ? across : down);
  const order = spans.map((span, index) => ({ ...span, index })).toSorted((a, b) => a.start + a.end - b.start - b.end);
  const shifts = boxes.map(() => 0);
  const [first] = order;
  const last = order.at(-1);
  if (!first || !last || order.length < 3) return shifts;
  const free = last.end - first.start - order.reduce((sum, { start, end }) => sum + end - start, 0);
  let at = first.start;
  for (const { start, end, index } of order) {
    shifts[index] = at - start;
    at += end - start + free / (order.length - 1);
  }
  return shifts;
}

/** -1 is the left or top side, 1 the right or bottom one, 0 neither. */
export type Handle = { sx: -1 | 0 | 1; sy: -1 | 0 | 1 };

/** Pulling one handle by this much on the sheet. The opposite side stays where it is, also when the box is turned. */
export function resize(box: Turned, { sx, sy }: Handle, by: Point, { keepRatio, min }: { keepRatio: boolean; min: number }): Box {
  const pull = turn(by, -box.rotate);
  let w = Math.max(min, box.w + sx * pull.x);
  let h = Math.max(min, box.h + sy * pull.y);
  if (keepRatio && sx !== 0 && sy !== 0) {
    const scale = Math.max(min / box.w, min / box.h, (w / box.w + h / box.h) / 2);
    w = box.w * scale;
    h = box.h * scale;
  }
  const shift = turn({ x: (sx * (w - box.w)) / 2, y: (sy * (h - box.h)) / 2 }, box.rotate);
  const center = middle(box);
  return { x: center.x + shift.x - w / 2, y: center.y + shift.y - h / 2, w, h };
}

/** Everything in a selection grows from the corner opposite the one that is pulled. */
export function scaleAll<T extends Box>(boxes: readonly T[], frame: Box, { sx, sy }: Handle, by: Point, min: number): { scale: number; boxes: T[] } {
  const smallest = Math.min(...boxes.flatMap(({ w, h }) => [w, h]));
  const scale = Math.max(min / smallest, (1 + (sx * by.x) / frame.w + 1 + (sy * by.y) / frame.h) / 2);
  const anchor = { x: sx > 0 ? frame.x : frame.x + frame.w, y: sy > 0 ? frame.y : frame.y + frame.h };
  return { scale, boxes: boxes.map((box) => ({ ...box, x: anchor.x + (box.x - anchor.x) * scale, y: anchor.y + (box.y - anchor.y) * scale, w: box.w * scale, h: box.h * scale })) };
}

const QUARTER = 45;
const NEAR = 4;
/** The turn that points the handle above the box at the pointer; close to upright or diagonal it clicks in. */
export function turnTo(box: Box, pointer: Point): number {
  const center = middle(box);
  const degrees = (Math.atan2(pointer.y - center.y, pointer.x - center.x) * 180) / Math.PI + 90;
  const nearest = Math.round(degrees / QUARTER) * QUARTER;
  const chosen = Math.abs(degrees - nearest) <= NEAR ? nearest : Math.round(degrees);
  return ((((chosen + 180) % 360) + 360) % 360) - 180;
}

export type Edge = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** How far a box has to move to line up inside another. */
export function alignShift(box: Box, frame: Box, edge: Edge): Point {
  switch (edge) {
    case "left":
      return { x: frame.x - box.x, y: 0 };
    case "center":
      return { x: frame.x + (frame.w - box.w) / 2 - box.x, y: 0 };
    case "right":
      return { x: frame.x + frame.w - box.w - box.x, y: 0 };
    case "top":
      return { x: 0, y: frame.y - box.y };
    case "middle":
      return { x: 0, y: frame.y + (frame.h - box.h) / 2 - box.y };
    case "bottom":
      return { x: 0, y: frame.y + frame.h - box.h - box.y };
  }
}
