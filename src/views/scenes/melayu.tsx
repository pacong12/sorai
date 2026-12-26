import type { Child } from "hono/jsx";
import { Coconut } from "./bali";
import { At, Both, Flower, Ground, Leaf, range, type Sheet } from "./kit";

const GREEN = "#0e6b57";
const DEEP = "#0a4a3d";
const MAGENTA = "#d4417a";
const MAROON = "#8e2344";
const GOLD = "#f4b63f";
const AMBER = "#c98a1c";
const CREAM = "#fff4d6";
const TIMBER = "#8a5430";
const DARK = "#5a331d";
const SKIN = "#c98b5e";
const INK = "#2a1d1a";
const SEA = "#4bb3b0";
const SAND = "#f4dfb0";

type Paint = { edge: string; panel: string; vine: string; bloom: string };
const ROSE_KITE: Paint = { edge: MAGENTA, panel: CREAM, vine: GREEN, bloom: MAGENTA };
const LEAF_KITE: Paint = { edge: GREEN, panel: CREAM, vine: MAROON, bloom: GOLD };

/** Hibiscus, the national flower: five broad petals and a long stamen. Radius about 24. */
export function Hibiscus({ petal = "#e0364f", heart = "#a31832" }: { petal?: string; heart?: string }) {
  return (
    <>
      {range(5).map((i) => (
        <g transform={`rotate(${i * 72})`}>
          <path d="M0 0C-15-5-17-21-6-24Q0-21 5-25C17-21 15-6 0 0Z" fill={petal} />
          <path d="M0-3V-17" stroke={heart} stroke-width="1.4" opacity=".6" />
        </g>
      ))}
      <circle r="6" fill={heart} />
      <path d="M0 0L14-13" stroke={GOLD} stroke-width="2.6" stroke-linecap="round" />
      {[[14, -13], [11, -15], [16, -10]].map(([x, y]) => <circle cx={x} cy={y} r="2" fill="#ffe08a" />)}
    </>
  );
}

const Raya = ({ x, y, s = 1, step = 0, petal, heart }: { x: number; y: number; s?: number; step?: number; petal?: string; heart?: string }) => (
  <At x={x} y={y}><g class={`raya step-${step % 8}`}><g transform={`scale(${s})`}><Hibiscus {...(petal && heart ? { petal, heart } : {})} /></g></g></At>
);

/** Awan larat: the vine of Malay wood carving, curling out to the right from 0,0. About 100 long. */
const Vine = ({ stroke, leaf }: { stroke: string; leaf: string }) => (
  <>
    <path d="M0 0C16-16 34-14 42-2C48 8 36 16 32 7M42-2C54-18 74-16 80-4C84 5 74 11 70 4M80-4Q90-12 100-8" fill="none" stroke={stroke} stroke-width="3" stroke-linecap="round" />
    {[[20, -11, -20, 0.36], [30, -11, 40, 0.32], [58, -14, 0, 0.36], [70, -12, 50, 0.3], [50, -8, 160, 0.3], [88, -9, 150, 0.28]].map(([x = 0, y = 0, r = 0, s = 1]) => <At x={x} y={y} r={r} s={s}><Leaf fill={leaf} /></At>)}
  </>
);

/**
 * Wau bulan, the moon kite of Kelantan, hanging from the foot of its spine at 0,0. About 352 wide and 320 high.
 * The bow on its head hums in the wind.
 */
