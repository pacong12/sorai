import type { Child } from "hono/jsx";
import { At, Both, Leaf, range } from "./kit";

type Tones = readonly [outer: string, middle: string, inner: string];
const PINK: Tones = ["#f7bfc9", "#ec97a8", "#cf607a"];
const CREAM: Tones = ["#fdeee6", "#f6d5cb", "#e3a79f"];
const RED: Tones = ["#dd6b83", "#c24a66", "#96304a"];
const SAGE = "#7d9b76";
const MIST = "#a5bd99";

/** A garden rose from above, radius about 20. */
export function Rose({ tones: [outer, middle, inner] }: { tones: Tones }) {
  return (
    <>
      {range(5).map((i) => <circle cy="-9" r="10.5" fill={outer} stroke={middle} stroke-width=".8" transform={`rotate(${i * 72})`} />)}
      {range(5).map((i) => <circle cy="-5" r="7.5" fill={middle} stroke={inner} stroke-width=".6" transform={`rotate(${36 + i * 72})`} />)}
      <circle r="6" fill={inner} />
      <path d="M-3.4 1C-4-4 3-5 4-1C5 4-2 5-3 2C-3-1 1-2 1.5 0" fill="none" stroke={outer} stroke-width="1.3" stroke-linecap="round" />
    </>
  );
}

export function RoseCluster({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      {[-70, -20, 40, 95, 150, 215].map((r) => <g transform={`rotate(${r})`}><Leaf fill={r % 20 ? SAGE : MIST} /></g>)}
      <At x={-15} y={5} s={1.05}><Rose tones={PINK} /></At>
      <At x={14} y={-8} s={1.15}><Rose tones={RED} /></At>
      <At x={10} y={17} s={0.85}><Rose tones={CREAM} /></At>
    </g>
  );
}

/** Opens in its turn: src/rose-garden.css gives every step its own delay. */
export const Bloom = ({ step, children }: { step: number; children: Child }) => <g class={`bloom bloom-${step}`}>{children}</g>;

type Flowers = readonly (readonly [x: number, y: number, s: number])[];
const Blooms = ({ at }: { at: Flowers }) => <>{at.map(([x, y, s], i) => <At x={x} y={y}><Bloom step={i}><RoseCluster s={s} /></Bloom></At>)}</>;

/** A leafy stem that draws itself. */
const Vine = ({ d, width = 3 }: { d: string; width?: number }) => <path class="vine" pathLength="1" d={d} fill="none" stroke={SAGE} stroke-width={width} stroke-linecap="round" />;

/** Facing right, feet at 0,0. */
function Dove() {
  return (
    <>
      <path d="M-20-10C-34-6-46 2-54 0C-48-8-38-18-26-22Z" fill="#f3ece8" stroke="#cdbcb6" stroke-width="1.2" />
      <path d="M-28-18C-20-34 0-34 8-40C10-52 26-54 30-44L38-40L29-38C28-20 14-4-4-4C-16-4-26-8-28-18Z" fill="#ffffff" stroke="#cdbcb6" stroke-width="1.2" />
      <circle cx="23" cy="-45" r="1.7" fill="#43302f" />
      <path d="M29-44L38-40L29-39Z" fill="#e39aa5" />
      <path d="M-4-5V1M4-6V1" stroke="#e39aa5" stroke-width="2" />
      <At x={2} y={-28}>
        <g class="dove-wing"><path d="M4 0C-8-6-30-4-42 10C-28 16-6 16 4 4Z" fill="#fbf6f3" stroke="#cdbcb6" stroke-width="1.2" /><path d="M-30 8C-20 8-10 6-4 2M-22 12C-14 12-6 10 0 5" fill="none" stroke="#dccfca" stroke-width="1.2" /></g>
      </At>
    </>
  );
}

