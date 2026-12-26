import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const NIGHT = "#10203f";
const ROYAL = "#1d3a6b";
const BLUE = "#2f5a9c";
const SKY = "#7fa3dc";
const GOLD = "#e0b354";
const PALE = "#f6d98a";
const CREAM = "#fff3cf";
const WHITE = "#fbf6ea";
const TURQUOISE = "#2bb3a9";
const TEAL = "#157a7c";
const CORAL = "#d8614a";
const MAROON = "#8c2f3a";
const ROSE = "#ef9a9a";
const SAND = "#d9a05b";
const DUNE = "#b5783f";
const EARTH = "#7d4f35";
const LEAF = "#2f8a63";
const INK = "#1b1626";
const SKIN = "#cf9468";

/** Khatam, the star of two squares; radius 10. */
const STAR8 = "M0-10L2.9-7.1L7.1-7.1L7.1-2.9L10 0L7.1 2.9L7.1 7.1L2.9 7.1L0 10L-2.9 7.1L-7.1 7.1L-7.1 2.9L-10 0L-7.1-2.9L-7.1-7.1L-2.9-7.1Z";

/** One glazed tile. */
export const Khatam = ({ outer = TURQUOISE, inner = CREAM }: { outer?: string; inner?: string }) => (
  <>
    <path d={STAR8} fill={GOLD} transform="scale(1.12)" /><path d={STAR8} fill={outer} /><path d={STAR8} fill={inner} transform="scale(.56) rotate(22.5)" /><circle r="2" fill={outer} />
  </>
);
const TILES = [[TURQUOISE, CREAM], [CORAL, PALE], [BLUE, WHITE], [PALE, TEAL]] as const;
const tile = (n: number) => { const [outer, inner] = TILES[n % TILES.length] ?? TILES[0]; return <Khatam outer={outer} inner={inner} />; };

/** Pointed arch whose sides swing outwards at the tip. */
const ogee = (x: number, half: number, top: number, spring: number, bottom: number) =>
  `M${x - half} ${bottom}V${spring}C${x - half} ${spring - (spring - top) * 0.54} ${x - half * 0.35} ${spring - (spring - top) * 0.58} ${x} ${top}C${x + half * 0.35} ${spring - (spring - top) * 0.58} ${x + half} ${spring - (spring - top) * 0.54} ${x + half} ${spring}V${bottom}`;

/** Places for tiles at even distances on the left half of such an arch, from its foot to just before the tip. */
function along(half: number, top: number, spring: number, bottom: number, count: number) {
  const rise = spring - top;
  const curve = range(61).map((i) => {
    const t = i / 60;
    const u = 1 - t;
    const mix = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    return [mix(-half, -half, -half * 0.35, 0), mix(spring, spring - rise * 0.54, spring - rise * 0.58, top)] as const;
  });
  const line = [[-half, bottom] as const, ...curve];
  const lengths = line.slice(1).map(([x, y], i) => { const [a, b] = line[i] ?? [x, y]; return Math.hypot(x - a, y - b); });
  const step = lengths.reduce((sum, length) => sum + length, 0) / count;
  return range(count).map((i) => {
    let left = step * (i + 0.4);
    let k = 0;
    while (k < lengths.length - 1 && left > (lengths[k] ?? 0)) { left -= lengths[k] ?? 0; k += 1; }
    const [ax, ay] = line[k] ?? [0, 0];
    const [bx, by] = line[k + 1] ?? [0, 0];
    const t = left / (lengths[k] || 1);
    return [Math.round(ax + (bx - ax) * t), Math.round(ay + (by - ay) * t)] as const;
  });
}
const BAND = along(180, 58, 236, 436, 13);

/** Fanous, a lantern of brass and coloured glass; hangs from 0,0, 40 wide and 84 high. */
const Fanous = ({ step = 0, glass = CORAL }: { step?: number; glass?: string }) => (
  <>
    <g class={`pijar step-${step}`} fill="#ffcf70">{([[44, 0.06], [35, 0.09], [26, 0.16]] as const).map(([r, o]) => <circle cy="50" r={r} opacity={o} />)}</g>
    <path d="M0 0V8" stroke={GOLD} stroke-width="2.5" /><circle cy="11" r="4" fill="none" stroke={GOLD} stroke-width="2.5" /><path d="M-15 28C-13 18-4 20 0 13C4 20 13 18 15 28Z" fill={GOLD} /><path d="M-19 28H19V33H-19Z" fill={PALE} />
    <path d="M-16 33H16L20 52L13 72H-13L-20 52Z" fill="#7a5a24" /><path d="M-13 35H-5L-6 52L-5 70H-11L-17 52Z" fill={glass} /><path d="M13 35H5L6 52L5 70H11L17 52Z" fill={glass} /><path d="M-3 35H3L4 52L3 70H-3L-4 52Z" fill={CREAM} class={`pijar step-${step}`} />
    <path d="M-20 52H20" stroke={GOLD} stroke-width="2.5" /><path d="M-15 72H15L19 80H-19Z" fill={GOLD} /><path d="M-12 80H12V84H-12Z" fill={PALE} />
  </>
);

