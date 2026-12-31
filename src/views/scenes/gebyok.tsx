import type { Child } from "hono/jsx";
import { border, crest, crestLine, frieze, tree, type Wood } from "./carving";
import { At, Both, Drawn, Leaf, Pop, range, type Sheet, tone } from "./kit";

const CLOTH = tone("cloth");
const FOLD = tone("fold");
const TEAK = tone("teak");
const DARK = tone("dark");
const GOLD = tone("gold");
const SHINE = tone("shine");
const GLOW = tone("glow");
const RED = tone("red");
const IVORY = "#fff8e6";
const LEAF = "#5f7f4d";
/** Fewer leaves than the relief has: these lines travel with every page. */
const FEW = 6;
const gilded: Wood = { raised: GOLD, cut: DARK };
const Carved = ({ art }: { art: string }) => <g dangerouslySetInnerHTML={{ __html: art }} />;
/** Carving that comes back several times in one drawing is written once, in its <defs>, and then only named. */
const Once = ({ name, art }: { name: string; art: string }) => <g id={`gebyok-${name}`} dangerouslySetInnerHTML={{ __html: art }} />;
const Again = ({ name }: { name: string }) => <use href={`#gebyok-${name}`} />;

const DOOR = { w: 92, h: 214 };
const doorArt = tree(gilded, DOOR.w - 20, 132, 2, FEW);
const footArt = tree(gilded, DOOR.w - 20, 46, 1, FEW);
const sideArt = tree(gilded, 42, 208, 5, 4);
const friezeArt = frieze(gilded, 308, 40, 4, FEW);
const crestArt = crest(gilded, 300, 118, "gebyok-crest", FEW);

/** One leaf of the door, its hinge at 0,0 and the light of the house behind its carving. */
const Door = () => (
  <g class="gebyok-door">
    <rect x="0" y="0" width={DOOR.w} height={DOOR.h} fill={TEAK} />
    <rect x="10" y="10" width={DOOR.w - 20} height="132" fill="url(#gebyok-lamp)" /><g transform="translate(10 10)"><Again name="leaf" /></g>
    <rect x="10" y="154" width={DOOR.w - 20} height="46" fill={DARK} /><g transform="translate(10 154)"><Again name="foot" /></g>
    <circle cx={DOOR.w - 6} cy="118" r="4.4" fill="none" stroke={SHINE} stroke-width="1.8" />
  </g>
);

/** Jasmine on a thread, hanging from 0,0 and ending in a magnolia bud. */
const Strand = ({ length, step = 0 }: { length: number; step?: number }) => (
  <g class={`gebyok-strand step-${step % 8}`}>
    <path d={range(Math.floor(length / 5)).map((i) => `M0 ${i * 5}q-5-1-5.6 4.4q4.4 1 5.6-1.4q1.2 2.4 5.6 1.4q-.6-5.4-5.6-4.4`).join("")} fill={IVORY} />
    <path d={`M0 ${length}q-4.4 6 0 13q4.4-7 0-13`} fill={SHINE} />
  </g>
);
/** Buds on one line: dots of no length with round ends. */
const Swag = ({ from, to, dip }: { from: number; to: number; dip: number }) => {
  const d = `M${from} 0Q${(from + to) / 2} ${dip * 2} ${to} 0`;
  return <g fill="none" stroke-linecap="round" stroke-dasharray="0 5.4"><path d={d} stroke={GOLD} stroke-width="8.4" /><path d={d} stroke={IVORY} stroke-width="7" /></g>;
};