export function Wau({ edge, panel, vine, bloom }: Paint) {
  return (
    <g transform="translate(0 -318)">
      <path d="M-3 10H3V318H-3Z" fill={TIMBER} />
      <g class="busur"><path d="M-96 34Q0-14 96 34" fill="none" stroke={TIMBER} stroke-width="5" stroke-linecap="round" /><path d="M-96 34H96" stroke={AMBER} stroke-width="1.6" /></g>
      <path d="M0 50C58 50 136 88 180 138C130 162 60 182 0 182C-60 182-130 162-180 138C-136 88-58 50 0 50Z" fill={edge} />
      <path d="M0 58C56 58 126 92 164 136C122 156 58 174 0 174C-58 174-122 156-164 136C-126 92-56 58 0 58Z" fill={GOLD} />
      <path d="M0 63C54 63 120 95 156 135C118 153 56 169 0 169C-56 169-118 153-156 135C-120 95-54 63 0 63Z" fill={panel} />
      <Both>
        <At x={27} y={112} r={6} s={0.98}><Vine stroke={vine} leaf={vine} /></At>
        <At x={25} y={142} r={2} s={0.78}><g transform="scale(1 -1)"><Vine stroke={vine} leaf={bloom} /></g></At>
        <At x={66} y={129} s={0.72}><Flower petal={edge} heart={GOLD} /></At>
        <At x={102} y={130} s={0.5}><Flower petal={bloom} heart={CREAM} /></At>
        <circle cx="134" cy="133" r="5" fill={edge} />
        <g transform="translate(180 138)"><g class="rambu"><path d="M0 0L-7 34L-2 30L1 38L5 30L10 34Z" fill={GOLD} /><circle cy="2" r="5" fill={edge} /></g></g>
      </Both>
      <circle cy="118" r="35" fill={edge} />
      <circle cy="118" r="31" fill={GOLD} />
      <At x={0} y={118} s={1.42}><Flower petals={8} petal={edge} heart={CREAM} /></At>
      <At x={0} y={118} s={0.7}><Flower petals={8} petal={CREAM} heart={bloom} /></At>
      <path d="M0 180C17 194 17 212 0 230C-17 212-17 194 0 180Z" fill={GOLD} />
      <path d="M-110 200C-100 326 100 326 110 200C78 268-78 268-110 200Z" fill={edge} />
      <path d="M-100 222C-84 306 84 306 100 222C68 274-68 274-100 222Z" fill={GOLD} />
      <path d="M-94 232C-76 300 76 300 94 232C62 278-62 278-94 232Z" fill={panel} />
      <Both>
        <At x={28} y={277} r={-14} s={0.45}><Flower petal={edge} heart={GOLD} /></At>
        <At x={54} y={266} r={-30} s={0.36}><Flower petal={vine} heart={GOLD} /></At>
        <path d="M66 262Q82 252 88 240M10 283Q18 285 20 281" fill="none" stroke={vine} stroke-width="3" stroke-linecap="round" />
      </Both>
      <At x={0} y={279} s={0.55}><Flower petal={bloom} heart={edge} /></At>
      <path d="M0 16C10 26 10 40 0 52C-10 40-10 26 0 16Z" fill={edge} />
      <circle cy="33" r="4" fill={GOLD} />
    </g>
  );
}

/** A kite on its line. Everything turns and grows around the hand that holds it, so the line never lets go. */
function Flying({ hand: [x, y], to: [dx, dy], s, r = 0, paint, step = 0 }: { hand: readonly [number, number]; to: readonly [number, number]; s: number; r?: number; paint: Paint; step?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g class={`wau step-${step}`}>
        <path d={`M0 0Q${dx * 0.7} ${dy * 0.3} ${dx} ${dy}`} fill="none" stroke={DARK} stroke-width="1.6" />
        <At x={dx} y={dy} r={r} s={s}><g class={`wau-tilt step-${step}`}><Wau {...paint} /></g></At>
      </g>
    </g>
  );
}

/** Songket: gold thread in small diamonds. */
const Songket = ({ x, y, cols, rows, gap = 9 }: { x: number; y: number; cols: number; rows: number; gap?: number }) => (
  <path d={range(rows).flatMap((row) => range(cols).map((col) => `M${x + col * gap + (row % 2 ? gap / 2 : 0)} ${y + row * gap - 2.6}l2.6 2.6l-2.6 2.6l-2.6-2.6z`)).join("")} fill={GOLD} />
);

type Look = "man" | "woman" | "boy" | "girl";
const CLOTHES: Record<Look, { shirt: string; shade: string; cloth: string; veil?: string }> = {
  man: { shirt: "#1d8a74", shade: DEEP, cloth: MAROON },
  boy: { shirt: "#e8862e", shade: "#a94f14", cloth: GREEN },
  woman: { shirt: MAGENTA, shade: "#a92a5c", cloth: MAROON, veil: "#f7c7d4" },
  girl: { shirt: "#6b4fa8", shade: "#4b3580", cloth: MAROON, veil: "#d8c9f2" },
};
/** Where somebody's raised hands are, seen from their feet. */
const HAND = [43, -150] as const;

const Face = () => (
  <>
    <path d="M1-139q3-3 6 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" />
    <path d="M9-140q2.5-2.5 4.5-.5" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" />
    <path d="M3-131Q8-127 11-132" fill="none" stroke="#7a2f2a" stroke-width="1.8" stroke-linecap="round" />
  </>
);