/** A date palm; foot at 0,0 and 190 high. */
const Palm = () => (
  <>
    <path d="M-7 0C-2-50-10-100 4-150L13-148C2-100 10-50 9 0Z" fill="#8a5a3a" /><path d={range(9).map((i) => `M-7 ${-12 - i * 15}L10 ${-17 - i * 15}`).join("")} stroke="#6b4430" stroke-width="3" />
    <g transform="translate(8 -150)"><g class="pelepah">{([[-150, 1], [-118, 0.94], [-88, 0.8], [-58, 0.86], [-28, 0.98], [6, 0.92], [178, 0.9]] as const).map(([r, s], i) => <path d="M0 0C24-18 56-18 78 10C56-2 26 0 0 0Z" fill={i % 2 ? LEAF : "#1f6b52"} transform={`rotate(${r}) scale(${s})`} />)}</g><path d="M-6 4C-14 14-12 26-8 28M4 4C10 14 10 24 6 28" stroke={DUNE} stroke-width="2" fill="none" />{([[-9, 24], [-13, 17], [-5, 18], [6, 25], [10, 17], [2, 15]] as const).map(([x, y]) => <circle cx={x} cy={y} r="4.4" fill={CORAL} />)}</g>
  </>
);

/** The goat-hair tent of the desert, lit from inside; 230 wide. */
const Tent = () => (
  <>
    <path d="M-104 0V-44L-54-74L0-52L54-74L104-44V0Z" fill="#3b2430" /><path d="M-24 0V-46Q0-60 24-46V0Z" fill="#ffd98a" /><path d="M-24 0V-46Q-10-54-6-54C-8-30-16-12-24 0ZM24 0V-46Q10-54 6-54C8-30 16-12 24 0Z" fill={MAROON} />
    <path d="M-122-36L-54-80L0-54L54-80L122-36L104-34L54-64L0-40L-54-64L-104-34Z" fill={MAROON} /><path d="M-108-36L-54-70L0-46L54-70L108-36" fill="none" stroke={PALE} stroke-width="3" stroke-dasharray="8 6" /><path d="M-54-80V-92M54-80V-92M-122-36L-146 0M122-36L146 0" stroke={SAND} stroke-width="3" />
  </>
);

/** Houses of mud brick with a wind tower; foot at 0,0 and about 250 wide. */
const Town = ({ step }: { step: number }) => (
  <>
    <path d="M-124 0V-66H-72V-104H-22V-78H18V-138H58V-60H124V0Z" fill="#2b4a80" /><path d="M-72-104v-8h8v8M-56-104v-8h8v8M-40-104v-8h8v8M66-60v-8h8v8M84-60v-8h8v8M102-60v-8h8v8" fill="#2b4a80" /><path d="M24-132V-112M32-132V-112M44-132V-112M52-132V-112" stroke={NIGHT} stroke-width="4" />
    <g class={`lampu step-${step % 8}`} fill={PALE}><path d="M-60-76v-12q6-9 12 0v12ZM-106-30v-14q7-10 14 0v14ZM78-26v-14q7-10 14 0v14Z" /></g><g class={`lampu step-${(step + 3) % 8}`} fill={PALE}><path d="M-46-34v-16q8-11 16 0v16ZM30-74v-12q6-9 12 0v12ZM0-36v-14q7-10 14 0v14Z" /></g>
  </>
);

/** Camel, looking to the right; feet at 0,0, about 200 wide and 190 high. */
const Camel = ({ cloth = MAROON }: { cloth?: string }) => (
  <>
    <path class="ekor-unta" d="M-82-104C-92-92-88-78-92-66" fill="none" stroke={EARTH} stroke-width="5" stroke-linecap="round" />
    {([[-48, 1], [40, 0]] as const).map(([x, odd]) => <g transform={`translate(${x} -84)`}><g class={`kaki-unta ${odd ? "unta-balas" : ""}`}><path d="M-9-6H9L6 40L8 76Q0 86-10 80L-5 40Z" fill={DUNE} /></g></g>)}
    <path d="M-84-96C-84-124-60-122-46-130C-34-158-8-160 4-132C22-128 40-124 54-108C72-104 74-128 80-150C82-166 96-172 108-166L128-158C132-150 124-144 114-146L102-144C98-120 92-84 62-76C30-64-40-66-66-72C-80-76-84-84-84-96Z" fill={SAND} />
    <path d="M94-166L90-180L100-168Z" fill={DUNE} /><path d="M106-158q4 3 8 0" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" /><path d="M118-150q5 1 8-2" fill="none" stroke={EARTH} stroke-width="2" stroke-linecap="round" /><path d="M90-160L116-146M92-150C90-120 60-112 30-116" fill="none" stroke={CORAL} stroke-width="3" />{range(3).map((i) => <circle cx={86 - i * 13} cy={-124 + i * 6} r="3.4" fill={i % 2 ? TURQUOISE : PALE} />)}
    {([[-66, 0], [54, 1]] as const).map(([x, odd]) => <g transform={`translate(${x} -84)`}><g class={`kaki-unta ${odd ? "unta-balas" : ""}`}><path d="M-10-8H10L6 40L9 78Q0 88-11 82L-5 40Z" fill={SAND} /></g></g>)}
    <path d="M-58-130C-40-162 4-164 18-130L24-88Q-18-78-62-88Z" fill={cloth} /><path d="M-62-88Q-18-78 24-88L22-100Q-18-90-60-100Z" fill={PALE} /><path d="M-56-116Q-20-106 20-116" fill="none" stroke={PALE} stroke-width="8" /><path d="M-56-116Q-20-106 20-116" fill="none" stroke={TEAL} stroke-width="4" stroke-dasharray="7 5" /><path d={range(9).map((i) => `M${-58 + i * 10} ${-85 + Math.sin((i / 8) * Math.PI) * 4}v11`).join("")} stroke={CORAL} stroke-width="4" stroke-linecap="round" /><path d="M-44-140Q-20-158 6-140L2-132Q-20-148-40-132Z" fill={EARTH} />
  </>
);

