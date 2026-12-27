import type { Child } from "hono/jsx";
import { At, Both, Drawn, Pop, range, type Sheet, tone } from "./kit";

const ONE = tone("one");
const TWO = tone("two");
const THREE = tone("three");
const DARK = tone("dark");
const GROUND = tone("ground");
const MAIN = tone("main");
const CREAM = "#fff9ec";
const WOOD = "#a5683a";
const DARK_WOOD = "#7a4727";

/** A long-playing record, radius 100, with its light standing still while it turns. */
export const Record = ({ label, still = false }: { label?: Child; still?: boolean }) => (
  <>
    <g class={still ? undefined : "vinyl-spin"}><circle r="100" fill="#1d1a1c" />{[92, 84, 76, 68, 60, 52, 44].map((r, i) => <circle r={r} fill="none" stroke="#fff" stroke-width={i % 3 ? 0.7 : 1.4} opacity=".16" />)}<circle r="37" fill={ONE} /><circle r="37" fill="none" stroke={TWO} stroke-width="4" /><path d="M-26 0A26 26 0 0 1 26 0" fill={TWO} />{label ?? <path d="M-14 12H14M-9 20H9" stroke={CREAM} stroke-width="3" stroke-linecap="round" />}<circle r="4.6" fill={GROUND} /></g>
    <path d="M0 0L-46-82A94 94 0 0 1-18-92ZM0 0L46 82A94 94 0 0 1 18 92Z" fill="#fff" opacity=".13" />
  </>
);
/** A flower of the seventies, radius 24. */
export const Daisy = ({ petal = CREAM, heart = TWO }: { petal?: string; heart?: string }) => <>{range(8).map((i) => <ellipse cy="-15" rx="6.6" ry="10" fill={petal} transform={`rotate(${i * 45})`} />)}<circle r="8.6" fill={heart} /></>;
const star = "M0-20L5-6.5L19-6L8 2.8L12 16.5L0 8.5L-12 16.5L-8 2.8L-19-6L-5-6.5Z";

const Speaker = ({ step = 0 }: { step?: number }) => <><rect x="-52" y="-176" width="104" height="176" rx="6" fill={WOOD} /><rect x="-43" y="-167" width="86" height="158" rx="3" fill={DARK} />{([[-126, 24], [-56, 34]] as const).map(([y, r], i) => <At x={0} y={y}><circle r={r + 4} fill={WOOD} /><g class={`vinyl-thump step-${step + i * 2}`}><circle r={r} fill="#2c282a" /><circle r={r * 0.72} fill="none" stroke="#fff" stroke-width="2" opacity=".2" /><circle r={r * 0.4} fill={TWO} /></g></At>)}<path d="M-34-14H34" stroke={ONE} stroke-width="4" /></>;
const Radio = () => <><rect x="-86" y="-92" width="172" height="86" rx="16" fill={THREE} /><rect x="-76" y="-82" width="80" height="66" rx="8" fill={CREAM} />{range(6).map((i) => <path d={`M-66 ${-74 + i * 10}H-6`} stroke={WOOD} stroke-width="4" />)}<rect x="14" y="-82" width="62" height="26" rx="4" fill={TWO} /><path d="M20-64V-74M30-64V-70M40-64V-74M50-64V-70M60-64V-74" stroke={DARK} stroke-width="2" /><path d="M44-60V-80" stroke={ONE} stroke-width="3" />{[26, 62].map((x) => <circle cx={x} cy="-34" r="11" fill={CREAM} stroke={DARK} stroke-width="3" />)}<path d="M-60-92C-60-120 60-120 60-92" fill="none" stroke={DARK} stroke-width="7" /><path d="M-60-6V0M60-6V0" stroke={DARK} stroke-width="10" /></>;
const Plant = () => <><path d="M-26 0H26L34-48H-34Z" fill={CREAM} /><path d="M-32-34L-22-20L-11-34L0-20L11-34L22-20L32-34" fill="none" stroke={ONE} stroke-width="5" />{range(7).map((i) => <path d="M0-46C-12-80-14-120 0-150C14-120 12-80 0-46Z" fill={i % 2 ? "#5f8a5a" : "#46704a"} transform={`rotate(${(i - 3) * 23} 0 -46)`} />)}</>;

