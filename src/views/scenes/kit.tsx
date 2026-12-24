import type { Child } from "hono/jsx";

/** One sheet of the scene, drawn on a stage 900 wide and 520 high whose middle is x = 0. Phones show about x = ±215. */
export type Sheet = {
  /** 0 is the horizon, 5 is right in front of the reader. Flat scenes ignore it. */
  depth: 0 | 1 | 2 | 3 | 4 | 5;
  art: Child;
};

export const range = (count: number) => Array.from({ length: count }, (_, index) => index);

export function At({ x, y, s = 1, r = 0, children }: { x: number; y: number; s?: number; r?: number; children: Child }) {
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>;
}

/** The drawing and its mirror image on the other side of x = 0. */
export function Both({ children }: { children: Child }) {
  return (
    <>
      <g>{children}</g>
      <g transform="scale(-1 1)">{children}</g>
    </>
  );
}

/** Ground that keeps going past the stage, so wide screens never see its end. */
export function Ground({ y, fill }: { y: number; fill: string }) {
  return <rect x="-2400" y={y} width="4800" height={900} fill={fill} />;
}

/** A wavy ridge that repeats across every screen width. */
export function Ridge({ y, height, step, fill }: { y: number; height: number; step: number; fill: string }) {
  const start = -Math.ceil(2400 / step) * step;
  const waves = range(Math.ceil(4800 / step)).map(() => `q${step / 4} ${-height} ${step / 2} 0t${step / 2} 0`);
  return <path d={`M${start} ${y}${waves.join("")}V1400H${start}Z`} fill={fill} />;
}

type FlowerProps = { petals?: number; petal: string; heart: string; edge?: string };

/** Radius 20, centered on 0,0. */
export function Flower({ petals = 5, petal, heart, edge }: FlowerProps) {
  const width = petals > 6 ? 5 : 8.4;
  return (
    <>
      {range(petals).map((i) => (
        <ellipse cx="0" cy="-11.5" rx={width} ry="9.5" fill={petal} stroke={edge} stroke-width={edge ? 1 : undefined} transform={`rotate(${(i * 360) / petals})`} />
      ))}
      <circle r="4.6" fill={heart} />
    </>
  );
}

/** Marigold: rings of small petals, radius about 20. */
export function Marigold({ outer, inner }: { outer: string; inner: string }) {
  return (
    <>
      {range(12).map((i) => <circle cx="0" cy="-14" r="6" fill={outer} transform={`rotate(${i * 30})`} />)}
      {range(8).map((i) => <circle cx="0" cy="-7" r="5" fill={inner} transform={`rotate(${i * 45})`} />)}
      <circle r="5" fill={outer} />
    </>
  );
}

export function Leaf({ fill }: { fill: string }) {
  return <path d="M0 0C14-10 18-30 0-46C-18-30-14-10 0 0Z" fill={fill} />;
}

const HANGING_SHAPES = {
  ball: "M0 4C30 4 46 26 46 50S30 96 0 96S-46 74-46 50S-30 4 0 4Z",
  lantern: "M0 6H18C46 18 54 34 54 50S46 82 18 94H0H-18C-46 82-54 66-54 50S-46 18-18 6Z",
  fanous: "M0 0C6 12 26 16 26 28L42 40L30 84H16V96H-16V84H-30L-42 40L-26 28C-26 16-6 12 0 0Z",
  bell: "M0 4C26 4 30 30 32 52C34 70 46 76 46 86H-46C-46 76-34 70-32 52C-30 30-26 4 0 4Z",
  star: "M0 2L12 36H48L19 57L30 92L0 70L-30 92L-19 57L-48 36H-12Z",
} as const;

export type Hanging = { shape: keyof typeof HANGING_SHAPES; fills: readonly [string, string]; cap: string };

/**
 * Honeycomb paper decoration: the same silhouette turned around its middle, so it has real volume and can spin.
 * The angles are set in styles.css because the page's CSP forbids style attributes.
 */
export function Honeycomb({ shape, fills, cap }: Hanging) {
  return (
    <div class="honeycomb">
      {range(8).map((i) => (
        <svg viewBox="-56 0 112 100">
          <path d={HANGING_SHAPES[shape]} fill={fills[i % 2]} />
        </svg>
      ))}
      <svg viewBox="-56 0 112 100" class="honeycomb-cap">
        <rect x="-14" y="0" width="28" height="7" rx="2" fill={cap} />
        <path d="M-10 93H10L6 100H-6Z" fill={cap} />
      </svg>
    </div>
  );
}
