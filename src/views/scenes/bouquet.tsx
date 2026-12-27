import type { Child } from "hono/jsx";
import { At, Both, Drawn, Pop, range, type Sheet, tone } from "./kit";

const PETAL = tone("petal");
const WASH = tone("wash");
const HEART = tone("heart");
const SECOND = tone("second");
const SECOND_WASH = tone("secondwash");
const LINE = tone("line");
const LEAF = tone("leaf");
const DEW = tone("dew");

const BLOT = "M-6-48C18-58 44-40 48-16C56 4 40 26 26 40C8 56-22 50-38 34C-56 20-52-8-42-24C-34-38-22-44-6-48Z";
/** A wet stain of paint with the darker rim that dries last; radius about 50. */
const Blot = ({ fill = WASH, o = 0.55 }: { fill?: string; o?: number }) => <><path d={BLOT} fill={fill} opacity={o} /><path d={BLOT} fill="none" stroke={fill} stroke-width="2.4" opacity={Math.min(1, o + 0.2)} /></>;
const Drops = ({ fill = PETAL }: { fill?: string }) => <>{([[-62, -20, 5], [-70, 8, 2.6], [58, -44, 4], [72, -26, 2.4], [48, 52, 3.4], [-40, 58, 2.6]] as const).map(([x, y, r]) => <circle cx={x} cy={y} r={r} fill={fill} opacity=".5" />)}</>;

const PETAL_PATH = "M0 2C-16-4-22-22-12-32C-6-38-2-34 0-31C3-36 9-37 14-31C22-20 15-4 0 2Z";
/** An anemone in three layers of paint, radius about 34. */
export const Anemone = ({ alt = false }: { alt?: boolean }) => {
  const [outer, inner] = alt ? [SECOND_WASH, SECOND] : [PETAL, WASH];
  return (
    <>
      {range(6).map((i) => <path d={PETAL_PATH} fill={outer} opacity=".78" transform={`rotate(${i * 60 + (i % 2) * 7})`} />)}{range(5).map((i) => <path d={PETAL_PATH} fill={inner} opacity=".72" transform={`rotate(${i * 72 + 24}) scale(.72)`} />)}
      {range(6).map((i) => <path d="M0-6V-24M-4-7L-7-20M4-7L7-19" stroke={HEART} stroke-width="1" opacity=".55" transform={`rotate(${i * 60 + 4})`} />)}
      {range(14).map((i) => <circle cy="-9.5" r="1.7" fill={LINE} transform={`rotate(${i * 25.7})`} />)}<circle r="6" fill={HEART} /><circle cx="-1.5" cy="-1.5" r="2.6" fill={LINE} opacity=".7" />
    </>
  );
};
const LEAF_PATH = "M0 0C14-12 16-34 0-54C-16-34-14-12 0 0Z";
const PaintLeaf = ({ fill = LEAF }: { fill?: string }) => <><path d={LEAF_PATH} fill={fill} opacity=".72" /><path d="M0 0C5-16 6-34 0-54C16-34 14-12 0 0Z" fill={fill} opacity=".5" /><path d="M0-2V-46" stroke="#fff" stroke-width="1.2" opacity=".7" /></>;
/** A stem with small leaves on both sides; grows up from 0,0. */
const Sprig = ({ step = 0, fill = LEAF, buds = false }: { step?: number; fill?: string; buds?: boolean }) => <><Drawn d="M0 0C6-30-6-62 4-100" color={fill} width={2.2} step={step} />{range(6).map((i) => <Pop x={[2, 1, -1, -1, 1, 3][i] ?? 0} y={-18 - i * 15} r={i % 2 ? 52 : -52} s={0.4 - i * 0.028} step={step + i}>{buds && i > 2 ? <circle cy="-22" r="13" fill={PETAL} opacity=".85" /> : <PaintLeaf fill={fill} />}</Pop>)}</>;