/** A small rose, as grown for rose water. */
const Taif = ({ x, y, s = 1, step = 0, fill = ROSE }: { x: number; y: number; s?: number; step?: number; fill?: string }) => (
  <At x={x} y={y}>
    {([[-105, LEAF], [105, "#1f6b52"]] as const).map(([r, tone]) => <At x={0} y={3} r={r} s={0.78 * s}><Leaf fill={tone} /></At>)}
    <g class={`taif step-${step % 8}`}><g transform={`scale(${s})`}>{range(6).map((i) => <circle cy="-10" r="9.5" fill={fill} stroke={MAROON} stroke-width=".8" transform={`rotate(${i * 60})`} />)}<circle r="10" fill="#f7c0b8" /><path d="M-6 0A6 6 0 1 1 3 5M-2 0A3 3 0 1 1 2 2" fill="none" stroke={MAROON} stroke-width="1.8" stroke-linecap="round" /></g></g>
  </At>
);

/** The Arab world: glazed tiles set themselves into a gate, under a crescent over the dunes. */
export const arab: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <g transform="translate(0 196)"><g class="girih" fill="none" stroke={BLUE} stroke-width="2">{range(8).map((i) => <path d="M-122-122H122V122H-122Z" transform={`rotate(${i * 11.25})`} />)}</g></g>
        <g class="sabit"><path d="M34 118A74 74 0 1 0 34 252A58 58 0 1 1 34 118Z" fill={PALE} transform="translate(-6 0)" /></g>
        {([[76, 150, 0.8], [96, 236, 0.5], [-108, 148, 0.5], [50, 184, 0.55], [330, 90, 0.7], [-420, 60, 0.8], [560, 170, 0.6], [-640, 130, 0.7], [860, 70, 0.8], [-900, 180, 0.6]] as const).map(([x, y, s], i) => <At x={x} y={y}><g class={`lampu step-${i % 8}`}><path d={STAR8} fill={CREAM} transform={`scale(${s})`} /></g></At>)}
      </>
    ),
  },
  { depth: 1, art: <><Both>{range(4).map((i) => <At x={390 + i * 470} y={366} s={i % 2 ? 0.85 : 1.05}><Town step={i * 3} /></At>)}</Both><Ridge y={360} height={70} step={900} fill={EARTH} /></> },
  {
    depth: 2,
    art: (
      <>
        <g class="kafilah">{range(4).map((i) => <At x={-900 + i * 92} y={372} s={0.36}><Camel cloth={i % 2 ? TEAL : MAROON} /></At>)}</g>
        <Ridge y={410} height={84} step={760} fill={DUNE} /><Both>{range(4).map((i) => <><At x={470 + i * 480} y={430} s={1}><Tent /></At><At x={292 + i * 480} y={438} s={1.1}><Palm /></At><At x={620 + i * 480} y={438} s={0.86}><Palm /></At></>)}</Both>
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={438} fill={SAND} />
        <path d={`${ogee(0, 160, 92, 240, 440)}Z M-214 440V44H214V440Z`} fill={ROYAL} fill-rule="evenodd" /><path d={range(13).map((i) => `M${-214 + i * 33} 45V32h8V20h17V32h8V45Z`).join("")} fill={ROYAL} /><path d="M-214 46H214" stroke={GOLD} stroke-width="4" /><path d="M-211 440V48M211 440V48" stroke={GOLD} stroke-width="5" />
        <path d={ogee(0, 160, 92, 240, 440)} fill="none" stroke={GOLD} stroke-width="5" />
        <Both><g fill="none" stroke={SKY} stroke-width="3" stroke-linecap="round"><path d="M198 70C170 66 150 84 128 78C112 72 116 56 130 58C140 60 138 70 130 70M198 70C196 96 206 116 194 136C186 148 174 140 180 130" /></g><At x={190} y={74} s={1.3}><Khatam outer={CORAL} inner={PALE} /></At></Both>
        {[1, -1].map((side) => <g transform={side < 0 ? "scale(-1 1)" : undefined}><g class="ubin-deret">{BAND.map(([x, y], i) => <g transform={`translate(${x} ${y})`}><g class="ubin"><g transform="scale(1.72)">{tile(i)}</g></g></g>)}</g></g>)}
        <g transform="translate(0 66)"><g class="ubin ubin-kunci"><g transform="scale(2.7)"><Khatam outer={TURQUOISE} inner={PALE} /></g></g></g>
        <Both><g transform="translate(104 158)"><g class="fanus step-2"><Fanous step={3} glass={TURQUOISE} /></g></g></Both>
        <path d="M-236 438H236V452H-236Z" fill={WHITE} /><path d="M-252 452H252V466H-252Z" fill="#d9cba8" />
      </>
    ),
  },
  { depth: 4, art: <><Ground y={466} fill={TEAL} /><path d="M-2100 467H2100" stroke={GOLD} stroke-width="5" />{range(85).map((i) => <At x={(i - 42) * 50} y={490} s={1.5}><path d={STAR8} fill={i % 2 ? PALE : TURQUOISE} /></At>)}</> },
  { depth: 5, art: <Both>{range(18).map((i) => <Taif x={220 + i * 100} y={480 - (i % 3) * 7} s={i % 2 ? 0.95 : 1.3} step={i} fill={i % 3 === 1 ? "#ffd9d0" : ROSE} />)}</Both> },
];

