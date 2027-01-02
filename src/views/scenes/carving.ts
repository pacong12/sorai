/**
 * Javanese wood carving (T-134), as strings of SVG: vines that curl around a flower, with leaves on their outside.
 * The page draws them flat (src/views/scenes/gebyok.tsx); scripts/render-gebyok.ts turns the same lines into relief for the 3D tour.
 */
export type Wood = { raised: string; cut: string };

const n = (value: number) => String(Math.round(value * 10) / 10);
const TURN = Math.PI * 2;
/** Cuts in wood are never thinner than this. */
const line = (width: number) => n(Math.max(1.1, width));

export const leaf = ({ raised, cut }: Wood, x: number, y: number, angle: number, length: number, side: 1 | -1 = 1): string => {
  const l = length;
  const vein = (q: number) => `M${n(l * 0.14)} ${n(-l * (0.06 + q))}Q${n(l * 0.5)} ${n(-l * (0.24 + q))} ${n(l * 0.84)} ${n(-l * (0.02 + q * 0.8))}`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n((angle * 360) / TURN)})${side < 0 ? " scale(1 -1)" : ""}"><path d="M0 0C${n(l * 0.15)} ${n(-l * 0.5)} ${n(l * 0.75)} ${n(-l * 0.5)} ${n(l)} ${n(l * 0.12)}C${n(l * 0.7)} ${n(-l * 0.02)} ${n(l * 0.35)} ${n(l * 0.28)} 0 0Z" fill="${raised}"/><path d="${vein(0)}${vein(0.13)}" fill="none" stroke="${cut}" stroke-width="${line(l * 0.035)}"/></g>`;
};

export const bloom = ({ raised, cut }: Wood, x: number, y: number, size: number, petals = 8): string => {
  const ring = (at: number, turn: number) =>
    Array.from({ length: petals }, (_, i) => `<ellipse cx="${n(size * at * 0.62)}" rx="${n(size * at * 0.42)}" ry="${n(size * at * 0.23)}" transform="rotate(${n(((i + turn) * 360) / petals)})"/>`).join("");
  return `<g transform="translate(${n(x)} ${n(y)})" fill="${raised}" stroke="${cut}" stroke-width="${line(size * 0.045)}">${ring(1, 0)}${ring(0.62, 0.5)}<circle r="${n(size * 0.24)}"/></g>`;
};

type Curl = { x: number; y: number; angle: number; radius: number; side: 1 | -1; width: number; turns?: number; leaves?: number };
/** A vine that starts at x, y in the direction of `angle` and winds itself up. */
export const curl = (wood: Wood, { x, y, angle, radius, side, width, turns = 1.35, leaves = 11 }: Curl): string => {
  const [cx, cy] = [x + Math.cos(angle + (side * TURN) / 4) * radius, y + Math.sin(angle + (side * TURN) / 4) * radius];
  const at = (u: number) => {
    const reach = radius * (1 - u) ** 0.85 * 0.86 + radius * 0.14;
    const turn = angle - (side * TURN) / 4 + side * u * turns * TURN;
    return [cx + Math.cos(turn) * reach, cy + Math.sin(turn) * reach, turn] as const;
  };
  const STEPS = 24;
  const way = Array.from({ length: STEPS }, (_, i) => at(i / STEPS));
  const path = (from: number, to: number) => way.slice(from, to).map(([px, py], i) => `${i ? "L" : "M"}${n(px)} ${n(py)}`).join("");
  const grown = Array.from({ length: leaves }, (_, i) => {
    const u = (i / leaves) * 0.8;
    const [px, py, turn] = at(u);
    return leaf(wood, px, py, turn + side * 0.62, radius * (0.86 - u * 0.6), side);
  }).join("");
  const stem = (from: number, to: number, part: number) => `<path d="${path(from, to)}" stroke-width="${n(width * part)}"/>`;
  return `${grown}<g fill="none" stroke="${wood.raised}" stroke-linecap="round" stroke-linejoin="round">${stem(0, 9, 1)}${stem(8, 17, 0.75)}${stem(16, 24, 0.5)}</g><path d="${path(0, 20)}" fill="none" stroke="${wood.cut}" stroke-width="${line(width * 0.13)}"/>${bloom(wood, cx, cy, radius * 0.36, 7)}`;
};