const STRIPES = [ONE, TWO, THREE, CREAM] as const;
/** A living room around 1975; the record player comes with vinylProps. */
export const vinyl: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <g class="vinyl-sun">{STRIPES.map((fill, i) => <circle cy="452" r={332 - i * 34} fill={fill} />)}<circle cy="452" r="196" fill={GROUND} /></g>
        <Both>{STRIPES.map((fill, i) => <path class={`vinyl-stripe step-${i}`} d={`M${1700} ${206 + i * 34}H620C500 ${206 + i * 34} ${430 - i * 34} ${300 + i * 10} ${430 - i * 34} 560`} pathLength="1" fill="none" stroke={fill} stroke-width="34" />)}</Both>
      </>
    ),
  },
  {
    depth: 2,
    art: (
      <>
        <path d="M-1500 452H1500V476H-1500Z" fill={WOOD} /><path d="M-1500 476H1500V900H-1500Z" fill={DARK_WOOD} /><path d="M-1500 454H1500" stroke="#fff" stroke-width="3" opacity=".25" />{range(26).map((i) => <path d={`M${-1300 + i * 104} 484V620`} stroke={WOOD} stroke-width="3" />)}<path d="M-1500 500H1500" stroke={WOOD} stroke-width="2" opacity=".6" />
        <Both>{range(3).map((i) => <><At x={286 + i * 440} y={454}><Speaker step={i} /></At><At x={416 + i * 440} y={454} s={1.1}><Plant /></At></>)}</Both><At x={590} y={454} s={1.2}><Radio /></At><At x={-590} y={454}>{range(12).map((i) => <rect x={-84 + i * 14} y={-118 - (i % 3) * 4} width="12" height={118 + (i % 3) * 4} rx="1.5" fill={[ONE, CREAM, TWO, THREE, MAIN][i % 5]} />)}</At>
      </>
    ),
  },
];

const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];
const PARTIES: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming", "christmas"];

/** What is printed on the cover: two birds on a heart, a disco star, or flowers. */
function cover(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><path d="M0 62C-92 4-52-66 0-20C52-66 92 4 0 62Z" fill={ONE} /><path d="M0 46C-68 2-38-48 0-10C38-48 68 2 0 46Z" fill={THREE} /><path d="M0 30C-44 0-24-30 0-4C24-30 44 0 0 30Z" fill={CREAM} /></>;
  if (PARTIES.includes(occasion)) return <>{range(5).map((i) => <path d={star} transform={`scale(${4.1 - i * 0.82})`} fill={[ONE, TWO, CREAM, THREE, CREAM][i]} />)}</>;
  return <><At x={-26} y={-22} s={1.9}><Daisy petal={ONE} /></At><At x={36} y={20} s={1.5}><Daisy petal={THREE} /></At><At x={-30} y={44} s={1}><Daisy /></At><At x={44} y={-48} s={0.9}><Daisy /></At></>;
}
const Ball = () => <><path d="M0-82V-46" stroke={DARK} stroke-width="2.4" /><circle cy="-84" r="5" fill={DARK} /><rect x="-8" y="-54" width="16" height="10" fill={DARK} /><circle r="46" fill="#cfd6de" />{range(6).map((row) => range(9).map((col) => { const y = -38 + row * 15; const half = Math.sqrt(46 * 46 - y * y); return <rect x={(-half + (col * half * 2) / 9).toFixed(1)} y={y - 7} width={((half * 2) / 9 - 1.2).toFixed(1)} height="13.6" fill={[CREAM, TWO, "#aab6c4", ONE, "#e9eef2"][(row * 3 + col * 2) % 5]} class={`flicker step-${(row + col) % 8}`} />; }))}</>;