/** A mosque on the horizon, only for the occasions of Muslim families. */
const Mosque = () => (
  <g class="kubah-masjid">
    <path d="M-62 440V372C-86 340-38 316 0 282C38 316 86 340 62 372V440Z" fill={SKY} /><path d="M-66 370H66V379H-66Z" fill={GOLD} /><path d="M-1.5 282V262H1.5V282Z" fill={GOLD} /><path d="M4 252A8 8 0 1 0 4 266A6.2 6.2 0 1 1 4 252Z" fill={GOLD} />
    <Both><path d="M62 440V396C56 382 70 374 82 362C94 374 108 382 102 396V440Z" fill="#6288c6" /><path d="M112 440V300H126V440Z" fill="#6288c6" /><path d="M108 330H130V336H108ZM109 298H129V304H109Z" fill={GOLD} /><path d="M111 298C111 284 119 280 119 266C119 280 127 284 127 298Z" fill={GOLD} /></Both>
    <path d={`${ogee(0, 15, 386, 412, 440)}Z`} fill={CREAM} /><Both><path d={`${ogee(34, 7, 396, 408, 424)}Z${ogee(52, 6, 398, 409, 424)}Z`} fill={PALE} /></Both>
  </g>
);

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke={MAROON} stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill="#e57d5e" opacity=".7" /><circle cx="8.5" cy="2.5" r="2.3" fill="#e57d5e" opacity=".7" /></>;

/** In a white thobe under a dark cloak with a gold hem; feet at 0,0 and 150 high. */
const Groom = () => (
  <>
    <path d="M-14-4H-2V2H-16ZM2-4H14L16 2H2Z" fill={EARTH} /><path d="M-18-106Q0-114 18-106L22-5Q0 0-22-5Z" fill={WHITE} /><path d="M0-106V-60" stroke="#d9cba8" stroke-width="2.5" /><circle cy="-96" r="1.8" fill={GOLD} /><circle cy="-84" r="1.8" fill={GOLD} />
    <path d="M-12-109C-36-104-44-60-40-6L-15-2C-20-40-18-80-7-108ZM12-109C36-104 44-60 40-6L15-2C20-40 18-80 7-108Z" fill="#2a2030" /><path d="M-7-108C-18-80-20-40-15-2M7-108C18-80 20-40 15-2" fill="none" stroke={GOLD} stroke-width="4.5" /><path d="M-40-6L-15-2M40-6L15-2" stroke={GOLD} stroke-width="3" />
    <path d="M-30-62L-8-54M30-62L8-54" stroke={WHITE} stroke-width="11" stroke-linecap="round" /><path d="M-7-53H7" stroke={SKIN} stroke-width="9" stroke-linecap="round" />
    <g class="kepala-arab"><path d="M-20-132C-22-154 22-154 20-132L26-96Q14-90 10-104H-10Q-14-90-26-96Z" fill={WHITE} /><rect x="-5" y="-114" width="10" height="9" fill="#b57a50" /><circle cy="-123" r="13.5" fill={SKIN} /><path d="M-16-126C-12-140 12-140 16-126Q8-134 0-134T-16-126Z" fill={WHITE} /><path d="M-11-116C-8-106 8-106 11-116Q6-113 0-113T-11-116Z" fill={INK} /><path d="M-19-137Q0-146 19-137M-19-141Q0-150 19-141" fill="none" stroke={INK} stroke-width="3.2" /><g transform="translate(0 -121)"><Face /></g></g>
  </>
);

