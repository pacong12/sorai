import { encode, QrCodeDataType } from "uqr";

/** T-081: shapes for the QR code of a page. The three corner squares and the middle of every dot stay as they are, because that is what a phone reads. */
export const QR_SHAPES = ["classic", "heart", "circle", "hearts", "flowers"] as const;
export type QrShape = (typeof QR_SHAPES)[number];
export const isQrShape = (value: unknown): value is QrShape => QR_SHAPES.some((shape) => shape === value);

export type QrArt = {
  /** Side of the square drawing, white edge included. */
  size: number;
  /** Turns and moves the code into the drawing. */
  transform: string;
  /** The code itself. */
  code: string;
  /** Dots around it that only complete the shape. */
  filling: string;
};

type Cell = (x: number, y: number) => boolean;

const EDGE = 4;
/** White kept between the code and the filling, in dots. */
const GAP = 1;
const FINDER = 7;
const ROUND = 0.5;
const KAPPA = 0.4477;

const n = (value: number) => Number(value.toFixed(3));

/** A dot that joins its neighbours and is round where it has none. */
function softDot(x: number, y: number, on: Cell): string {
  const [up, right, down, left] = [on(x, y - 1), on(x + 1, y), on(x, y + 1), on(x - 1, y)];
  const corner = (free: boolean) => (free ? ROUND : 0);
  const [a, b, c, d] = [corner(!up && !left), corner(!up && !right), corner(!down && !right), corner(!down && !left)];
  const k = (radius: number) => n(radius * KAPPA);
  return `M${n(x + a)} ${y}H${n(x + 1 - b)}C${n(x + 1 - k(b))} ${y} ${x + 1} ${n(y + k(b))} ${x + 1} ${n(y + b)}V${n(y + 1 - c)}C${x + 1} ${n(y + 1 - k(c))} ${n(x + 1 - k(c))} ${y + 1} ${n(x + 1 - c)} ${y + 1}H${n(x + d)}C${n(x + k(d))} ${y + 1} ${x} ${n(y + 1 - k(d))} ${x} ${n(y + 1 - d)}V${n(y + a)}C${x} ${n(y + k(a))} ${n(x + k(a))} ${y} ${n(x + a)} ${y}Z`;
}

/** Drawn around the middle of the dot, so that is always dark; a little space keeps neighbours apart. */
const heartDot = (x: number, y: number) => `M${n(x + 0.5)} ${n(y + 0.98)}C${n(x + 0.2)} ${n(y + 0.74)} ${n(x + 0.03)} ${n(y + 0.56)} ${n(x + 0.03)} ${n(y + 0.32)}C${n(x + 0.03)} ${n(y)} ${n(x + 0.4)} ${n(y - 0.02)} ${n(x + 0.5)} ${n(y + 0.24)}C${n(x + 0.6)} ${n(y - 0.02)} ${n(x + 0.97)} ${n(y)} ${n(x + 0.97)} ${n(y + 0.32)}C${n(x + 0.97)} ${n(y + 0.56)} ${n(x + 0.8)} ${n(y + 0.74)} ${n(x + 0.5)} ${n(y + 0.98)}Z`;

const disc = (x: number, y: number, radius: number) => `M${n(x - radius)} ${n(y)}a${radius} ${radius} 0 1 0 ${n(radius * 2)} 0a${radius} ${radius} 0 1 0 ${n(-radius * 2)} 0Z`;
/** Four petals that meet in the middle. */
const flowerDot = (x: number, y: number) => [[0.29, 0.29], [0.71, 0.29], [0.29, 0.71], [0.71, 0.71]].map(([dx = 0, dy = 0]) => disc(x + dx, y + dy, 0.25)).join("") + disc(x + 0.5, y + 0.5, 0.24);