/** Doors of carved teak between two posts, 372 wide; their threshold is at 0,0. */
const Gate = () => (
  <>
    <defs><Once name="leaf" art={doorArt} /><Once name="foot" art={footArt} /><Once name="side" art={sideArt} /><radialGradient id="gebyok-lamp" cx="0" cy="70" r="190" gradientUnits="userSpaceOnUse" gradientTransform="translate(82 0)"><stop offset="0" stop-color={SHINE} /><stop offset=".55" stop-color={GLOW} /><stop offset="1" stop-color={RED} /></radialGradient></defs>
    <Both>
      <rect x="112" y="-226" width="50" height="222" fill={GLOW} opacity=".55" /><g transform="translate(116 -222)"><Again name="side" /></g>
      <rect x="160" y="-292" width="22" height="292" fill={TEAK} /><path d="M171-286V-12" stroke={GOLD} stroke-width="6" stroke-dasharray="14 3" /><path d="M156 0V-14H186V0Z" fill={DARK} /><path d="M171-316c9 6 9 18 0 24c-9-6-9-18 0-24Z" fill={GOLD} />
      <rect x="94" y="-226" width="20" height="226" fill={TEAK} /><path d="M104-222V-6" stroke={GOLD} stroke-width="5" stroke-dasharray="11 3" />
    </Both>
    <rect x="-94" y="-218" width="188" height="216" fill={CLOTH} />{range(9).map((i) => <path d={`M${(i - 4) * 21}-218V-2`} stroke={FOLD} stroke-width="8" />)}<rect x="-94" y="-218" width="188" height="216" fill={GLOW} opacity=".28" />
    <g transform="translate(-94 -216)"><Door /></g><g transform="translate(94 -216) scale(-1 1)"><Door /></g>
    <rect x="-184" y="-236" width="368" height="12" fill={TEAK} /><rect x="-160" y="-276" width="320" height="42" fill={GLOW} opacity=".6" /><g transform="translate(-154 -276)"><Carved art={friezeArt} /></g><rect x="-190" y="-288" width="380" height="13" fill={TEAK} /><path d="M-190-289H190" stroke={GOLD} stroke-width="2.6" />
    <g transform="translate(-150 -406)"><path d={crestLine(300, 118)} fill={GLOW} opacity=".4" /><Carved art={crestArt} /></g>
    <rect x="-200" y="-3" width="400" height="11" fill={TEAK} />
  </>
);

const FLOOR = 484;
/** A house with its lamps lit, seen from the yard at night. */
export const gebyok: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <defs><Once name="wall" art={sideArt} /><radialGradient id="gebyok-light" cx="0" cy="330" r="440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color={GLOW} stop-opacity=".75" /><stop offset=".6" stop-color={GLOW} stop-opacity=".2" /><stop offset="1" stop-color={GLOW} stop-opacity="0" /></radialGradient></defs>
        <rect x="-500" y="-160" width="1000" height="660" fill="url(#gebyok-light)" class="gebyok-light" />
        <Both>{range(26).map((i) => <g transform={`translate(${190 + i * 62} 262)`}><rect width="62" height={FLOOR - 262} fill={DARK} /><rect x="0" width="9" height={FLOOR - 262} fill={TEAK} />{i < 14 && <g transform="translate(14 12)" opacity=".7"><Again name="wall" /></g>}<rect y="-8" width="62" height="10" fill={TEAK} /></g>)}</Both>
      </>
    ),
  },
  {
    depth: 2,
    art: (
      <>
        <rect x="-2400" y={FLOOR - 4} width="4800" height="900" fill={DARK} />
        <path d={`M-92 ${FLOOR}H92L230 ${FLOOR + 120}H-230Z`} fill={GLOW} opacity=".5" class="gebyok-light" /><path d={`M-2400 ${FLOOR - 3}H2400`} stroke={TEAK} stroke-width="6" />
        <At x={0} y={FLOOR}><Gate /></At>
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <At x={0} y={FLOOR - 286}>
        <Both><Swag from={0} to={88} dip={24} /><Swag from={88} to={176} dip={24} />{[[176, 118], [166, 92], [156, 66], [88, 26]].map(([x = 0, length = 0], i) => <At x={x} y={2}><Strand length={length} step={i * 2} /></At>)}</Both><Strand length={30} step={1} />
      </At>
    ),
  },
];