type SprayProps = { step?: number; full?: boolean; /** Without the wash behind it, so that a photo stays clear. */ bare?: boolean };
/** Flowers lying in their leaves, about 150 wide; they fill a corner. */
export const Spray = ({ step = 0, full = true, bare = false }: SprayProps) => (
  <>
    {!bare && <Pop x={0} y={0} s={full ? 2 : 1.4} step={step}><Blot o={0.42} /><Drops /></Pop>}
    {([[-78, 0], [-46, 2], [-14, 4], [24, 3], [58, 1], [88, 5]] as const).map(([r, n]) => <g transform={`rotate(${r}) scale(.95)`}><Sprig step={n} fill={n % 2 ? DEW : LEAF} buds={n % 3 === 0} /></g>)}
    {[-120, -64, 34, 72, 116, 160].map((r, i) => <Pop x={0} y={0} r={r} s={0.98} step={step + i}><PaintLeaf fill={i % 2 ? DEW : LEAF} /></Pop>)}
    <Pop x={-32} y={8} s={0.9} step={step + 2}><Anemone alt /></Pop><Pop x={26} y={-14} s={1.22} step={step + 1}><Anemone /></Pop><Pop x={14} y={34} s={0.7} step={step + 3}><Anemone alt /></Pop>{full && <Pop x={-14} y={-42} s={0.62} step={step + 4}><Anemone /></Pop>}
  </>
);

/** Paper with the first washes; the flowers stand on both sides. */
export const bouquet: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <Pop x={0} y={420} s={4.6} step={0}><Blot fill={WASH} o={0.32} /></Pop><Both><Pop x={300} y={470} s={4} step={1}><Blot fill={SECOND} o={0.28} /></Pop><Pop x={620} y={430} s={4.4} step={2}><Blot fill={WASH} o={0.3} /></Pop><Pop x={960} y={470} s={4.6} step={3}><Blot fill={SECOND} o={0.3} /></Pop></Both>
        <path d="M-1500 470C-1000 440-500 486 0 462S900 440 1500 476V900H-1500Z" fill={DEW} opacity=".4" /><path d="M-1500 496C-900 474-400 510 0 490S1000 474 1500 500V900H-1500Z" fill={DEW} opacity=".55" />
      </>
    ),
  },
  { depth: 3, art: <Both><At x={214} y={420} r={-14} s={1.5}><Spray /></At>{range(5).map((i) => <At x={360 + i * 190} y={450 + (i % 2) * 20} r={i % 2 ? 16 : -8} s={i % 2 ? 1.5 : 1.15}><Spray step={i} full={i % 2 === 0} /></At>)}{range(7).map((i) => <At x={286 + i * 170} y={506} s={1.5}><Sprig step={i} buds /></At>)}</Both> },
];

/** Swimming to the right, breast at 0,0 and 118 high. */
const Swan = () => <><path d="M-92 4C-104-24-84-46-58-42C-40-58-8-52 2-30C10-46-10-70-6-92C-4-112 22-118 30-102L46-92L30-90C22-94 14-92 14-82C16-64 34-46 26-18C20 6-10 14-40 12C-66 12-84 12-92 4Z" fill="#fff" stroke={LINE} stroke-width="1.6" stroke-opacity=".5" /><path d="M-84-2C-90-22-72-36-52-32C-34-44-10-38-4-22C-14-4-44 6-84-2Z" fill={WASH} opacity=".75" /><path d="M-76-8C-58-10-40-16-30-24M-62 0C-44-2-26-8-16-16" fill="none" stroke={LINE} stroke-width="1.4" opacity=".4" stroke-linecap="round" /><path d="M30-102L46-92L30-90Z" fill={HEART} /><circle cx="22" cy="-101" r="2" fill={LINE} /></>;
/** A wren looking right on its twig, about 70 wide. */
const Wren = () => <><path d="M-30-22C-50-40-56-52-50-58C-42-54-32-44-20-34Z" fill={HEART} opacity=".85" /><path d="M-34-20C-30-48 4-52 14-42C30-44 38-32 32-22C26 2-22 6-34-20Z" fill={SECOND_WASH} /><path d="M-10-2C10 2 28-8 31-22C16-26 0-18-10-2Z" fill="#fff" opacity=".75" /><path d="M-26-22C-14-36 6-32 10-22C0-10-18-10-26-22Z" fill={HEART} opacity=".7" /><path d="M33-30L46-28L33-24Z" fill={LINE} /><circle cx="22" cy="-32" r="2.4" fill={LINE} /><path d="M-4 0V9M5 0V9" stroke={LINE} stroke-width="1.8" /></>;
const Vase = () => <><path d="M-30 0H30C52-34 42-66 20-84H-20C-42-66-52-34-30 0Z" fill="#fff" stroke={LINE} stroke-width="1.6" stroke-opacity=".5" /><path d="M-30 0H30C52-34 42-66 20-84H4C24-60 26-26-30 0Z" fill={SECOND_WASH} opacity=".45" /><path d="M-41-46Q0-32 41-46M-38-26Q0-12 38-26" fill="none" stroke={HEART} stroke-width="3" opacity=".7" /><ellipse cy="-84" rx="20" ry="5" fill={DEW} /></>;