/** In an ivory gown embroidered with gold, with a long veil and gold on the forehead. */
const Bride = () => (
  <>
    <path d="M-20-120C-46-90-54-40-56-3H56C54-40 46-90 20-120Z" fill="#f7e6cf" opacity=".9" /><path d="M-56-3H56" stroke={GOLD} stroke-width="4" /><path d="M-13-74H13C26-50 40-26 44-4Q0 4-44-4C-40-26-26-50-13-74Z" fill={WHITE} /><path d="M-44-4Q0 4 44-4L41-16Q0-7-41-16Z" fill={GOLD} /><path d="M0-72C-10-50-14-34-12-12M0-72C10-50 14-34 12-12M0-70V-12" fill="none" stroke={GOLD} stroke-width="2.4" stroke-dasharray="1 5" stroke-linecap="round" />{([[-26, -28], [26, -28], [0, -34]] as const).map(([x, y]) => <At x={x} y={y} s={0.62}><path d={STAR8} fill={PALE} /></At>)}
    <path d="M-16-104Q0-111 16-104L14-70H-14Z" fill={WHITE} /><path d="M-12-104Q0-78 12-104Z" fill={GOLD} /><path d="M-14-72H14" stroke={GOLD} stroke-width="5" /><path d="M-15-102L-31-70L-10-58M15-102L31-70L10-58" fill="none" stroke={WHITE} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><path d="M-9-57H9" stroke={SKIN} stroke-width="9" stroke-linecap="round" />
    <At x={0} y={-60} s={0.6}><circle cx="-10" r="10" fill={ROSE} /><circle cx="10" r="10" fill={CORAL} /><circle cy="-10" r="10" fill="#ffd9d0" /><circle cy="6" r="9" fill={ROSE} /></At>
    <g class="kepala-arab"><path d="M-19-118C-22-148 22-148 19-118C20-104 14-98 0-97C-14-98-20-104-19-118Z" fill="#f7e6cf" /><circle cy="-119" r="12.5" fill={SKIN} /><path d="M-13-121C-12-136 12-136 13-121Q6-130 0-130T-13-121Z" fill={WHITE} /><path d="M-15-128Q0-140 15-128" fill="none" stroke={GOLD} stroke-width="3.5" /><path d="M0-133V-125" stroke={GOLD} stroke-width="2" /><circle cy="-124" r="2.6" fill={TURQUOISE} /><g transform="translate(0 -116)"><Face /></g></g>
  </>
);

/** A child in feast clothes with a lantern; feet at 0,0 and 118 high. */
const LanternChild = ({ look }: { look: "boy" | "girl" }) => {
  const girl = look === "girl";
  return (
    <>
      <path d="M-10-3H-1M2-3H11" stroke={EARTH} stroke-width="6" stroke-linecap="round" /><path d={girl ? "M-12-74H12L27-5Q0 1-27-5Z" : "M-14-78Q0-84 14-78L18-5Q0 0-18-5Z"} fill={girl ? CORAL : WHITE} />{girl ? <path d="M-27-5Q0 1 27-5L25-14Q0-8-25-14Z" fill={PALE} /> : <path d="M-14-78L-6-79L-7-28L-17-28ZM14-78L6-79L7-28L17-28Z" fill={TEAL} />}<path d={girl ? "M-14-76Q0-82 14-76L12-50H-12Z" : "M0-78V-40"} fill={girl ? CORAL : "none"} stroke={girl ? "none" : GOLD} stroke-width="2" />{girl && <path d="M-12-50H12" stroke={PALE} stroke-width="5" />}
      <path d="M-13-74L-24-50" stroke={girl ? CORAL : WHITE} stroke-width="10" stroke-linecap="round" /><circle cx="-25" cy="-46" r="4.5" fill={SKIN} />
      <g class="bawa-fanus"><path d="M13-74L36-66" stroke={girl ? CORAL : WHITE} stroke-width="10" stroke-linecap="round" /><circle cx="40" cy="-65" r="4.8" fill={SKIN} /><g transform="translate(41 -62) scale(.72)"><g class="fanus step-1"><Fanous step={girl ? 1 : 4} glass={girl ? TURQUOISE : CORAL} /></g></g></g>
      <g class="kepala-arab">{girl && <path d="M-18-94C-20-120 20-120 18-94C20-80 16-70 0-68C-16-70-20-80-18-94Z" fill={TEAL} />}<circle cy="-93" r={girl ? 13 : 14.5} fill={SKIN} />{girl ? <path d="M-13.5-95C-12-110 12-110 13.5-95Q6-103 0-103T-13.5-95Z" fill={TEAL} /> : <><path d="M-15-95C-14-104-8-106 0-106T14-104 15-95L13-100H-13Z" fill={INK} /><path d="M-14-100C-14-115 14-115 14-100Q0-106-14-100Z" fill={WHITE} /><path d="M-14-100Q0-106 14-100" fill="none" stroke={GOLD} stroke-width="2.6" /></>}<g transform="translate(0 -90)"><Face /></g></g>
    </>
  );
};