/** The record slides out of its cover and starts to turn. */
export const vinylProps = (occasion: string): Child => (
  <>
    {PARTIES.includes(occasion) && <At x={0} y={150} s={0.72}><g class="vinyl-ball"><Ball /></g></At>}
    <ellipse cx="14" cy="456" rx="205" ry="9" fill={DARK} opacity=".3" />
    <g class="vinyl-out"><At x={78} y={342} s={1.08}><Record /></At></g>
    <g class="vinyl-sleeve"><rect x="-192" y="232" width="222" height="222" rx="3" fill={DARK} /><rect x="-188" y="232" width="218" height="218" rx="3" fill={TWO} /><rect x="-176" y="244" width="194" height="194" fill="none" stroke={CREAM} stroke-width="3" /><At x={-79} y={338}>{cover(occasion)}</At>{range(3).map((i) => <path d={`M-168 ${420 - i * 9}H10`} stroke={[THREE, ONE, CREAM][i]} stroke-width="6" />)}<path d="M26 232V450" stroke="#000" stroke-width="6" opacity=".12" /></g>
    <At x={-150} y={470} s={1.1}><Pop x={0} y={0} step={3}><Daisy /></Pop></At><At x={166} y={474}><Pop x={0} y={0} step={4} s={1.2}><Daisy petal={ONE} heart={CREAM} /></Pop></At>
  </>
);

export const NoteOne = ({ fill }: { fill: string }) => <path d="M4-13V8A6 5 0 1 1 0 4V-15L13-18V-9Z" fill={fill} transform="scale(.55)" />;
export const NoteTwo = ({ fill }: { fill: string }) => <path d="M-6-13L12-17V6A6 5 0 1 1 8 2V-9L-2-7V10A6 5 0 1 1-6 6Z" fill={fill} transform="scale(.55)" />;

export const vinylValance = (
  <svg viewBox="-1200 0 2400 84" preserveAspectRatio="xMidYMin slice">
    {STRIPES.map((fill, i) => <rect x="-1200" y={i * 9} width="2400" height="10" fill={fill} />)}{range(40).map((i) => <g class={`vinyl-bead step-${i % 8}`}>{range(3 + ((i * 3) % 4)).map((n) => <circle cx={-1170 + i * 60} cy={43 + n * 9} r="4.2" fill={STRIPES[(i + n) % 3]} />)}</g>)}
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14"><Both>{[ONE, TWO, THREE].map((color, i) => <Drawn d={`M34 ${22 + i * 8}H70C86 ${22 + i * 8} 86 ${36 + i * 8} 102 ${36 + i * 8}H122`} color={color} width={5} step={i} />)}</Both><g transform="translate(0 30) scale(.29)"><Record /></g></svg>
);
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2"><circle r="23" /><circle r="17" /><circle r="8" /><circle r="2" fill="currentColor" /><path d="M-15-8A17 17 0 0 1-6-16M15 8A17 17 0 0 1 6 16" stroke-width="4" /></g></svg>;
const band = (
  <svg viewBox="-1200 0 2400 72" preserveAspectRatio="xMidYMid slice" class="h-16 w-full">{[ONE, TWO, THREE, DARK].map((color, i) => <path d={`M-1200 ${15 + i * 14}${range(10).map(() => "q60-26 120 0t120 0").join("")}`} fill="none" stroke={color} stroke-width="14" />)}</svg>
);
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    {STRIPES.map((fill, i) => <circle cy="176" r={164 - i * 20} fill={fill} />)}<At x={0} y={128} s={0.72}><Record /></At><rect x="-1200" y="164" width="2400" height="26" fill={WOOD} />
    <Both>{range(3).map((i) => <><At x={218 + i * 300} y={166} s={0.72}><Speaker step={i} /></At><At x={300 + i * 300} y={166} s={0.8}><Plant /></At><g>{range(9).map((n) => <g transform={`translate(${340 + i * 300 + n * 12} 164)`}><rect class={`vinyl-level step-${(n * 3) % 8}`} x="0" y={-30 - ((n * 7) % 5) * 10} width="9" height={30 + ((n * 7) % 5) * 10} fill={STRIPES[n % 3]} /></g>)}</g></>)}</Both>
  </svg>
);