const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];

/** In the middle of the painting: two swans for a couple, a vase and a singing wren on any other day. */
export function bouquetProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <g class="bouquet-swan bouquet-swan-left"><At x={-44} y={452}><Swan /></At></g><g class="bouquet-swan"><g transform="translate(44 452) scale(-1 1)"><Swan /></g></g>
        <g fill="none" stroke={LINE} stroke-width="2" stroke-linecap="round" opacity=".45"><path class="bouquet-ripple" d="M-150 472H-40M36 470H146" /><path class="bouquet-ripple step-3" d="M-90 486H66" /></g><Both><At x={122} y={512} r={16} s={0.72}><Spray step={2} full={false} /></At></Both>
      </>
    );
  }
  return <><At x={0} y={492} s={1.1}><g transform="translate(0 -88)">{[-34, -14, 12, 34].map((r, i) => <g transform={`rotate(${r}) scale(1.05)`}><Sprig step={i} buds /></g>)}<At x={0} y={-34} s={0.86}><Spray step={1} /></At></g><Vase /></At><At x={116} y={488}><g class="bouquet-sing"><g transform="scale(-1 1)"><Wren /></g></g></At><At x={-118} y={506} r={-10} s={0.62}><Spray step={3} full={false} /></At></>;
}

/** Flowers lean in from both upper corners. */
export const bouquetValance = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice" class="bouquet-top">
    <path d={`M-1200 0H1200V30${range(24).map((i) => `q-25 ${[26, 8, 34, 14][i % 4]}-50 ${[4, -6, 6, -4][i % 4]}t-50 0`).join("")}Z`} fill={WASH} opacity=".55" /><path d={`M-1200 0H1200V14${range(24).map((i) => `q-25 ${[14, 26, 8, 20][i % 4]}-50 0t-50 0`).join("")}Z`} fill={PETAL} opacity=".5" />{range(13).map((i) => <At x={(i - 6) * 190} y={6} r={180 + (i % 2 ? 12 : -14)} s={0.62}><Spray step={i % 6} full={i % 2 === 0} /></At>)}
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14"><path class="bouquet-stroke" d="M-112 38C-70 22-30 46 8 32S84 20 114 34" pathLength="1" fill="none" stroke={WASH} stroke-width="22" stroke-linecap="round" /><Both><g transform="translate(26 34) rotate(80) scale(.72)"><Sprig /></g></Both><Pop x={0} y={30} s={0.78}><Anemone /></Pop><Pop x={24} y={40} s={0.4} step={3}><Anemone alt /></Pop></svg>
);
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{range(5).map((i) => <path d={PETAL_PATH} transform={`rotate(${i * 72}) scale(.66)`} />)}<circle r="4.4" fill="currentColor" /></g></svg>;
const band = (
  <svg viewBox="-1200 0 2400 84" preserveAspectRatio="xMidYMid slice" class="h-20 w-full">
    <path d={`M-1200 26${range(20).map((i) => `q30 ${[-14, 8, -8, 12][i % 4]} 60 0t60 0`).join("")}V62${range(20).map((i) => `q-30 ${[12, -8, 14, -10][i % 4]}-60 0t-60 0`).join("")}Z`} fill={PETAL} opacity=".5" />{range(21).map((i) => <At x={(i - 10) * 120} y={42}><g transform="rotate(84) scale(.6)"><Sprig fill={i % 2 ? LEAF : DEW} /></g><At x={0} y={0} s={i % 2 ? 0.7 : 0.92}><Anemone alt={i % 2 === 1} /></At></At>)}
  </svg>
);
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    {range(9).map((i) => <At x={(i - 4) * 240} y={150} s={2.2}><Blot fill={i % 2 ? SECOND : WASH} o={0.36} /></At>)}{range(34).map((i) => <At x={(i - 16.5) * 62} y={196} s={0.9 + (i % 3) * 0.28} r={((i * 7) % 20) - 10}><Sprig step={i % 8} fill={i % 2 ? LEAF : DEW} buds={i % 4 === 0} /></At>)}{range(22).map((i) => <Pop x={(i - 10.5) * 92} y={150 - ((i * 37) % 60)} s={0.55 + ((i * 3) % 4) * 0.14} step={i % 8}><Anemone alt={i % 3 === 1} /></Pop>)}<path d="M-1200 184Q0 168 1200 186V190H-1200Z" fill={DEW} />
  </svg>
);