function Butterfly({ fill, spot }: { fill: string; spot: string }) {
  const wing = <path d="M0 0C10-24 34-28 34-12C34-2 18 2 4 2C20 4 26 16 18 22C10 26 2 12 0 4Z" fill={fill} stroke={spot} stroke-width="1.5" />;
  return (
    <>
      <g class="wing">{wing}</g>
      <g transform="scale(-1 1)"><g class="wing">{wing}</g></g>
      <path d="M0-8V14M0-8Q-4-18-8-20M0-8Q4-18 8-20" fill="none" stroke="#43302f" stroke-width="2" stroke-linecap="round" />
    </>
  );
}

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];

/** Who visits the gate: a pair of doves for a couple, butterflies on any other day. */
export const rosesProps = (occasion: string): Child =>
  !occasion || COUPLES.includes(occasion) ? (
    <Both>
      <At x={-40} y={104} s={0.95}><g class="dove"><Dove /></g></At>
    </Both>
  ) : (
    <>
      {([[-96, 96, 0.8, "#f6c25b", "#b9772a"], [84, 60, 0.95, "#9fb8e8", "#5d78b5"], [-10, 250, 0.7, "#f3a6b4", "#b94560"], [186, 210, 0.75, "#f6c25b", "#b9772a"], [-196, 236, 0.85, "#9fb8e8", "#5d78b5"]] as const).map(([x, y, s, fill, spot], i) => (
        <At x={x} y={y} s={s}><g class={`butterfly butterfly-${i % 3}`}><Butterfly fill={fill} spot={spot} /></g></At>
      ))}
    </>
  );

const leaves = (at: readonly (readonly [number, number, number])[], s: number) => at.map(([x, y, r], i) => <At x={x} y={y} r={r} s={s}><Leaf fill={i % 2 ? SAGE : MIST} /></At>);

const heading = (
  <svg viewBox="-120 0 240 56" class="h-14">
    <Both>
      <Vine d="M14 34C36 42 52 20 72 28C90 34 98 22 114 24" width={2.4} />
      {leaves([[34, 36, 130], [50, 28, 20], [68, 27, 140], [84, 31, 40], [100, 26, 120]], 0.36)}
      <At x={76} y={25}><Bloom step={3}><g transform="scale(.42)"><Rose tones={PINK} /></g></Bloom></At>
    </Both>
    <At x={0} y={30}><Bloom step={0}><RoseCluster s={0.62} /></Bloom></At>
  </svg>
);