const box = (x: number, y: number, side: number, radius: number, isHole = false) => {
  const r = radius;
  const s = n(side - 2 * r);
  return isHole
    ? `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${s}a${r} ${r} 0 0 0 ${r} ${r}h${s}a${r} ${r} 0 0 0 ${r} ${-r}v${-s}a${r} ${r} 0 0 0 ${-r} ${-r}Z`
    : `M${x + r} ${y}h${s}a${r} ${r} 0 0 1 ${r} ${r}v${s}a${r} ${r} 0 0 1 ${-r} ${r}h${-s}a${r} ${r} 0 0 1 ${-r} ${-r}v${-s}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
};
const finder = (x: number, y: number) => box(x, y, FINDER, 2) + box(x + 1, y + 1, FINDER - 2, 1.2, true) + box(x + 2, y + 2, FINDER - 4, 1);

/** The same dots every time, so the code does not flicker between two drawings. */
const scattered: Cell = (x, y) => ((Math.imul(x + 101, 73856093) ^ Math.imul(y + 211, 19349663)) >>> 7) % 100 < 50;

function dots(from: number, to: number, on: Cell, draw: (x: number, y: number) => string): string {
  let path = "";
  for (let y = from; y < to; y++) for (let x = from; x < to; x++) if (on(x, y)) path += draw(x, y);
  return path;
}

export function qrArt(text: string, shape: QrShape): QrArt {
  // "M" keeps the dots of a long address large enough for a small card.
  const { data, types, size: side } = encode(text, { ecc: "M", border: 0 });
  const isFinder: Cell = (x, y) => (y < FINDER && (x < FINDER || x >= side - FINDER)) || (y >= side - FINDER && x < FINDER);
  const on: Cell = (x, y) => !isFinder(x, y) && data[y]?.[x] === true;
  const soft = (cells: Cell) => (x: number, y: number) => softDot(x, y, cells);
  const fancy = shape === "hearts" ? heartDot : shape === "flowers" ? flowerDot : undefined;
  // The dots that measure the code stay plain; some readers count along them.
  const isMeasure: Cell = (x, y) => types[y]?.[x] === QrCodeDataType.Timing || types[y]?.[x] === QrCodeDataType.Alignment;
  const drawDot = (x: number, y: number) => (fancy && !isMeasure(x, y) ? fancy(x, y) : softDot(x, y, fancy ? (nx, ny) => on(nx, ny) && isMeasure(nx, ny) : on));
  const code = finder(0, 0) + finder(side - FINDER, 0) + finder(0, side - FINDER) + dots(0, side, on, drawDot);
  const isNear: Cell = (x, y) => x >= -GAP && x < side + GAP && y >= -GAP && y < side + GAP;
  const middle = side / 2;

  if (shape === "circle") {
    const radius = Math.ceil(Math.hypot(middle, middle)) + 1;
    const around: Cell = (x, y) => !isNear(x, y) && Math.hypot(x + 0.5 - middle, y + 0.5 - middle) <= radius && scattered(x, y);
    const size = 2 * (radius + EDGE);
    return { size, transform: `translate(${n(size / 2 - middle)} ${n(size / 2 - middle)})`, code, filling: dots(Math.floor(middle - radius), Math.ceil(middle + radius), around, soft(around)) };
  }
  if (shape === "heart") {
    // A square on its corner with a half circle on each upper side is a heart.
    const inLobe: Cell = (x, y) => (y < 0 && Math.hypot(x + 0.5 - middle, y + 0.5) <= middle) || (x < 0 && Math.hypot(x + 0.5, y + 0.5 - middle) <= middle);
    const around: Cell = (x, y) => !isNear(x, y) && inLobe(x, y) && scattered(x, y);
    const half = side / Math.SQRT2;
    // Half a diagonal plus the part of the circle that sticks out beyond it.
    const reach = half / 2 + middle;
    const height = half + reach;
    const size = Math.ceil(2 * Math.max(reach, height / 2) + 2 * EDGE);
    const top = (size - height) / 2 + (reach - half);
    return { size, transform: `translate(${n(size / 2)} ${n(top)}) rotate(45)`, code, filling: dots(-side, side, around, soft(around)) };
  }
  const size = side + 2 * EDGE;
  return { size, transform: `translate(${EDGE} ${EDGE})`, code, filling: "" };
}