/** The same carving gets the same name, so that it can be in one page many times. */
const nameOf = (art: string) => {
  let sum = 5381;
  for (let i = 0; i < art.length; i++) sum = (sum * 33 + art.charCodeAt(i)) % 4294967296;
  return `half-${sum.toString(36)}`;
};
const mirrored = (width: number, half: string) => {
  const name = nameOf(half);
  return `<g id="${name}">${half}</g><use href="#${name}" transform="translate(${n(width)} 0) scale(-1 1)"/>`;
};
const rim = ({ raised }: Wood, w: number, h: number, b: number) => `<rect x="${n(b / 2)}" y="${n(b / 2)}" width="${n(w - b)}" height="${n(h - b)}" fill="none" stroke="${raised}" stroke-width="${n(b)}"/>`;

/** The tree of life: pairs of vines on one stem. */
export const tree = (wood: Wood, w: number, h: number, rows: number, leaves = 11): string => {
  const step = h / rows;
  const radius = Math.min(w * 0.215, step * 0.4);
  const rowsAt = Array.from({ length: rows }, (_, i) => h - step * i - step * 0.12);
  const half = rowsAt.map((y) => [
    curl(wood, { x: w / 2, y, angle: -Math.PI / 2 - 0.25, radius, side: -1, width: w * 0.03, leaves }),
    leaf(wood, w * 0.5, y - step * 0.4, -Math.PI * 0.72, step * 0.3, -1),
    leaf(wood, w * 0.13, y + step * 0.04, -Math.PI * 0.5, Math.min(step * 0.34, w * 0.24), -1),
    leaf(wood, w * 0.05, y - step * 0.3, -1.2, Math.min(step * 0.24, w * 0.2), 1),
    leaf(wood, w * 0.36, y + step * 0.02, 2.6, Math.min(step * 0.24, w * 0.2), 1),
    leaf(wood, w * 0.08, y - step * 0.82, Math.PI * 0.42, step * 0.24, 1),
    leaf(wood, w * 0.3, y - step * 0.84, Math.PI * 1.12, step * 0.26, 1),
    leaf(wood, w * 0.3, y - step * 0.84, -0.1, step * 0.2, -1),
  ].join("")).join("");
  const blooms = rowsAt.map((y) => bloom(wood, w / 2, y - step * 0.74, w * 0.1, 9)).join("");
  return `${mirrored(w, half)}<path d="M${n(w / 2)} ${n(h)}V0" stroke="${wood.raised}" stroke-width="${n(w * 0.036)}"/>${blooms}${rim(wood, w, h, w * 0.035)}`;
};

/** Runs above the doors, from the flower in the middle to both sides. */
export const frieze = (wood: Wood, w: number, h: number, count: number, leaves = 11): string => {
  const step = w / 2 / count;
  const half = Array.from({ length: count }, (_, i) => {
    const x = w / 2 - i * step;
    const up = i % 2 ? 1 : -1;
    return [
      curl(wood, { x: x - step * 0.05, y: h / 2 - up * h * 0.3, angle: Math.PI, radius: Math.min(h * 0.29, step * 0.45), side: up < 0 ? 1 : -1, width: h * 0.055, turns: 1.25, leaves }),
      leaf(wood, x - step * 0.9, h / 2 + up * h * 0.05, Math.PI + up * 0.5, h * 0.38, up),
      leaf(wood, x - step * 0.86, h / 2 + up * h * 0.36, Math.PI - up * 0.2, h * 0.3, up < 0 ? 1 : -1),
    ].join("");
  }).join("");
  return `${mirrored(w, half)}${bloom(wood, w / 2, h / 2, h * 0.36, 10)}${rim(wood, w, h, h * 0.05)}`;
};