/** A child sitting; bottom at 0,0 and 78 high. */
const Rider = ({ coat, turban, wave = false }: { coat: string; turban: string; wave?: boolean }) => (
  <>
    <path d="M-26 0C-30-14-14-20 0-18C14-20 30-14 26 0Z" fill={turban} /><path d="M-13-46Q0-52 13-46L16-10H-16Z" fill={coat} /><path d="M-16-16H16" stroke={PALE} stroke-width="5" /><path d="M-12-42L-20-20" stroke={coat} stroke-width="9" stroke-linecap="round" /><circle cx="-20" cy="-16" r="4.4" fill={SKIN} />
    <g transform="translate(12 -42)"><g class={wave ? "salam" : ""}><path d={wave ? "M0 0L18-16" : "M0 0L9 22"} stroke={coat} stroke-width="9" stroke-linecap="round" /><circle cx={wave ? 21 : 9} cy={wave ? -19 : 26} r="4.4" fill={SKIN} /></g></g>
    <circle cy="-60" r="13.5" fill={SKIN} /><path d="M-15-63C-20-82 18-86 15-63Q0-72-15-63Z" fill={turban} /><path d="M-15-65C-6-76 6-78 14-72" fill="none" stroke={PALE} stroke-width="2.4" /><circle cy="-73" r="3.4" fill={CORAL} stroke={PALE} stroke-width="1.5" /><g transform="translate(1 -57)"><Face /></g>
  </>
);

/** Two children on a flying carpet, as in the old tales. */
const Carpet = () => (
  <g class="permadani-datang">
    <g class="permadani">
      <path d="M-168-6C-120-34-84 18-24 2S88-28 168 0L152 34C92 6 54 32-6 38S-112 4-152 34Z" fill={MAROON} /><path d="M-154-1C-114-20-84 26-22 10S86-18 154 4L146 24C90 0 52 24-8 30S-110-2-146 24Z" fill="none" stroke={PALE} stroke-width="4" />
      {([[-108, 7, 1.3], [-56, 16, 1], [-6, 20, 1.5], [44, 12, 1], [98, 6, 1.3]] as const).map(([x, y, s], i) => <At x={x} y={y} s={s}><path d={STAR8} fill={i % 2 ? TURQUOISE : PALE} transform="scale(.8)" /></At>)}
      <path d={range(6).map((i) => `M${-166 + i * 2.8} ${-2 + i * 6.4}l-15 5M${166 - i * 2.8} ${3 + i * 5.6}l15 5`).join("")} stroke={PALE} stroke-width="3" stroke-linecap="round" />
      <At x={-46} y={6} s={1.06}><Rider coat={TEAL} turban={PALE} /></At><At x={44} y={2} s={1.06}><Rider coat={CORAL} turban={WHITE} wave /></At>
    </g>
  </g>
);

const Trail = () => <>{([[-150, 372, 0.9, 1], [-186, 404, 0.7, 3], [-112, 398, 0.6, 5], [150, 372, 0.8, 2], [190, 396, 0.6, 6], [116, 402, 0.7, 4]] as const).map(([x, y, s, step]) => <At x={x} y={y}><g class={`lampu step-${step}`}><path d={STAR8} fill={PALE} transform={`scale(${s})`} /></g></At>)}</>;

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];
const MUSLIM: readonly string[] = ["eid_fitr", "aqiqah", "khitanan"];

/** A couple, children with lanterns before a mosque, children on a flying carpet, or a guide with a camel. */
export function arabProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <path d="M-128 480H128L144 502H-144Z" fill={MAROON} /><path d="M-122 484H122L132 498H-132Z" fill="none" stroke={PALE} stroke-width="3" />
        <Both><At x={124} y={400} s={1.08}><Fanous step={2} glass={CORAL} /></At></Both><At x={-44} y={488} s={1.2}><Groom /></At><At x={46} y={488} s={1.2}><Bride /></At>
      </>
    );
  }
  if (MUSLIM.includes(occasion)) return <><Mosque /><At x={-104} y={488} s={1.14}><LanternChild look="girl" /></At><g transform="translate(104 488) scale(-1.14 1.14)"><LanternChild look="boy" /></g></>;
  if (!occasion || MERRY.includes(occasion)) return <><Trail /><At x={0} y={400} s={1.06}><Carpet /></At></>;
  return (
    <>
      <At x={-46} y={488} s={1.16}><g class="unta"><Camel /></g></At><At x={138} y={488} s={1.08}><LanternChild look="boy" /></At>
    </>
  );
}