/** Somebody flying a kite, looking to the right; feet at 0,0 and 162 high. In baju Melayu with songket, or baju kurung. */
function Flyer({ look }: { look: Look }) {
  const { shirt, shade, cloth, veil } = CLOTHES[look];
  return (
    <g class="flyer">
      <ellipse cy="1" rx="34" ry="6" fill="#d9bd80" />
      <g class="flyer-arms"><path d="M12-108L43-150" stroke={shade} stroke-width="11" stroke-linecap="round" /><circle cx="43" cy="-150" r="6" fill={SKIN} /></g>
      {veil ? (
        <>
          <path d="M-25-40H25L30-3Q0 4-30-3Z" fill={cloth} />
          <Songket x={-20} y={-24} cols={5} rows={3} />
          <path d="M-19-116Q0-126 19-116L30-34Q0-26-30-34Z" fill={shirt} />
          <path d="M-29-41Q0-33 29-41" fill="none" stroke={GOLD} stroke-width="3" />
          {[[-9, -84], [11, -72], [-14, -58], [8, -50]].map(([x = 0, y = 0]) => <At x={x} y={y} s={0.27}><Flower petal={CREAM} heart={GOLD} /></At>)}
        </>
      ) : (
        <>
          <path d="M-16-56H16L15-4H3L0-42L-3-4H-15Z" fill={shirt} />
          <path d="M-17-3H-2M2-3H17" stroke={INK} stroke-width="5" stroke-linecap="round" />
          <path d="M-20-118Q0-128 20-118L22-74H-22Z" fill={shirt} />
          <path d="M-21-84H21L23-42Q0-36-23-42Z" fill={cloth} />
          <Songket x={-14} y={-75} cols={4} rows={4} />
          <path d="M-21-84H21" stroke={GOLD} stroke-width="3.5" />
          <path d="M3-121V-98" stroke={shade} stroke-width="3" /><circle cx="3" cy="-112" r="1.6" fill={GOLD} /><circle cx="3" cy="-104" r="1.6" fill={GOLD} />
        </>
      )}
      <g class="flyer-head">
        {veil ? (
          <>
            <path d="M-15-136C-16-158 19-160 19-138C19-126 27-114 21-104C8-96-12-97-22-105C-26-114-16-124-15-136Z" fill={veil} />
            <ellipse cx="6" cy="-137" rx="10.5" ry="11.5" fill={SKIN} />
          </>
        ) : (
          <>
            <rect x="-6" y="-128" width="12" height="12" fill="#b57a50" />
            <circle cx="2" cy="-137" r="14.5" fill={SKIN} /><circle cx="-12" cy="-135" r="3.5" fill={SKIN} />
            <path d="M-13.5-141L-11-160Q3-165 16-159L16.5-142Q2-147-13.5-141Z" fill={INK} />
          </>
        )}
        <Face />
      </g>
      <g class="flyer-arms"><path d="M-12-108L12-94L36-137" fill="none" stroke={shirt} stroke-width="12" stroke-linecap="round" stroke-linejoin="round" /><path d="M31-129L35-136" stroke={GOLD} stroke-width="12" /><circle cx="38" cy="-141" r="6" fill={SKIN} /></g>
    </g>
  );
}

/** Rebana ubi: the giant painted drum, beaten by somebody standing behind it. Its foot is at 0,0. */
function Drummer() {
  return (
    <>
      <ellipse cy="1" rx="58" ry="8" fill="#d9bd80" />
      <g class="drummer">
        <path d="M-21-134Q0-144 21-134L25-60H-25Z" fill="#6b4fa8" />
        <rect x="-6" y="-146" width="12" height="12" fill="#b57a50" />
        <circle cy="-155" r="14.5" fill={SKIN} />
        <path d="M-15-159L-13-177Q0-182 13-177L15-159Q0-164-15-159Z" fill={INK} />
        <path d="M-8-157q3-3 6 0M3-157q3-3 6 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-5-148Q0-143 6-148Z" fill="#7a2f2a" />
      </g>
      <path d="M-34-12L-46 2M34-12L46 2" stroke={DARK} stroke-width="9" stroke-linecap="round" />
      <circle cy="-56" r="55" fill={DARK} />
      <g transform="translate(0 -56)">
        <g class="rebana">
          <circle r="50" fill={MAROON} />
          {range(12).map((i) => <path d="M0-22C-11-30-8-42 0-49C8-42 11-30 0-22Z" fill={i % 2 ? GOLD : "#2fa58c"} transform={`rotate(${i * 30})`} />)}
          <circle r="23" fill={GOLD} /><circle r="19" fill={CREAM} /><circle r="8" fill={INK} />
        </g>
      </g>
      <Both><g transform="translate(20 -126)"><g class="beat"><path d="M0 0L22 22L6 46" fill="none" stroke="#8468c4" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" /><circle cx="4" cy="50" r="7" fill={SKIN} /></g></g></Both>
    </>
  );
}