/** The state umbrella, foot at 0,0. */
const Umbrella = () => <>{[[0, 46, RED], [-24, 33, GOLD], [-44, 20, RED]].map(([y, r, fill]) => <g transform={`translate(0 ${-196 + Number(y)})`}><path d={`M${-Number(r)} 0Q${-Number(r) * 0.4}-9 0-26Q${Number(r) * 0.4}-9 ${r} 0Z`} fill={String(fill)} /><path d={`M${-Number(r)} 0H${r}v7H${-Number(r)}Z`} fill={SHINE} /></g>)}<path d="M0-196V0" stroke={GOLD} stroke-width="5" /><path d="M-13 0L0-16L13 0Z" fill={DARK} /></>;
const Rose = ({ fill }: { fill: string }) => <><circle r="12" fill={fill} /><path d="M-7 1C-6-8 6-8 7 0C6 8-4 8-4 1C-3-3 3-3 3 1" fill="none" stroke={DARK} stroke-width="1.6" opacity=".45" /></>;
/** Flowers in a bowl of carved wood; the foot is at 0,0. */
const Flowers = () => <><path d="M-30-34H30L20-6H-20ZM-24-6H24V0H-24Z" fill={TEAK} /><path d="M-31-34H31M-22-6H22" stroke={GOLD} stroke-width="3.4" />{[-62, -30, 30, 62].map((r) => <g transform={`translate(0 -34) rotate(${r})`}><Leaf fill={LEAF} /></g>)}{[[-22, -46, RED], [22, -46, RED], [0, -44, IVORY], [-12, -64, IVORY], [13, -65, GOLD], [0, -82, RED]].map(([x, y, fill], i) => <Pop x={Number(x)} y={Number(y)} step={i}><Rose fill={String(fill)} /></Pop>)}</>;
/** Yellow rice in the shape of a mountain, on a tray with its dishes. */
const RiceCone = () => <><ellipse cy="-6" rx="66" ry="14" fill={TEAK} /><ellipse cy="-11" rx="60" ry="11" fill={LEAF} /><path d="M-32-12C-20-44-8-74 0-92C8-74 20-44 32-12C16-4-16-4-32-12Z" fill="#f2c14b" /><path d="M-9-72C-4-84-2-88 0-92C2-88 4-84 9-72Q0-66-9-72Z" fill={LEAF} />{[[-48, -14, RED], [48, -14, RED], [-38, -6, IVORY], [38, -6, IVORY], [-16, -2, "#c9763a"], [16, -2, "#c9763a"]].map(([x, y, fill]) => <ellipse cx={Number(x)} cy={Number(y)} rx="9" ry="6" fill={String(fill)} />)}</>;

const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];
/** What stands before the doors: umbrellas for a couple, a feast for any other day. */
export function gebyokProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <Both><At x={198} y={502} s={0.92}><Umbrella /></At><At x={142} y={508} s={0.9}><Flowers /></At></Both>;
  return <><At x={0} y={514} s={0.95}><RiceCone /></At><Both><At x={150} y={508}><Flowers /></At></Both></>;
}

export const gebyokValance = <svg viewBox="-1200 0 2400 64" preserveAspectRatio="xMidYMin slice"><rect x="-1200" width="2400" height="9" fill={TEAK} /><path d="M-1200 10H1200" stroke={GOLD} stroke-width="2.4" />{range(20).map((i) => <At x={(i - 10) * 120} y={10}><Swag from={0} to={120} dip={22} /><Strand length={26} step={i} /></At>)}</svg>;