/** The outline of the crest, for its rim and for what fills it. */
export const crestLine = (w: number, h: number): string => {
  const p = (x: number, y: number) => `${n(w * x)} ${n(h * y)}`;
  return `M${p(0, 1)}C${p(0.05, 0.62)} ${p(0.14, 0.8)} ${p(0.22, 0.56)}C${p(0.28, 0.36)} ${p(0.36, 0.5)} ${p(0.42, 0.24)}Q${p(0.47, 0.16)} ${p(0.5, 0)}Q${p(0.53, 0.16)} ${p(0.58, 0.24)}C${p(0.64, 0.5)} ${p(0.72, 0.36)} ${p(0.78, 0.56)}C${p(0.86, 0.8)} ${p(0.95, 0.62)} ${p(1, 1)}Z`;
};
/** Stands on top of the doors like a mountain. `id` names its outline, once in a document. */
export const crest = (wood: Wood, w: number, h: number, id: string, leaves = 11): string => {
  const vine = (x: number, y: number, angle: number, radius: number, width: number) => curl(wood, { x: w * x, y: h * y, angle, radius: h * radius, side: -1, width: h * width, leaves });
  const blade = (x: number, y: number, angle: number, length: number, side: 1 | -1 = -1) => leaf(wood, w * x, h * y, angle, h * length, side);
  const half = [
    vine(0.455, 0.76, -1.5, 0.23, 0.031), vine(0.25, 0.85, -1.5, 0.15, 0.026), vine(0.125, 0.94, -1.5, 0.08, 0.018), vine(0.49, 0.5, -1.75, 0.1, 0.02),
    ...Array.from({ length: 9 }, (_, i) => blade(0.47 - i * 0.043, 0.3 + i * 0.075 + (i % 2) * 0.03, -2.5 - (i % 3) * 0.35, 0.15, i % 2 ? 1 : -1)),
    blade(0.5, 0.5, -2.2, 0.26), blade(0.5, 0.36, -2, 0.2), blade(0.31, 0.72, -1.9, 0.2), blade(0.2, 0.86, -2.3, 0.2), blade(0.12, 0.95, -2.5, 0.16), blade(0.42, 1, -2.6, 0.17, 1), blade(0.3, 1, -2.5, 0.15, 1), blade(0.4, 0.52, -2.6, 0.16),
  ].join("");
  const outline = crestLine(w, h);
  return `<clipPath id="${id}"><path d="${outline}" visibility="visible"/></clipPath><g clip-path="url(#${id})">${mirrored(w, half)}${bloom(wood, w / 2, h * 0.7, h * 0.17, 12)}${bloom(wood, w / 2, h * 0.3, h * 0.08, 8)}<path d="${outline}" fill="none" stroke="${wood.raised}" stroke-width="${n(h * 0.07)}"/><path d="M0 ${n(h * 0.982)}H${n(w)}" stroke="${wood.raised}" stroke-width="${n(h * 0.036)}"/></g>`;
};

/** A border of leaves around a photo, `b` wide, with a flower in each corner. */
export const border = (wood: Wood, w: number, h: number, b: number): string => {
  const beside = Math.max(3, Math.round((w / 2 - b) / (b * 0.56)));
  const down = Math.round((h - b * 2) / (b * 0.7));
  const half = [
    ...[b * 0.5, h - b * 0.5].flatMap((y) => Array.from({ length: beside }, (_, i) => leaf(wood, w / 2 - b * 0.33 - i * b * 0.56, y + (i % 2 ? 1 : -1) * b * 0.22, Math.PI + (i % 2 ? 0.5 : -0.5), b * 0.9, i % 2 ? -1 : 1))),
    ...Array.from({ length: down }, (_, i) => leaf(wood, b * (0.5 + (i % 2 ? 0.2 : -0.2)), h - b - i * b * 0.7, -Math.PI / 2 + (i % 2 ? 0.5 : -0.5), b * 0.95, i % 2 ? 1 : -1)),
    ...[b * 0.5, h - b * 0.5].map((y) => bloom(wood, b * 0.5, y, b * 0.5, 8)),
  ].join("");
  const t = b * 0.16;
  const edge = (inset: number) => `<rect x="${n(inset)}" y="${n(inset)}" width="${n(w - inset * 2)}" height="${n(h - inset * 2)}"/>`;
  return `${mirrored(w, half)}${[b * 0.5, h - b * 0.5].map((y) => bloom(wood, w / 2, y, b * 0.48, 10)).join("")}<g fill="none" stroke="${wood.raised}" stroke-width="${n(t)}">${edge(t / 2)}${edge(b - t / 2)}</g>`;
};