/** Bunga manggar: a paper copy of the coconut blossom, carried ahead of a bridal couple. */
function Manggar({ step = 0 }: { step?: number }) {
  return (
    <g class={`manggar step-${step % 8}`}>
      <path d="M0 0V-196" stroke={GOLD} stroke-width="5" /><path d="M0 0V-196" stroke={MAGENTA} stroke-width="5" stroke-dasharray="9 9" />
      {range(17).map((i) => {
        const side = i - 8;
        const x = side * 7.4;
        const top = -252 + Math.abs(side) * 4;
        return (
          <>
            <path d={`M0-196Q${x * 0.5} ${top - 12} ${x} ${top + 46 + Math.abs(side) * 3}`} fill="none" stroke={[MAGENTA, GOLD, "#2fa58c", "#ffffff"][i % 4]} stroke-width="6" stroke-linecap="round" stroke-dasharray="3 6" />
            <circle cx={x} cy={top + 46 + Math.abs(side) * 3} r="4.5" fill={[GOLD, MAGENTA, CREAM, "#2fa58c"][i % 4]} />
          </>
        );
      })}
      <circle cy="-198" r="10" fill={MAROON} /><circle cy="-198" r="5" fill={GOLD} />
    </g>
  );
}

/** Pelita: oil lamps on a bamboo stand, lit along the path at the end of Ramadan. */
const Pelita = () => (
  <>
    <path d="M-52 0L-40-96M52 0L40-96M-58-92H58" stroke="#a88a45" stroke-width="7" stroke-linecap="round" />
    {[-36, 0, 36].map((x, i) => <At x={x} y={-96}><rect x="-7" y="-16" width="14" height="16" rx="3" fill={i % 2 ? GREEN : MAROON} /><circle cy="-30" r="19" fill="#ffd766" opacity=".35" /><g transform="translate(0 -16)"><g class={`pelita step-${i * 2}`}><path d="M0-24Q9-9 0 0Q-9-9 0-24Z" fill="#ff9d2e" /><path d="M0-14Q4-6 0-1Q-4-6 0-14Z" fill="#fff3c4" /></g></g></At>)}
  </>
);

/** A Malay house on stilts: carved gable, long shutters and front steps. Its foot is at 0,0, 200 wide. */
const House = ({ wall = "#c98d55" }: { wall?: string }) => (
  <>
    {[-78, -40, 40, 78].map((x) => <><rect x={x - 5} y="-46" width="10" height="46" fill={DARK} /><rect x={x - 9} y="-6" width="18" height="6" fill="#d8cdb8" /></>)}
    <rect x="-90" y="-112" width="180" height="62" fill={wall} />
    <path d={range(11).map((i) => `M${-75 + i * 15}-112v62`).join("")} stroke={TIMBER} stroke-width="1.4" opacity=".5" />
    <Both>
      <rect x="36" y="-102" width="38" height="46" fill={DARK} />
      <path d="M40-98H54V-56H40ZM56-98H70V-56H56Z" fill={GREEN} /><path d={range(5).map((i) => `M42 ${-93 + i * 5}h10M58 ${-93 + i * 5}h10`).join("")} stroke="#5fb79f" stroke-width="1.8" />
      <path d="M36-68H74" stroke={CREAM} stroke-width="3" /><path d="M42-68V-56M50-68V-56M58-68V-56M66-68V-56" stroke={CREAM} stroke-width="2.4" />
    </Both>
    <rect x="-17" y="-106" width="34" height="56" fill={DARK} /><path d="M-13-102H-1V-50H-13ZM1-102H13V-50H1Z" fill={AMBER} />
    <rect x="-96" y="-54" width="192" height="8" fill={DARK} />
    <path d="M-20-46H20L30 0H-30Z" fill="#d8cdb8" /><path d="M-22-36H22M-25-24H25M-28-12H28" stroke="#b5a588" stroke-width="3" />
    <path d="M-112-106L-78-164H78L112-106Z" fill="#7a3b2a" /><path d="M-106-116H106M-99-128H99M-92-140H92M-85-152H85" stroke="#5f2b1f" stroke-width="2.5" />
    <path d="M-52-106L0-186L52-106Z" fill={DARK} />
    <path d="M-40-110L0-172L40-110Z" fill={GOLD} />
    {range(7).map((i) => <path d="M0 0L-4-60L4-60Z" transform={`translate(0 -110) rotate(${(i - 3) * 24}) scale(${1 - Math.abs(i - 3) * 0.13})`} fill={i % 2 ? GREEN : MAROON} />)}
    <path d="M-40-110A14 14 0 0 1 40-110Z" transform="translate(0 -77) scale(.3)" fill={CREAM} />
    <path d="M-58-100L6-194M58-100L-6-194" stroke={CREAM} stroke-width="5" stroke-linecap="round" />
    <path d={range(19).map((i) => `M${-108 + i * 12}-106l6 9l6-9z`).join("")} fill={CREAM} />
  </>
);