const heading = <svg viewBox="-130 0 260 60" class="h-14"><Both><Drawn d="M22 34C44 48 60 20 82 30C98 38 108 24 122 26" color={GOLD} width={2.6} />{[[48, 34, -20], [74, 22, 160], [100, 36, -30]].map(([x = 0, y = 0, r = 0], i) => <Pop x={x} y={y} s={0.36} r={r} step={i + 2}><Leaf fill={LEAF} /></Pop>)}</Both><Pop x={0} y={30}><Jasmine /></Pop></svg>;
/** An open jasmine flower, radius about 20. */
export function Jasmine() {
  return <>{range(6).map((i) => <path d="M0-3C-8-9-7-19 0-23C7-19 8-9 0-3Z" fill={IVORY} stroke={GOLD} stroke-width="1" transform={`rotate(${i * 60})`} />)}<circle r="4" fill={GOLD} /></>;
}
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M-19 21V-6C-12-6-8-13 0-21C8-13 12-6 19-6V21ZM0-4V21M-19-4H19" />{[-9.5, 9.5].map((x) => <path d={`M${x} 3L${x + 4} 9L${x} 15L${x - 4} 9Z`} fill="currentColor" />)}</g></svg>;
const band = <svg viewBox="-1200 0 2400 52" preserveAspectRatio="xMidYMid slice" class="h-13 w-full"><defs><Once name="band" art={friezeArt} /></defs><rect x="-1200" width="2400" height="52" fill={DARK} />{range(9).map((i) => <g transform={`translate(${(i - 4) * 308 - 154} 6)`}><Again name="band" /></g>)}<path d="M-1200 2H1200M-1200 50H1200" stroke={GOLD} stroke-width="3" /></svg>;
const ending = (
  <svg viewBox="-450 0 900 230" preserveAspectRatio="xMidYMax slice" class="h-56 w-full md:aspect-[900/230] md:h-auto">
    <rect x="-1200" width="2400" height="230" fill={CLOTH} />{range(60).map((i) => <path d={`M${(i - 30) * 40 + 20} 0V230`} stroke={FOLD} stroke-width="14" />)}
    <Both>{range(8).map((i) => <At x={i * 150} y={0}><Swag from={0} to={150} dip={24} />{[0, 9, 141, 150].map((x, k) => <At x={x} y={0}><Strand length={k === 0 || k === 3 ? 64 : 40} step={i + k} /></At>)}</At>)}<At x={262} y={222} s={0.94}><Umbrella /></At><At x={176} y={224}><Flowers /></At><At x={360} y={224}><Flowers /></At></Both>
    <At x={0} y={222}><g transform="translate(-92 -128) scale(.613)"><path d={crestLine(300, 118)} fill={DARK} opacity=".5" /><Carved art={crest(gilded, 300, 118, "gebyok-seat", FEW)} /></g><path d="M-92-56H92V-22H-92Z" fill={RED} /><path d="M-100-28H100V-14H-100Z" fill={TEAK} /><Both><path d="M84-14H96V0H84ZM90-60C104-60 106-46 96-42V-20H86V-50Z" fill={GOLD} /></Both></At>
    <rect x="-1200" y="222" width="2400" height="8" fill={DARK} />
  </svg>
);

const frame = (name: string, w: number, h: number, b: number) => ({ name, box: `0 0 ${w} ${h}`, art: <rect width={w} height={h} fill={DARK} />, over: <Carved art={border(gilded, w, h, b)} /> });
const jasmineRing = {
  name: "gebyok-ring",
  box: "-150 -150 300 300",
  art: <circle r="128" fill={DARK} />,
  over: <><circle r="112" fill="none" stroke={GOLD} stroke-width="8" />{range(18).map((i) => <g transform={`rotate(${i * 20}) translate(0 -126)`}><g class={`pop step-${i % 8}`}>{i % 3 ? <g transform="scale(.8)"><Jasmine /></g> : <Rose fill={RED} />}</g></g>)}</>,
};
const arch = {
  name: "gebyok-arch",
  box: "0 0 300 400",
  art: <><path d={crestLine(300, 118)} fill={DARK} /><Carved art={crest(gilded, 300, 118, "gebyok-arch", FEW)} /><rect x="18" y="116" width="264" height="284" fill={DARK} /></>,
  over: <><g transform="translate(18 114)"><Carved art={border(gilded, 264, 286, 26)} /></g><At x={12} y={114}><Strand length={96} step={1} /></At><At x={288} y={114}><Strand length={96} step={4} /></At></>,
};

/** Inside the house, as src/views/scenes/body.tsx asks of every theme. */
export const GEBYOK_BODY = { heading, seal, band, ending, frames: { arch, circle: jasmineRing, polaroid: jasmineRing, portrait: frame("gebyok-tall", 300, 380, 34), wide: frame("gebyok-wide", 300, 210, 28) } };