/** One ring of five round petals. */
const petals = (radius: number, turn: number) => {
  const [first, ...rest] = range(6).map((i) => {
    const angle = ((turn + i * 72) * Math.PI) / 180;
    return `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
  });
  const arc = (radius * 0.68).toFixed(1);
  return `M${first}${rest.map((point) => `A${arc} ${arc} 0 0 1 ${point}`).join("")}Z`;
};

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d={petals(14, 0)} />
      <path d={petals(8.5, 36)} />
      <path d="M-3.4 1C-4-4 3-5 4-1C5 4-2 5-3 2C-3-1 1-2 1.5 0" />
    </g>
  </svg>
);

/** A garland hung in bows across the whole width. */
const band = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice" class="h-23 w-full">
    {range(11).map((i) => (
      <At x={(i - 5) * 240} y={6}>
        <path d="M-120 0Q0 92 120 0" fill="none" stroke={SAGE} stroke-width="3" />
        {range(9).map((n) => {
          const t = (n + 0.5) / 9;
          return <At x={-120 + 240 * t} y={184 * t * (1 - t)} r={n % 2 ? 150 : 200} s={0.52}><Leaf fill={n % 2 ? SAGE : MIST} /></At>;
        })}
        <At x={0} y={44}><RoseCluster s={0.66} /></At>
        <At x={-62} y={32}><g transform="scale(.62)"><Rose tones={CREAM} /></g></At>
        <At x={62} y={32}><g transform="scale(.62)"><Rose tones={PINK} /></g></At>
        <At x={-120} y={2}><RoseCluster s={0.5} /></At>
      </At>
    ))}
  </svg>
);

/** The garden behind a low fence, with the gate the guest came in through. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <path d="M-450 150Q-300 96-150 140T150 140T450 130V190H-450Z" fill="#dfe8d6" />
    <path d="M-62 190V92C-62 14 62 14 62 92V190" fill="none" stroke="#e3d3c8" stroke-width="7" />
    <Both>
      <path d="M84 150H450M84 170H450" stroke="#e3d3c8" stroke-width="6" />
      {range(14).map((i) => <path d={`M${86 + i * 27} 190V138L${92 + i * 27} 130L${98 + i * 27} 138V190Z`} fill="#fffdfa" stroke="#e3d3c8" stroke-width="1.5" />)}
      <Blooms at={[[62, 172, 0.55], [63, 140, 0.42], [62, 106, 0.5], [54, 68, 0.46], [34, 44, 0.44]]} />
      {range(7).map((i) => <At x={96 + i * 58} y={184 - (i % 2) * 8}><Bloom step={2 + i}><RoseCluster s={i % 2 ? 0.75 : 0.95} /></Bloom></At>)}
    </Both>
    <At x={0} y={33}><Bloom step={6}><RoseCluster s={0.55} /></Bloom></At>
  </svg>
);

const arch = {
  name: "rose-arch",
  box: "0 0 300 400",
  over: (
    <>
      <path d="M17 393V150A133 133 0 0 1 283 150V393Z" fill="none" stroke="#fffdfa" stroke-width="12" />
      <path d="M9 397V150A141 141 0 0 1 291 150V397Z" fill="none" stroke={SAGE} stroke-width="2.5" />
      <Vine d="M20 396C2 320 34 280 16 210C8 150 40 80 96 40C130 16 170 14 206 28" width={4} />
      {leaves([[16, 290, 60], [26, 190, -70], [70, 62, 80], [130, 20, -30], [186, 20, 100], [212, 30, 130], [288, 250, 10], [286, 270, 200]], 0.8)}
      <Blooms at={[[26, 366, 1], [16, 306, 0.66], [20, 226, 0.8], [32, 126, 0.95], [82, 52, 1.1], [150, 18, 0.72]]} />
      <At x={272} y={372}><Bloom step={3}><RoseCluster s={1.1} /></Bloom></At>
      <At x={286} y={304}><Bloom step={5}><RoseCluster s={0.62} /></Bloom></At>
    </>
  ),
};

const wreath = {
  name: "rose-wreath",
  box: "-150 -150 300 300",
  over: (
    <>
      <circle r="120" fill="none" stroke="#fffdfa" stroke-width="10" />
      <circle r="130" fill="none" stroke={SAGE} stroke-width="3" />
      {range(26).map((i) => <g transform={`rotate(${i * 13.8})`}><At x={0} y={-128} r={i % 2 ? 62 : 112} s={0.62}><Leaf fill={i % 2 ? SAGE : MIST} /></At></g>)}
      {[150, 184, 216, 248, 278, 28, 58].map((angle, i) => <g transform={`rotate(${angle}) translate(0 -126)`}><Bloom step={i}><RoseCluster s={[0.7, 0.9, 1, 0.85, 0.62, 0.66, 0.5][i] ?? 0.7} /></Bloom></g>)}
    </>
  ),
};

/** A mounted picture with roses in two corners. */
const mount = (name: string, height: number) => ({
  name,
  box: `0 0 300 ${height}`,
  art: <><rect x="4" y="4" width="292" height={height - 8} rx="6" fill="#fffdfa" stroke="#e3d3c8" stroke-width="2" /><rect x="13" y="13" width="274" height={height - 26} fill="none" stroke={SAGE} stroke-width="2" /></>,
  over: (
    <>
      <Blooms at={[[30, 34, 1], [82, 20, 0.66], [20, 88, 0.62]]} />
      <g transform={`translate(300 ${height}) rotate(180)`}><Blooms at={[[30, 34, 1], [82, 20, 0.66], [20, 88, 0.62]]} /></g>
    </>
  ),
});

/** Inside of the rose garden, as src/views/scenes/body.tsx asks of every theme. */
export const ROSE_BODY = { heading, seal, band, ending, frames: { arch, circle: wreath, portrait: mount("rose-mount", 380), polaroid: mount("rose-mount", 380), wide: mount("rose-wide", 210) } };