/** A painted fishing boat of the east coast, floating on 0,0. */
const Perahu = ({ hull = "#d8433f", sail = CREAM }: { hull?: string; sail?: string }) => (
  <>
    <path d="M4-10V-96" stroke={DARK} stroke-width="4" /><path d="M8-92Q58-60 54-16H8Z" fill={sail} /><path d="M2-88Q-26-52-24-16H2Z" fill={GOLD} />
    <path d="M-70-26Q-56-8-30-10H34Q60-10 76-34Q74 8 38 10H-34Q-62 8-70-26Z" fill={hull} />
    <path d="M-64-11Q-50 0-30-1H36Q58-2 70-16" fill="none" stroke={CREAM} stroke-width="4" /><path d="M-60-5Q-46 6-30 5H36Q54 5 66-8" fill="none" stroke={GREEN} stroke-width="3" />
    <circle cx="60" cy="-14" r="3.5" fill={GOLD} />
  </>
);

const Cloud = () => <path d="M-60 20C-66-4-34-12-26 0C-18-28 22-26 26-2C46-10 64 4 58 20Z" fill="#fff" />;

/** Small waves over any width. */
const Waves = ({ y, step, stroke = "#d9f5ee" }: { y: number; step: number; stroke?: string }) => (
  <path class={`ombak step-${step}`} d={`M-1300 ${y}${range(20).map(() => "q14-6 28 0t28 0m74 0").join("")}`} fill="none" stroke={stroke} stroke-width="3" stroke-linecap="round" />
);

/** The east coast of the peninsula at sunrise: houses on stilts, painted boats and the wind that kites wait for. */
export const melayu: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <g class="fajar"><circle cy="330" r="190" fill="#ffeeb5" /><circle cy="330" r="138" fill="#ffe08a" /></g>
        {[[-330, 130, 1, 1], [300, 90, 1.25, 3], [-640, 70, 1.3, 5], [700, 170, 1, 2], [-960, 170, 1.2, 4], [1040, 80, 1.3, 6]].map(([x = 0, y = 0, s = 1, step]) => <At x={x} y={y} s={s}><g class={`awan step-${step}`}><Cloud /></g></At>)}
      </>
    ),
  },
  {
    depth: 1,
    art: (
      <>
        <Both><path d="M150 398Q230 340 300 356Q380 322 470 370Q560 366 640 398Z" fill="#7cc4ad" /><path d="M820 398Q900 350 980 362Q1080 340 1180 398Z" fill="#7cc4ad" /></Both>
        <Ground y={392} fill={SEA} />
        <Waves y={404} step={1} /><Waves y={418} step={4} />
        {[[-196, 408, 0.6, 2], [182, 414, 0.72, 5], [-580, 412, 0.8, 1], [610, 410, 0.7, 3], [-900, 414, 0.8, 6], [960, 412, 0.8, 4]].map(([x = 0, y = 0, s = 1, step], i) => <At x={x} y={y} s={i % 2 ? s : s}><g class={`perahu step-${step}`}><Perahu hull={["#d8433f", "#2f6fb0", MAGENTA][i % 3] ?? MAGENTA} /></g></At>)}
        <Waves y={432} step={6} />
      </>
    ),
  },
  {
    depth: 2,
    art: (
      <>
        <path d={`M-2400 446${range(24).map(() => "q50-16 100 0t100 0").join("")}V1400H-2400Z`} fill="#fffaf0" />
        <path d={`M-2400 454${range(24).map(() => "q50-16 100 0t100 0").join("")}V1400H-2400Z`} fill={SAND} />
        <Both>
          {range(4).map((i) => <><At x={246 + i * 270} y={462} s={i % 2 ? 1.1 : 1.25}><Coconut lean={i % 2 ? 30 : -34} /></At><At x={350 + i * 270} y={474} s={1.08}><House wall={i % 2 ? "#d6a56b" : "#c98d55"} /></At></>)}
        </Both>
      </>
    ),
  },
  {
    depth: 5,
    art: (
      <Both>
        {range(11).map((i) => (
          <At x={196 + i * 76} y={506 - (i % 3) * 9}>
            <At x={0} y={6} r={-100} s={1.15}><Leaf fill={GREEN} /></At>
            <At x={0} y={6} r={100} s={1.15}><Leaf fill="#17826a" /></At>
            <At x={0} y={4} r={-20} s={0.95}><Leaf fill="#2f9f80" /></At>
            <Raya x={0} y={0} s={i % 2 ? 1.05 : 1.4} step={i} {...(i % 3 === 1 ? { petal: "#f58aa6", heart: "#c43a63" } : {})} />
          </At>
        ))}
      </Both>
    ),
  },
];

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