/** Cut brass with small lanterns below it. */
export const arabValance = (
  <svg viewBox="-1200 0 2400 104" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="26" fill={TEAL} /><path d="M-1200 2H1200M-1200 26H1200" stroke={GOLD} stroke-width="4" />{range(61).map((i) => <At x={(i - 30) * 40} y={14}><path d={STAR8} fill={i % 2 ? PALE : TURQUOISE} transform="scale(.86)" /></At>)}
    <path d={range(60).map((i) => `M${-1200 + i * 40} 28q20 2 20 16q0-14 20-16Z`).join("")} fill={GOLD} />
    {range(15).map((i) => <At x={(i - 7) * 160 + 20} y={42} s={0.6}><g class={`fanus step-${(i * 3) % 8}`}><path d="M0 0V14" stroke={GOLD} stroke-width="3" /><g transform={`translate(0 ${i % 2 ? 2 : 12})`}><Fanous step={i % 8} glass={i % 2 ? CORAL : TURQUOISE} /></g></g></At>)}
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <g fill="none" stroke={GOLD} stroke-width="3" stroke-linecap="round"><path class="sulur-arab" pathLength="1" d="M26 30C40 8 62 10 64 26C65 38 50 40 49 30" /><path class="sulur-arab" pathLength="1" d="M60 38C74 54 96 48 96 34C96 23 82 23 83 32M94 28C102 18 116 20 124 30" /></g>
      <At x={72} y={14} r={40} s={0.34}><Leaf fill={TURQUOISE} /></At><At x={76} y={48} r={150} s={0.34}><Leaf fill={TURQUOISE} /></At><At x={110} y={34} s={0.5}><path d={STAR8} fill={CORAL} /></At>
    </Both>
    <At x={0} y={30} s={2.5}><Khatam /></At>
  </svg>
);

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M-13-13H13V13H-13Z" /><path d="M-13-13H13V13H-13Z" transform="rotate(45)" /><path d="M-7.6-7.6H7.6V7.6H-7.6Z" transform="rotate(22.5)" /><path d="M-7.6-7.6H7.6V7.6H-7.6Z" transform="rotate(67.5)" /><circle r="2.6" /></g>
  </svg>
);

/** Zellij: stars and crosses cut from glazed tiles. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={GOLD} /><rect x="-1200" y="4" width="2400" height="48" fill={WHITE} />
    {range(49).map((i) => <At x={(i - 24) * 50} y={28}><path d="M25-24L31-14H45V14H31L25 24L19 14H5V-14H19Z" fill={i % 2 ? BLUE : CORAL} /><path d={STAR8} fill={WHITE} transform="scale(2.3)" /><path d={STAR8} fill={TEAL} transform="scale(2.02)" /><path d={STAR8} fill={PALE} transform="scale(1.05) rotate(22.5)" /></At>)}
  </svg>
);

/** The oasis where the caravan rests. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <path d="M22 18A42 42 0 1 0 22 92A33 33 0 1 1 22 18Z" fill={PALE} />{([[-150, 30, 0.6], [120, 22, 0.7], [260, 44, 0.5], [-300, 40, 0.6], [60, 60, 0.4], [-70, 58, 0.4]] as const).map(([x, y, s], i) => <At x={x} y={y}><g class={`lampu step-${i}`}><path d={STAR8} fill={CREAM} transform={`scale(${s})`} /></g></At>)}
    <Ridge y={136} height={54} step={700} fill={EARTH} /><Ridge y={152} height={36} step={520} fill={DUNE} />
    <At x={-116} y={156} s={0.62}><Tent /></At><At x={318} y={158} s={0.62}><Tent /></At><At x={-214} y={160} s={0.6}><Palm /></At><At x={40} y={158} s={0.62}><Palm /></At><At x={74} y={160} s={0.46}><Palm /></At><At x={-360} y={160} s={0.7}><Palm /></At><At x={218} y={160} s={0.56}><Palm /></At>
    <Ground y={156} fill={SAND} /><path d="M-60 172C-20 158 150 158 190 172C150 186-20 186-60 172Z" fill={TEAL} /><path d="M10 170H76M52 177H112" stroke={PALE} stroke-width="2.6" stroke-linecap="round" opacity=".8" /><At x={150} y={164} s={0.4}><Camel /></At><At x={-290} y={172} s={0.5}><Camel cloth={TEAL} /></At><At x={-36} y={130} s={0.4}><Fanous step={2} glass={CORAL} /></At>
    <Both>{range(3).map((i) => <Taif x={350 + i * 46} y={182 - (i % 2) * 5} s={i % 2 ? 0.55 : 0.75} step={i} />)}</Both>
  </svg>
);

const Corner = ({ x, y }: { x: number; y: number }) => <><Taif x={x} y={y} s={1.45} step={2} /><Taif x={x + 38} y={y + 12} s={0.95} step={3} fill="#ffd9d0" /></>;

/** A gate set with tiles; it lies over the photo, so the photo gets the pointed shape. */
const gate = {
  name: "arab-gate",
  box: "0 0 300 400",
  art: <rect x="50" y="60" width="200" height="320" fill={NIGHT} />,
  over: (
    <>
      <path d={`${ogee(150, 96, 74, 188, 372)}Z M14 392V22H286V392Z`} fill={TEAL} fill-rule="evenodd" /><path d="M14 392V22H286V392Z" fill="none" stroke={GOLD} stroke-width="6" /><path d={range(8).map((i) => `M${18 + i * 34} 22V12h7V2h12V12h7V22Z`).join("")} fill={GOLD} /><path d={`${ogee(150, 96, 74, 188, 372)}Z`} fill="none" stroke={GOLD} stroke-width="6" />
      <g transform="translate(150 0)">{[1, -1].map((side) => <g transform={side < 0 ? "scale(-1 1)" : undefined}>{along(115, 48, 186, 376, 10).map(([x, y], i) => <At x={x} y={y} s={1.26}>{tile(i)}</At>)}</g>)}<At x={0} y={50} s={1.9}><Khatam outer={CORAL} inner={PALE} /></At></g>
      <Corner x={38} y={366} /><g transform="translate(300 0) scale(-1 1)"><Corner x={38} y={366} /></g>
    </>
  ),
};