const wash = (d: string) => <><path d={d} fill={WASH} opacity=".75" /><path d={d} fill="none" stroke={PETAL} stroke-width="4" opacity=".8" /></>;
const arch = {
  name: "bouquet-arch",
  box: "0 0 300 400",
  art: wash("M10 394C-2 300 8 220 6 150C10 40 90-4 154 2C230 0 292 60 294 150C300 240 288 320 296 392C200 402 90 388 10 394Z"),
  over: <><path d="M30 384V150A120 120 0 0 1 270 150V384" fill="none" stroke={LINE} stroke-width="1.6" /><At x={48} y={356} s={0.9}><Spray bare /></At><At x={258} y={72} r={170} s={0.72}><Spray bare full={false} step={2} /></At></>,
};
const wreath = {
  name: "bouquet-wreath",
  box: "-150 -150 300 300",
  art: <><g transform="scale(2.9)"><Blot o={0.5} /></g></>,
  over: <><circle r="104" fill="none" stroke={LINE} stroke-width="1.6" />{range(12).map((i) => <g transform={`rotate(${i * 30}) translate(0 -106) rotate(76) scale(.52)`}><Sprig step={i % 8} fill={i % 2 ? LEAF : DEW} /></g>)}<At x={-74} y={78} s={0.86}><Spray bare /></At><At x={80} y={-74} r={180} s={0.6}><Spray bare full={false} step={3} /></At></>,
};
const sheet = (name: string, h: number) => ({
  name,
  box: `0 0 300 ${h}`,
  art: wash(`M8 12C90-2 210 14 292 6C302 ${h * 0.3} 288 ${h * 0.7} 294 ${h - 8}C200 ${h + 4} 100 ${h - 12} 6 ${h - 4}C-2 ${h * 0.7} 12 ${h * 0.35} 8 12Z`),
  over: <><rect x="20" y="20" width="260" height={h - 40} fill="none" stroke={LINE} stroke-width="1.6" /><At x={40} y={h - 34} s={0.76}><Spray bare /></At><At x={264} y={34} r={175} s={0.54}><Spray bare full={false} step={2} /></At></>,
});

/** Inside of the painting, as src/views/scenes/body.tsx asks of every theme. */
export const BOUQUET_BODY = { heading, seal, band, ending, frames: { arch, circle: wreath, polaroid: wreath, portrait: sheet("bouquet-sheet", 380), wide: sheet("bouquet-wide", 210) } };