const FEET = 484;
const handOf = (x: number, s: number): [number, number] => [x + HAND[0] * s, FEET + HAND[1] * s];

/** Two kites meet over a couple; for everyone else one great kite is up, with a drummer, lamps or a friend beside its flyer. */
export function melayuProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <Both>{range(3).map((i) => <At x={204 + i * 270} y={FEET}><Manggar step={i * 2 + 1} /></At>)}</Both>
        <Flying hand={handOf(-128, 0.94)} to={[17, -92]} s={0.47} r={-7} paint={LEAF_KITE} />
        <At x={-128} y={FEET} s={0.94}><Flyer look="man" /></At>
        <g transform="scale(-1 1)">
          <Flying hand={handOf(-128, 0.94)} to={[17, -92]} s={0.47} r={-7} paint={ROSE_KITE} />
          <At x={-128} y={FEET} s={0.94}><Flyer look="woman" /></At>
        </g>
      </>
    );
  }
  return (
    <>
      <Flying hand={handOf(-132, 0.96)} to={[91, -88]} s={0.72} paint={ROSE_KITE} />
      <At x={-132} y={FEET} s={0.96}><Flyer look="man" /></At>
      {!occasion || MERRY.includes(occasion) ? (
        <At x={118} y={FEET + 2} s={0.84}><Drummer /></At>
      ) : (
        <>
          <g transform="translate(140 484) scale(-.78 .78)"><Flyer look="girl" /></g>
          {occasion === "eid_fitr" && <><At x={0} y={FEET + 4} s={0.8}><Pelita /></At><Both><At x={208} y={FEET + 4} s={0.95}><Pelita /></At></Both></>}
        </>
      )}
    </>
  );
}

const heading = (
  <svg viewBox="-130 0 260 56" class="h-14">
    <Both>
      <path class="larat" pathLength="1" d="M20 32C34 16 52 18 58 30C63 41 50 47 47 38M58 30C70 14 92 16 97 29C100 38 90 43 87 36M97 29Q108 20 122 26" fill="none" stroke={AMBER} stroke-width="3" stroke-linecap="round" />
      {([[36, 20, -10, 0.36], [70, 19, 10, 0.38], [48, 20, 50, 0.3], [84, 18, 60, 0.3], [110, 23, 150, 0.3]] as const).map(([x, y, r, s], i) => <At x={x} y={y} r={r}><g class={`daun step-${i + 1}`}><g transform={`scale(${s})`}><Leaf fill={i % 2 ? "#2f9f80" : GREEN} /></g></g></At>)}
    </Both>
    <Raya x={0} y={29} s={1.08} />
  </svg>
);

/** A moon kite in one line, for wax and ticket stubs. */
const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M0-20V19M-9-15Q0-21 9-15M0-12C8-12 17-7 21-1C14 2 7 4 0 4C-7 4-14 2-21-1C-17-7-8-12 0-12Z" />
      <path d="M-13 7C-11 21 11 21 13 7C9 14-9 14-13 7Z" /><circle cy="-4" r="3.5" />
    </g>
  </svg>
);

/** Pucuk rebung: bamboo shoots in gold thread, the border of every songket. */
const band = (
  <svg viewBox="-1200 0 2400 78" preserveAspectRatio="xMidYMid slice" class="h-19 w-full">
    <rect x="-1200" width="2400" height="78" fill={MAROON} />
    <path d="M-1200 5H1200M-1200 73H1200" stroke={GOLD} stroke-width="3" />
    {range(61).map((i) => (
      <At x={(i - 30) * 40} y={0}>
        <path d="M-17 68L0 16L17 68Z" fill={GOLD} /><path d="M-11 65L0 30L11 65Z" fill={MAROON} /><path d="M-5 63L0 45L5 63Z" fill={GOLD} />
        <g transform="translate(20 22)"><g class={`benang step-${i % 8}`}><path d="M0-11L6 0L0 11L-6 0Z" fill={GOLD} /><circle r="2.5" fill={MAROON} /></g></g>
      </At>
    ))}
  </svg>
);

