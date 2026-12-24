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