/** A television on wooden legs. */
const television = {
  name: "vinyl-television",
  box: "0 0 300 400",
  art: <><path d="M150 62L92 2M150 62L204 6" stroke={DARK} stroke-width="5" stroke-linecap="round" /><circle cx="92" cy="4" r="7" fill={ONE} /><circle cx="204" cy="8" r="7" fill={ONE} /><path d="M58 356L40 398M242 356L260 398" stroke={DARK_WOOD} stroke-width="12" stroke-linecap="round" /><rect x="6" y="54" width="288" height="312" rx="34" fill={WOOD} /><rect x="16" y="64" width="268" height="292" rx="26" fill={TWO} /></>,
  over: <><rect x="30" y="78" width="240" height="222" rx="42" fill="none" stroke={DARK} stroke-width="10" /><path d="M52 118C56 100 70 94 90 93" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7" />{range(4).map((i) => <path d={`M36 ${318 + i * 9}H156`} stroke={DARK} stroke-width="4" stroke-linecap="round" />)}{[192, 240].map((x, i) => <At x={x} y={332}><circle r="17" fill={CREAM} stroke={DARK} stroke-width="4" /><path d="M0 0V-13" stroke={ONE} stroke-width="4" transform={`rotate(${i ? 50 : -30})`} /></At>)}</>,
};
const disc = { name: "vinyl-disc", box: "-108 -108 216 216", art: <circle r="106" fill={TWO} />, over: <><path d="M0-100A100 100 0 1 0 0 100A100 100 0 1 0 0-100ZM0-64A64 64 0 1 1 0 64A64 64 0 1 1 0-64Z" fill="#1d1a1c" fill-rule="evenodd" />{[94, 87, 80, 73].map((r) => <circle r={r} fill="none" stroke="#fff" opacity=".2" />)}<circle r="65" fill="none" stroke={ONE} stroke-width="5" /><path d="M-52-80A96 96 0 0 1-24-92L-17-66A68 68 0 0 0-38-57ZM52 80A96 96 0 0 0 24 92L17 66A68 68 0 0 0 38 57Z" fill="#fff" opacity=".16" /></> };
const sleeve = { name: "vinyl-sleeve", box: "0 0 300 380", art: <><circle cx="150" cy="96" r="92" fill="#1d1a1c" /><circle cx="150" cy="96" r="72" fill="none" stroke="#fff" opacity=".25" /><rect x="4" y="60" width="292" height="316" rx="4" fill={THREE} /></>, over: <><rect x="18" y="74" width="264" height="246" fill="none" stroke={CREAM} stroke-width="4" />{range(3).map((i) => <path d={`M18 ${336 + i * 12}H282`} stroke={[TWO, ONE, CREAM][i]} stroke-width="9" />)}<At x={262} y={338} s={1.3}><Daisy /></At></> };
const cassette = {
  name: "vinyl-cassette",
  box: "0 0 300 200",
  art: <><rect x="2" y="2" width="296" height="196" rx="14" fill={DARK} /><path d="M66 198L78 168H222L234 198Z" fill="#000" opacity=".35" /></>,
  over: <><rect x="16" y="14" width="268" height="146" rx="8" fill="none" stroke={TWO} stroke-width="8" />{range(3).map((i) => <path d={`M18 ${134 + i * 9}H282`} stroke={[ONE, TWO, THREE][i]} stroke-width="8" />)}{[104, 196].map((x) => <At x={x} y={180}><circle r="11" fill={CREAM} /><g class="vinyl-spin"><path d="M0-11V-5M0 11V5M-11 0H-5M11 0H5" stroke={DARK} stroke-width="4" /></g></At>)}{[[12, 12], [288, 12], [12, 188], [288, 188]].map(([x, y]) => <circle cx={x} cy={y} r="4" fill={CREAM} opacity=".7" />)}</>,
};

/** Inside of the living room, as src/views/scenes/body.tsx asks of every theme. */
export const VINYL_BODY = { heading, seal, band, ending, frames: { arch: television, circle: disc, polaroid: disc, portrait: sleeve, wide: cassette } };