/** The beach at the end of the day, with every kite still up. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="0" cy="130" r="70" fill="#ffe08a" />
    <rect x="-1200" y="128" width="2400" height="70" fill={SEA} />
    <Waves y={136} step={2} /><Waves y={147} step={5} />
    <At x={-70} y={142} s={0.5}><g class="perahu step-2"><Perahu /></g></At>
    <At x={92} y={146} s={0.6}><g class="perahu step-5"><Perahu hull="#2f6fb0" /></g></At>
    <path d={`M-1200 164${range(12).map(() => "q50-12 100 0t100 0").join("")}V300H-1200Z`} fill={SAND} />
    <Both><At x={392} y={178} s={0.62}><House /></At><At x={306} y={176} s={0.62}><Coconut lean={30} /></At></Both>
    <Flying hand={[-176 + HAND[0] * 0.44, 182 + HAND[1] * 0.44]} to={[42, -24]} s={0.27} r={6} paint={LEAF_KITE} />
    <At x={-176} y={182} s={0.44}><Flyer look="boy" /></At>
    <g transform="scale(-1 1)"><Flying hand={[-176 + HAND[0] * 0.44, 182 + HAND[1] * 0.44]} to={[42, -24]} s={0.27} r={6} paint={ROSE_KITE} step={3} /><At x={-176} y={182} s={0.44}><Flyer look="girl" /></At></g>
    <Both>{range(3).map((i) => <Raya x={232 + i * 46} y={184 - (i % 2) * 5} s={i % 2 ? 0.6 : 0.8} step={i} />)}</Both>
  </svg>
);

/** The photo hangs in a carved doorway under a sunburst gable. */
const doorway = {
  name: "melayu-gate",
  box: "0 0 300 400",
  over: (
    <>
      <g transform="translate(150 0)">
        <path d="M-134 128A134 122 0 0 1 134 128Z" fill={DARK} /><path d="M-122 128A122 110 0 0 1 122 128Z" fill={GOLD} />
        {range(11).map((i) => <g transform={`translate(0 128) rotate(${(i - 5) * 16.4})`}><path d="M-3-44L-11-106Q0-114 11-106L3-44Z" fill={i % 2 ? GREEN : MAROON} /><circle cy="-93" r="3.5" fill={GOLD} /></g>)}
        <path d="M-44 128A44 40 0 0 1 44 128Z" fill={CREAM} />
        <Both>
          <rect x="100" y="126" width="38" height="262" fill={TIMBER} /><path d="M104 126V388M134 126V388" stroke={GOLD} stroke-width="2.5" />
          {[190, 292].map((y) => <g transform={`translate(119 ${y + 46}) rotate(-90) scale(.92)`}><g transform="translate(0 5)"><Vine stroke={GOLD} leaf="#8fd0b5" /></g></g>)}
          <rect x="94" y="378" width="50" height="16" fill={DARK} />
        </Both>
        <rect x="-140" y="122" width="280" height="16" fill={DARK} /><path d="M-136 130H136" stroke={GOLD} stroke-width="4" stroke-dasharray="8 6" />
        <path d="M0-6C12 6 12 18 0 32C-12 18-12 6 0-6Z" fill={GOLD} />
      </g>
      <Raya x={150} y={114} s={1.15} step={1} />
      {([[32, 376, 1.35], [66, 388, 0.95], [268, 376, 1.35], [234, 388, 0.95]] as const).map(([x, y, s], i) => <Raya x={x} y={y} s={s} step={i + 2} {...(i % 2 ? { petal: "#f58aa6", heart: "#c43a63" } : {})} />)}
    </>
  ),
};

/** The photo is the round heart of a moon kite. */
const kite = {
  name: "melayu-wau",
  box: "0 0 300 380",
  art: (
    <g transform="translate(150 0)">
      <path d="M0 8V372" stroke={TIMBER} stroke-width="6" /><g class="busur"><path d="M-84 34Q0-8 84 34" fill="none" stroke={TIMBER} stroke-width="6" stroke-linecap="round" /><path d="M-84 34H84" stroke={AMBER} stroke-width="2" /></g>
      <path d="M0 34C60 34 122 96 148 160C122 224 60 268 0 268C-60 268-122 224-148 160C-122 96-60 34 0 34Z" fill={MAGENTA} />
      <path d="M0 44C56 44 112 100 136 160C112 218 56 258 0 258C-56 258-112 218-136 160C-112 100-56 44 0 44Z" fill={CREAM} />
      {range(20).map((i) => <ellipse cx="0" cy="-101" rx="9" ry="11" fill={i % 2 ? GREEN : GOLD} transform={`translate(0 152) rotate(${i * 18})`} />)}
      <path d="M-106 278C-92 392 92 392 106 278C74 338-74 338-106 278Z" fill={GREEN} /><path d="M-94 302C-76 372 76 372 94 302C62 348-62 348-94 302Z" fill={GOLD} />
      <Both><g transform="translate(148 160)"><g class="rambu"><path d="M0 0L-8 40L-2 35L1 45L5 35L11 40Z" fill={GOLD} /></g></g><At x={36} y={349} s={0.62}><Flower petal={MAGENTA} heart={CREAM} /></At></Both>
      <At x={0} y={354} s={0.75}><Flower petals={8} petal={CREAM} heart={MAGENTA} /></At>
    </g>
  ),
};