/** Mashrabiya: a window of turned wood with its shutters open. */
const shutters = {
  name: "arab-shutters",
  box: "0 0 300 380",
  art: (
    <>
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}><path d="M56 40L4 14V366L56 340Z" fill={EARTH} />{range(9).map((i) => <At x={30} y={62 + i * 32} s={1.15}><path d={STAR8} fill={i % 2 ? PALE : SAND} /><circle r="3.4" fill={EARTH} /></At>)}<path d="M56 40L4 14V366L56 340Z" fill="none" stroke={SAND} stroke-width="4" /></g>)}<rect x="52" y="30" width="196" height="320" fill={SAND} />
    </>
  ),
  over: <><path d={`${ogee(150, 84, 46, 120, 334)}Z M56 346V34H244V346Z`} fill={EARTH} fill-rule="evenodd" /><path d={`${ogee(150, 84, 46, 120, 334)}Z`} fill="none" stroke={GOLD} stroke-width="5" /><At x={76} y={54} s={1.1}><path d={STAR8} fill={PALE} /></At><At x={224} y={54} s={1.1}><path d={STAR8} fill={PALE} /></At><path d="M40 344H260V360H40Z" fill={GOLD} /><Corner x={222} y={350} /></>,
};

/** A rosette of tiles around the photo. */
const rosette = {
  name: "arab-rosette",
  box: "-150 -150 300 300",
  art: (
    <>
      <path d={STAR8} fill={GOLD} transform="scale(15)" /><path d={STAR8} fill={TEAL} transform="scale(14.4)" /><path d={STAR8} fill={GOLD} transform="scale(14.2) rotate(22.5)" /><path d={STAR8} fill={ROYAL} transform="scale(13.7) rotate(22.5)" />{range(16).map((i) => <g transform={`rotate(${i * 22.5}) translate(0 -112) scale(1.42)`}>{tile(i)}</g>)}<circle r="96" fill={GOLD} />
    </>
  ),
  over: <Corner x={78} y={100} />,
};

/** On a woven rug with fringes. */
const rug = {
  name: "arab-rug",
  box: "0 0 300 300",
  art: (
    <>
      <path d={range(25).map((i) => `M${12 + i * 11.5} 10V-6M${12 + i * 11.5} 290V306`).join("")} stroke={PALE} stroke-width="4" stroke-linecap="round" /><rect y="6" width="300" height="288" fill={MAROON} /><rect x="8" y="14" width="284" height="272" fill="none" stroke={PALE} stroke-width="4" />
      {[0, 90, 180, 270].map((r) => <g transform={`rotate(${r} 150 150)`}><path d={range(9).map((i) => `M${54 + i * 21.4} 44l10.7-20l10.7 20Z`).join("")} fill={TURQUOISE} /><path d={range(9).map((i) => `M${60 + i * 21.4} 44l4.7-9l4.7 9Z`).join("")} fill={PALE} /><At x={33} y={34} s={1.3}><Khatam outer={CORAL} inner={PALE} /></At></g>)}<rect x="50" y="50" width="200" height="200" fill={GOLD} />
    </>
  ),
  over: <Corner x={222} y={264} />,
};

/** Seen from inside a desert tent. */
const tent = {
  name: "arab-tent",
  box: "0 0 300 230",
  art: <rect x="30" y="60" width="240" height="146" fill={NIGHT} />,
  over: (
    <>
      <path d="M-8 92L70 20L150 52L230 20L308 92L286 98C240 92 190 82 150 98C110 82 60 92 14 98Z" fill={MAROON} /><path d="M10 84L70 34L150 66L230 34L290 84" fill="none" stroke={PALE} stroke-width="4" stroke-dasharray="10 7" /><path d={range(15).map((i) => `M${20 + i * 18.6} ${95 - Math.abs(Math.sin((i / 7) * Math.PI)) * 5}v12`).join("")} stroke={PALE} stroke-width="4" stroke-linecap="round" />
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}><path d="M14 94H58C56 140 44 176 24 208H4Z" fill={MAROON} /><path d="M46 94C44 140 34 176 16 208" fill="none" stroke={PALE} stroke-width="4" /><path d="M70 20V4" stroke={SAND} stroke-width="5" /></g>)}<path d="M0 204H300V220H0Z" fill={SAND} /><At x={150} y={92} s={0.56}><Fanous step={2} glass={TURQUOISE} /></At><Taif x={20} y={206} s={0.95} step={2} /><Taif x={280} y={206} s={0.95} step={4} fill="#ffd9d0" />
    </>
  ),
};

/** Inside of the Arab theme, as src/views/scenes/body.tsx asks of every theme. */
export const ARAB_BODY = { heading, seal, band, ending, frames: { arch: gate, portrait: shutters, circle: rosette, polaroid: rug, wide: tent } };