/** Tekat: gold thread raised on velvet, around a round photo. */
const velvet = {
  name: "melayu-tekat",
  box: "-150 -150 300 300",
  art: (
    <>
      {range(16).map((i) => <circle cy="-128" r="19" fill={MAROON} transform={`rotate(${i * 22.5})`} />)}
      <circle r="130" fill={MAROON} /><circle r="106" fill={GOLD} />
      {range(16).map((i) => <g transform={`rotate(${i * 22.5}) translate(0 -121)`}>{i % 2 ? <path d="M0-13C9-4 8 6 0 11C-8 6-9-4 0-13Z" fill={GOLD} /> : <At x={0} y={0} s={0.55}><Flower petals={8} petal={GOLD} heart={MAROON} /></At>}</g>)}
    </>
  ),
  over: <><Raya x={86} y={92} s={1.5} step={2} /><Raya x={118} y={56} s={0.95} step={3} petal="#f58aa6" heart="#c43a63" /></>,
};

/** Set in a woven pandan mat. */
const mat = {
  name: "melayu-tikar",
  box: "0 0 300 300",
  art: (
    <>
      <rect width="300" height="300" rx="6" fill="#e9cf8e" />
      {range(20).map((row) => <path d={`M0 ${row * 15 + 7.5}H300`} stroke={row % 3 ? "#cfa654" : "#2f9f80"} stroke-width="13" stroke-dasharray="14 16" stroke-dashoffset={row % 2 ? 15 : 0} />)}
      <rect x="28" y="28" width="244" height="244" fill={MAROON} /><rect x="32" y="32" width="236" height="236" fill={GOLD} />
    </>
  ),
  over: <><Raya x={270} y={264} s={1.75} step={2} /><Raya x={230} y={284} s={1.1} step={3} petal="#f58aa6" heart="#c43a63" /><Raya x={284} y={220} s={1} step={4} petal="#f58aa6" heart="#c43a63" /></>,
};

/** On the veranda of a house on stilts. */
const veranda = {
  name: "melayu-rumah",
  box: "0 0 300 230",
  art: (
    <>
      <rect x="22" y="72" width="256" height="128" fill={DARK} />
      <path d="M46 14H254L296 78H4Z" fill="#7a3b2a" /><path d="M38 26H262M30 40H270M20 54H280" stroke="#5f2b1f" stroke-width="3" />
      <path d="M96 76L150-6L204 76Z" fill={DARK} /><path d="M110 74L150 12L190 74Z" fill={GOLD} />
      {range(7).map((i) => <path d="M0 0L-4-58L4-58Z" transform={`translate(150 74) rotate(${(i - 3) * 24}) scale(${1 - Math.abs(i - 3) * 0.13})`} fill={i % 2 ? GREEN : MAROON} />)}
      <path d="M88 82L156-14M212 82L144-14" stroke={CREAM} stroke-width="6" stroke-linecap="round" />
      <path d={range(24).map((i) => `M${6 + i * 12} 77l6 10l6-10z`).join("")} fill={CREAM} />
      {[26, 100, 188, 262].map((x) => <rect x={x} y="204" width="12" height="26" fill={DARK} />)}
      <rect x="10" y="196" width="280" height="12" fill={TIMBER} /><path d="M10 197H290" stroke={GOLD} stroke-width="3" />
    </>
  ),
  over: <><Raya x={24} y={202} s={1.05} step={2} /><Raya x={276} y={202} s={1.05} step={3} /></>,
};

/** Inside of the Malay kite theme, as src/views/scenes/body.tsx asks of every theme. */
export const MELAYU_BODY = { heading, seal, band, ending, frames: { arch: doorway, portrait: kite, circle: velvet, polaroid: mat, wide: veranda } };
