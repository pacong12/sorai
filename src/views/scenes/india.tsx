import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, type Sheet } from "./kit";

const MAGENTA = "#c2185b";
const WINE = "#7a1147";
const DEEP = "#5a0c36";
const SAFFRON = "#ff8a1f";
const GOLD = "#f7b733";
const AMBER = "#c9821a";
const SUN = "#ffd166";
const CREAM = "#fff1da";
/** Walls that must show on the cream page as well as on the magenta cover. */
const SAND = "#fcd9a5";
const PEACH = "#f28a5b";
const TERRACOTTA = "#d9603a";
const TEAL = "#0f8f8a";
const BLUE = "#1a5fb0";
const LEAF = "#3c8f4a";
const MOSS = "#256b3c";
const GREY = "#8d94b8";
const SLATE = "#7078a3";
const INK = "#2a1f3d";
const SKIN = "#d99a6c";

/** Marigold: beads around a heart, radius about 20. Dashes with round ends make the ruffles. */
export const Genda = ({ outer = SAFFRON, inner = "#ffb04d" }: { outer?: string; inner?: string }) => (
  <>
    <circle r="13" fill={outer} stroke={outer} stroke-width="11" stroke-linecap="round" stroke-dasharray="0 7.43" />
    <circle r="7" fill={inner} stroke={inner} stroke-width="8" stroke-linecap="round" stroke-dasharray="0 6.28" /><circle r="4" fill={outer} />
  </>
);

const Bloom = ({ x, y, s = 1, step = 0, yellow = false, leaves = false }: { x: number; y: number; s?: number; step?: number; yellow?: boolean; leaves?: boolean }) => (
  <At x={x} y={y}>
    {leaves && <>{([[-105, LEAF], [105, MOSS]] as const).map(([r, fill]) => <At x={0} y={3} r={r} s={0.8 * s}><Leaf fill={fill} /></At>)}</>}
    <g class={`genda step-${step % 8}`}><g transform={`scale(${s})`}>{yellow ? <Genda outer="#ffc233" inner="#ffe08a" /> : <Genda />}</g></g>
  </At>
);

/** A string of marigolds along any path. */
const Beads = ({ d, size = 13 }: { d: string; size?: number }) => (
  <g fill="none" stroke-linecap="round" stroke-width={size}><path d={d} stroke={SAFFRON} stroke-dasharray={`0 ${size * 1.6}`} /><path d={d} stroke="#ffc233" stroke-dasharray={`0 ${size * 1.6}`} stroke-dashoffset={size * 0.8} /></g>
);

/** The opening of a cusped arch, as in palaces: `lobes` small arcs along a taller one. */
function cusped(x: number, half: number, top: number, spring: number, bottom: number, lobes = 7) {
  const points = range(lobes + 1).map((i) => {
    const turn = Math.PI * (1 - i / lobes);
    return [x + Math.cos(turn) * half, spring - Math.sin(turn) * (spring - top)] as const;
  });
  const arcs = points.slice(1).map(([px, py], i) => {
    const [ox, oy] = points[i] ?? [px, py];
    const r = (Math.hypot(px - ox, py - oy) * 0.56).toFixed(1);
    return `A${r} ${r} 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}`;
  });
  return `M${x - half} ${bottom}V${spring}${arcs.join("")}V${bottom}Z`;
}

/** Ribbed dome of a pavilion; foot at 0,0, 90 wide and 92 high. */
const Dome = ({ fill = CREAM, rib = GOLD }: { fill?: string; rib?: string }) => (
  <>
    <path d="M-48 0H48V-9H-48Z" fill={rib} /><path d="M-40-9C-52-46-16-60 0-76C16-60 52-46 40-9Z" fill={fill} /><path d="M-20-9C-28-40-10-58 0-74C10-58 28-40 20-9M0-74V-9" fill="none" stroke={rib} stroke-width="2.5" />
    <path d="M-2-74V-94H2V-74Z" fill={rib} /><circle cy="-82" r="4.5" fill={rib} />
  </>
);

/** A block of the old town: rows of small balconies that light up, between two domed towers. Foot at 0,0. */
const Town = ({ step }: { step: number }) => (
  <>
    <path d="M-70 0V-150H70V0Z" fill="#8f1450" /><path d="M-70-150Q-58-172-46-150Q-34-172-23-150Q-12-178 0-190Q12-178 23-150Q34-172 46-150Q58-172 70-150Z" fill="#8f1450" />
    <path d="M-156 0V-96H-70V0ZM70 0V-96H156V0Z" fill="#861049" /><path d={range(8).map((i) => `M${-156 + i * 11} -96q5.5-14 11 0M${70 + i * 11} -96q5.5-14 11 0`).join("")} fill="#861049" />
    <Both><rect x="150" y="-150" width="42" height="150" fill="#8f1450" /><At x={171} y={-150} s={0.6}><Dome fill="#b23a74" rib="#d98a4a" /></At></Both>
    {range(3).map((row) => <g class={`jendela step-${(step + row * 2) % 8}`}>{range(4).map((i) => <path d={`M${-54 + i * 30} ${-104 + row * 38}v-14q9-14 18 0v14Z`} fill={SUN} />)}</g>)}
    <g class={`jendela step-${(step + 3) % 8}`}><Both><path d="M92-40v-20q9-14 18 0v20ZM126-40v-20q9-14 18 0v20ZM162-96v-18q9-14 18 0v18Z" fill={SUN} /></Both></g>
  </>
);

const RINGS = [
  { r: 172, n: 24, art: <path d="M0-14Q12 0 0 22Q-12 0 0-14Z" fill={SAFFRON} /> },
  { r: 142, n: 16, art: <><path d="M-20 16C-24-12-8-18 0-30C8-18 24-12 20 16Z" fill={PEACH} /><path d="M-9 14C-11-2-4-8 0-14C4-8 11-2 9 14Z" fill={CREAM} /></> },
  { r: 104, n: 12, art: <><circle r="16" fill={SUN} /><circle r="8" fill={MAGENTA} /></> },
  { r: 70, n: 12, art: <path d="M-14 14C-18-10-6-14 0-26C6-14 18-10 14 14Z" fill={TEAL} /> },
];

/** Rangoli: a pattern laid out in coloured powder, ring by ring. Radius about 190. */
const Rangoli = () => (
  <>
    <circle r="166" fill="#8f1450" class="ring step-7" /><circle r="126" fill={WINE} class="ring step-5" />
    {RINGS.map(({ r, n, art }, i) => <g class={`ring step-${(RINGS.length - 1 - i) * 2}`}><g class={i % 2 ? "putar" : "putar putar-balik"}>{range(n).map((k) => <g transform={`rotate(${(k * 360) / n}) translate(0 ${-r})`}>{art}</g>)}</g></g>)}
    <circle r="52" fill={GOLD} /><g transform="scale(2.1)"><Genda /></g>
  </>
);

/** Strings of flowers that first close the pavilion and are then gathered beside the pillar. */
const FlowerCurtain = () => <g class="tirai-bunga">{range(6).map((i) => { const x = -152 + i * 8; return <g><Beads d={`M${x} 176C${x} 262 ${x + 4} 292 ${-162 + i * 2} 336V${424 - i * 6}`} size={12} /></g>; })}</g>;

const PILLAR = "M-13 0V-10H-9V-34H-12V-42H-7V-226H-12V-236H12V-226H7V-42H12V-34H9V-10H13V0Z";

/** India: a rangoli is laid out behind a palace pavilion and its flower curtain opens. */
export const india: Sheet[] = [
  { depth: 0, art: <g transform="translate(0 236) scale(1.2)"><Rangoli /></g> },
  { depth: 1, art: <Both>{range(5).map((i) => <At x={390 + i * 372} y={442} s={i % 2 ? 0.86 : 1}><Town step={i * 3} /></At>)}<path d={`M190 442V372${range(40).map(() => "q12-26 24 0t24 0").join("")}V560H190Z`} fill="#780d42" /></Both> },
  {
    depth: 3,
    art: (
      <>
        <Ground y={440} fill={TERRACOTTA} /><path d="M-230 440H230V452H-230Z" fill={CREAM} /><path d="M-248 452H248V466H-248Z" fill="#ead2ae" />
        <path d={`M-196 118H196V300H-196Z${cusped(0, 164, 168, 292, 301, 9)}`} fill={CREAM} fill-rule="evenodd" /><path d={cusped(0, 164, 168, 292, 292, 9).replace("Z", "")} fill="none" stroke={GOLD} stroke-width="5" />
        <Both><path d="M164 292H196V304H164Z" fill={CREAM} /><At x={180} y={440}><path d={PILLAR} fill={CREAM} /><path d="M-3-50V-218M3-50V-218" stroke={GOLD} stroke-width="1.6" /><path d="M-12-38H12M-13-5H13" stroke={GOLD} stroke-width="3" /></At>
          <At x={150} y={150} s={0.8}><path d="M0 14C-20 8-18-16 0-18C10-18 16-8 10-2C6 2-2 0 0-6" fill="none" stroke={MAGENTA} stroke-width="4" stroke-linecap="round" /><circle cx="-20" cy="12" r="4" fill={TEAL} /><circle cx="18" cy="14" r="4" fill={TEAL} /></At></Both>
        <path d="M-222 122L-206 100H206L222 122Z" fill={GOLD} /><path d={range(37).map((i) => `M${-216 + i * 12} 122v8`).join("")} stroke={AMBER} stroke-width="5" stroke-linecap="round" />
        <Both><At x={168} y={101} s={0.72}><path d="M-30 0V-36H-24V0ZM-3 0V-36H3V0ZM24 0V-36H30V0Z" fill={CREAM} /><At x={0} y={-34} s={0.8}><Dome /></At></At></Both><At x={0} y={101} s={1.14}><Dome /></At>
        <Both><FlowerCurtain /><Beads d="M0 138Q46 176 92 146T178 132" size={11} /></Both>
      </>
    ),
  },
  { depth: 4, art: <><Ground y={466} fill={DEEP} /><path d={range(107).map((i) => `M${-2140 + i * 40} 466l20 12l20-12Z`).join("")} fill={GOLD} /></> },
  { depth: 5, art: <Both>{range(20).map((i) => <Bloom x={214 + i * 92} y={478 - (i % 3) * 6} s={i % 2 ? 1 : 1.35} step={i} yellow={i % 2 === 1} leaves />)}</Both> },
];

/** Eye of a peacock feather. */
const Eye = () => <><path d="M0-24C15-16 15 8 0 20C-15 8-15-16 0-24Z" fill="#2fae7a" /><ellipse cy="-3" rx="9.5" ry="12" fill={GOLD} /><ellipse cy="-1" rx="7" ry="9" fill={TEAL} /><path d="M0-8C7-8 6 5 0 6C-6 5-7-8 0-8Z" fill="#173a8c" /></>;

const Feather = ({ length }: { length: number }) => <><path d={`M0 0V${-length + 16}`} stroke="#2f8f5f" stroke-width="3" /><path d={range(5).map((i) => `M0 ${-40 - i * 20}l-9-13M0 ${-40 - i * 20}l9-13`).join("")} stroke="#3fae78" stroke-width="2.4" stroke-linecap="round" /><At x={0} y={-length} s={0.96}><Eye /></At></>;

/** Half a tail. Every feather holds the next, so one small turn opens them all. */
function Tail({ left = 6, length, turn }: { left?: number; length: number; turn: number }) {
  return <g class={`bulu ${turn < 0 ? "bulu-kiri" : ""}`} transform={`rotate(${turn})`}>{left > 1 && <Tail left={left - 1} length={length} turn={turn} />}<Feather length={length} /></g>;
}

const Bird = () => (
  <>
    <path d="M-8-4V6M8-4V6M-14 7H-3M3 7H14" stroke={AMBER} stroke-width="3.5" stroke-linecap="round" /><path d="M-27-34C-30-6-12 2 0 2S30-6 27-34C24-60 13-66 11-92C10-106-10-106-11-92C-13-66-24-60-27-34Z" fill={BLUE} />
    <path d={range(3).map((row) => range(4 - row).map((i) => `M${-18 + row * 5 + i * 10} ${-34 + row * 11}q5 8 10 0`).join("")).join("")} fill="none" stroke="#58b9e8" stroke-width="2.4" stroke-linecap="round" />
    <g class="kepala-merak"><circle cy="-98" r="13" fill={BLUE} /><path d="M-6-108L-13-124M0-110V-128M6-108L13-124" stroke={TEAL} stroke-width="2" /><circle cx="-13" cy="-126" r="3.4" fill={GOLD} /><circle cy="-130" r="3.4" fill={GOLD} /><circle cx="13" cy="-126" r="3.4" fill={GOLD} /><ellipse cx="-5" cy="-100" rx="4.6" ry="4" fill="#ffffff" /><ellipse cx="5" cy="-100" rx="4.6" ry="4" fill="#ffffff" /><circle cx="-4.6" cy="-100" r="2.3" fill={INK} /><circle cx="4.6" cy="-100" r="2.3" fill={INK} /><path d="M-4-95H4L0-86Z" fill={GOLD} /></g>
  </>
);

/** The peacock, bird of India, opens its tail; feet at 0,0, tail about 190 around it. */
const Peacock = () => (
  <>
    <g transform="translate(0 -34)"><g class="ekor-merak">
      <Tail length={178} turn={14} /><Tail length={178} turn={-14} /><Feather length={178} />
      <g transform="rotate(7)"><Tail left={5} length={136} turn={14} /><Feather length={136} /></g><g transform="rotate(-7)"><Tail left={5} length={136} turn={-14} /><Feather length={136} /></g>
      <path d="M-66 8A66 66 0 0 1 66 8Z" fill="#17795a" /><path d="M-46 8A46 46 0 0 1 46 8Z" fill={GOLD} /><path d="M-40 8A40 40 0 0 1 40 8Z" fill={TEAL} />
    </g></g>
    <Bird />
  </>
);

/** A peacock at rest, looking to the right, its train on the ground behind it. */
const RestingPeacock = () => (
  <>
    <path d="M-10-40C-50-44-110-26-168 2C-110 6-40 6 4-14Z" fill="#17795a" />{([[-52, -20, -98], [-88, -12, -98], [-124, -5, -98], [-74, -3, -92], [-152, 0, -94]] as const).map(([x, y, r]) => <At x={x} y={y} r={r} s={0.62}><Eye /></At>)}
    <path d="M-2-6V4M10-6V4M-6 5H4M6 5H17" stroke={AMBER} stroke-width="3.5" stroke-linecap="round" /><path d="M-18-34C-18-4 24-2 28-26C32-50 22-62 26-86L12-88C10-62-14-56-18-34Z" fill={BLUE} /><path d="M-14-32C-4-44 14-40 16-26C8-14-8-16-14-32Z" fill={TEAL} />
    <g class="kepala-merak"><circle cx="20" cy="-90" r="11" fill={BLUE} /><path d="M30-94L43-88L30-85Z" fill={GOLD} /><circle cx="23" cy="-92" r="2.4" fill="#ffffff" /><path d="M15-100L6-114M19-101L16-118M23-101L26-116" stroke={TEAL} stroke-width="2" /><circle cx="5" cy="-116" r="3" fill={GOLD} /><circle cx="16" cy="-120" r="3" fill={GOLD} /><circle cx="27" cy="-118" r="3" fill={GOLD} /></g>
  </>
);

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke="#a3123a" stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill="#e57d5e" opacity=".75" /><circle cx="8.5" cy="2.5" r="2.3" fill="#e57d5e" opacity=".75" /></>;

/** The garland each of the two puts around the other's neck. */
const Varmala = () => <g class="kalung"><path d="M-13-100C-22-70-14-44 0-40C14-44 22-70 13-100" fill="none" stroke={CREAM} stroke-width="10" /><Beads d="M-13-100C-22-70-14-44 0-40C14-44 22-70 13-100" size={9} /><circle cy="-38" r="7" fill={MAGENTA} /></g>;

/** In an ivory sherwani and a red turban; feet at 0,0 and 156 high. */
const Groom = () => (
  <>
    <path d="M-11-34L-12-4M11-34L12-4" stroke="#ead2ae" stroke-width="13" /><path d="M-22 0C-20-10-8-8-4 0ZM22 0C20-10 8-8 4 0Z" fill={GOLD} /><path d="M-20-106Q0-114 20-106L26-28Q0-22-26-28Z" fill={CREAM} /><path d="M0-108V-26" stroke={GOLD} stroke-width="5" /><path d="M-26-28Q0-22 26-28L25-36Q0-30-25-36Z" fill={GOLD} />{range(3).map((i) => <Both><circle cx="12" cy={-46 - i * 18} r="2.6" fill={GOLD} /></Both>)}
    <path d="M-20-106L-36-70L-24-52L-14-64ZM20-106L36-70L24-52L14-64Z" fill="#f7e2bd" /><path d="M-34-66L-24-52M34-66L24-52" stroke={GOLD} stroke-width="5" /><path d="M-22-55H22" stroke={SKIN} stroke-width="9" stroke-linecap="round" /><path d="M18-107C30-90 28-50 32-20L22-18C20-50 18-80 10-108Z" fill={MAGENTA} /><path d="M32-20L22-18" stroke={GOLD} stroke-width="4" />
    <g class="kepala-orang"><rect x="-5" y="-116" width="10" height="10" fill="#c08556" /><circle cy="-126" r="14" fill={SKIN} /><path d="M-17-128C-24-146-10-158 2-156C18-156 24-142 17-128Q0-138-17-128Z" fill="#d42a4a" /><path d="M-17-130C-6-146 8-150 18-146M-20-138C-10-150 2-154 12-154" fill="none" stroke={GOLD} stroke-width="2.6" /><path d="M16-134C28-128 28-112 24-100L17-104C20-114 18-124 12-130Z" fill="#d42a4a" /><circle cy="-142" r="4.5" fill={TEAL} stroke={GOLD} stroke-width="2" /><path d="M0-146C-6-160 4-168 8-166C4-160 4-152 2-146Z" fill={CREAM} /><g transform="translate(0 -122)"><Face /></g></g>
    <Varmala />
  </>
);

/** In a wide embroidered skirt and a veil edged with gold. */
const Bride = () => (
  <>
    <path d="M-22-116C-46-90-46-40-50-14L-30-10ZM22-116C46-90 46-40 50-14L30-10Z" fill="#f0567e" /><path d="M-14-72H14C28-52 42-28 46-3Q0 6-46-3C-42-28-28-52-14-72Z" fill="#c4163f" /><path d="M-46-3Q0 6 46-3L43-16Q0-6-43-16Z" fill={GOLD} /><path d="M-37-28Q0-18 37-28" fill="none" stroke={GOLD} stroke-width="2.6" stroke-dasharray="1 6" stroke-linecap="round" />{([[-22, -36], [0, -34], [22, -36], [-11, -54], [11, -54]] as const).map(([x, y]) => <path d={`M${x} ${y - 7}Q${x + 5} ${y} ${x} ${y + 5}Q${x - 5} ${y} ${x} ${y - 7}Z`} fill={SUN} />)}
    <path d="M-16-103Q0-110 16-103L14-78H-14Z" fill="#c4163f" /><path d="M-14-78L-14-71H14L14-78Z" fill={SKIN} /><path d="M-14-72H14" stroke={GOLD} stroke-width="4" /><path d="M-16-102L-33-72L-23-58M16-102L33-72L23-58" fill="none" stroke={SKIN} stroke-width="8" stroke-linecap="round" stroke-linejoin="round" /><path d="M-18-99L-27-83M18-99L27-83" stroke="#c4163f" stroke-width="11" stroke-linecap="round" /><path d="M-23-58H23" stroke={SKIN} stroke-width="8" stroke-linecap="round" /><path d="M-20-58h7M13-58h7" stroke={GOLD} stroke-width="9" />
    <g class="kepala-orang"><path d="M-21-112C-26-150 26-150 21-112L24-92H-24Z" fill="#f0567e" /><path d="M-19-96C-25-148 25-148 19-96" fill="none" stroke={GOLD} stroke-width="3.5" /><rect x="-5" y="-112" width="10" height="9" fill="#c08556" /><circle cy="-120" r="13" fill={SKIN} /><path d="M-13-119C-14-138 14-138 13-119Q9-130 0-132Q-9-130-13-119Z" fill={INK} /><path d="M0-137V-127" stroke={GOLD} stroke-width="2.4" /><circle cy="-125" r="3" fill={SUN} /><circle cx="-13" cy="-113" r="3" fill={GOLD} /><circle cx="13" cy="-113" r="3" fill={GOLD} /><g transform="translate(0 -117)"><Face /></g></g>
    <Varmala />
  </>
);

/** A dressed-up elephant with a child under a parasol, looking to the right; feet at 0,0 and 245 high. */
const Elephant = ({ rider = true }: { rider?: boolean }) => (
  <>
    <path class="ekor-gajah" d="M-98-120C-116-104-112-80-118-62" fill="none" stroke={SLATE} stroke-width="6" stroke-linecap="round" />
    {([[-46, 1], [42, 0]] as const).map(([x, odd]) => <g transform={`translate(${x} -82)`}><g class={`kaki ${odd ? "kaki-balas" : ""}`}><path d="M-15-8H15V78Q0 84-15 78Z" fill={SLATE} /><path d="M-16 62H16V70H-16Z" fill={AMBER} /></g></g>)}
    <path d="M-100-104C-104-158-50-172-10-166C40-170 74-150 70-100C66-64 40-60-12-60S-96-62-100-104Z" fill={GREY} />
    {([[-74, 0], [14, 1]] as const).map(([x, odd]) => <g transform={`translate(${x} -82)`}><g class={`kaki ${odd ? "kaki-balas" : ""}`}><path d="M-16-10H16V78Q0 85-16 78Z" fill={GREY} /><path d="M-17 62H17V70H-17Z" fill={GOLD} /><path d="M-9 80q4-5 8 0M2 80q4-5 8 0" fill={CREAM} /></g></g>)}
    <path d="M-72-164C-40-172 0-172 32-164L42-78Q-14-66-82-78Z" fill={MAGENTA} /><path d="M-82-78Q-14-66 42-78L41-90Q-14-78-81-90Z" fill={GOLD} /><path d={range(11).map((i) => `M${-78 + i * 11.6} ${-74 + Math.sin((i / 10) * Math.PI) * 5}v9`).join("")} stroke={TEAL} stroke-width="5" stroke-linecap="round" /><At x={-20} y={-122} s={1.2}><Genda /></At>{([[-56, -124], [18, -124]] as const).map(([x, y]) => <path d={`M${x} ${y + 12}C${x - 14} ${y + 8} ${x - 12} ${y - 12} ${x} ${y - 14}C${x + 8} ${y - 12} ${x + 8} ${y - 2} ${x + 2} ${y - 2}`} fill="none" stroke={SUN} stroke-width="4" stroke-linecap="round" />)}
    {rider && (
      <g class="penumpang">
        <path d="M-58-186H18L10-164H-50Z" fill={GOLD} /><path d="M-56-180H16" stroke={MAGENTA} stroke-width="4" stroke-dasharray="7 5" /><path d="M-44-184V-244" stroke={AMBER} stroke-width="4" /><path d="M-92-236C-84-268-4-268 4-236Q-8-244-20-236Q-32-244-44-236Q-56-244-68-236Q-80-244-92-236Z" fill={TEAL} /><path d="M-92-236Q-80-244-68-236Q-56-244-44-236Q-32-244-20-236Q-8-244 4-236" fill="none" stroke={SUN} stroke-width="4" /><circle cx="-44" cy="-262" r="4" fill={SUN} />
        <path d="M-26-184C-28-202-18-206-12-206S4-202 2-184Z" fill={SAFFRON} /><path d="M-20-200L-32-190" stroke={SAFFRON} stroke-width="8" stroke-linecap="round" /><g transform="translate(-3 -201)"><g class="lambai"><path d="M0 0L18-16" stroke={SAFFRON} stroke-width="8" stroke-linecap="round" /><circle cx="21" cy="-19" r="4.5" fill={SKIN} /></g></g><circle cx="-12" cy="-217" r="12.5" fill={SKIN} /><path d="M-26-219C-30-236 4-238 2-219Q-12-228-26-219Z" fill="#d42a4a" /><circle cx="-12" cy="-232" r="3" fill={SUN} /><g transform="translate(-11 -214) scale(.92)"><Face /></g>
      </g>
    )}
    <g transform="translate(72 -128)"><g class="kepala-gajah">
      <g class="belalai"><path d="M30 0C58 16 46 60 50 84C54 106 78 104 80 88" fill="none" stroke={GREY} stroke-width="22" stroke-linecap="round" /><path d="M42 32l16-5M40 48l18-3M39 64l19-1" stroke={SLATE} stroke-width="3" stroke-linecap="round" /></g>
      <path d="M-34-4C-36-44 34-54 46-14C52 12 34 34 6 34S-32 26-34-4Z" fill={GREY} /><path d="M24 26C40 34 56 30 64 16C64 38 42 48 20 38Z" fill={CREAM} /><path d="M-14-42C10-54 38-40 42-20L16-6Z" fill={MAGENTA} /><path d="M42-20L16-6L-14-42" fill="none" stroke={GOLD} stroke-width="4" /><At x={18} y={-28} s={0.42}><Genda /></At>
      <circle cx="27" cy="4" r="4.6" fill={INK} /><circle cx="28.5" cy="2.5" r="1.5" fill="#ffffff" /><path d="M18 16q6 6 12 2" fill="none" stroke={SLATE} stroke-width="3" stroke-linecap="round" /><g class="kuping"><path d="M-4-26C-46-42-58 6-34 38C-10 46 6 14-4-26Z" fill={SLATE} /><path d="M-12-14C-34-20-42 6-30 24C-16 26-6 8-12-14Z" fill="#c98aa8" /></g>
    </g></g>
  </>
);

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** A couple with their garlands between two peacocks, a child riding an elephant, or a peacock opening its tail. */
export function indiaProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <At x={-138} y={482} s={0.86}><RestingPeacock /></At><g transform="translate(138 482) scale(-.86 .86)"><RestingPeacock /></g>
        <At x={-44} y={486} s={1.18}><Groom /></At><At x={48} y={486} s={1.18}><Bride /></At>
      </>
    );
  }
  if (!occasion || MERRY.includes(occasion)) return <At x={-14} y={486} s={1.1}><g class="gajah"><Elephant /></g></At>;
  return <At x={0} y={482} s={1.04}><Peacock /></At>;
}

/** Toran: mango leaves and marigolds strung over a door. */
export const indiaValance = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="12" fill={GOLD} /><path d="M-1200 6H1200" stroke={MAGENTA} stroke-width="4" stroke-dasharray="10 8" />
    {range(41).map((i) => {
      const long = i % 2 === 0;
      return (
        <At x={(i - 20) * 60} y={12}>
          <path d="M30 0C40 14 40 30 30 46C20 30 20 14 30 0Z" fill={LEAF} /><path d="M30 4V40" stroke="#8ccf7a" stroke-width="1.6" />
          <g class={`untaian step-${(i * 3) % 8}`}><path d={`M0 0V${long ? 62 : 36}`} stroke={AMBER} stroke-width="1.6" /><Beads d={`M0 7V${long ? 52 : 28}`} size={13} /><path d={`M-6 ${long ? 58 : 34}H6L3 ${long ? 74 : 50}H-3Z`} fill={MAGENTA} /></g>
        </At>
      );
    })}
  </svg>
);

/** Buta, the drop with a bent tip known from block prints; about 40 high. */
const Buta = ({ fill = MAGENTA, line = GOLD }: { fill?: string; line?: string }) => <><path d="M0 20C-18 20-22-2-10-12C-2-18 2-24-4-32C16-28 20 20 0 20Z" fill={fill} /><path d="M-1 13C-11 12-12-1-5-7C4-12 7 13-1 13Z" fill={line} /><circle cx="-2" cy="4" r="3" fill={fill} /></>;

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <path class="ukiran" pathLength="1" d="M22 36C40 56 60 50 66 36S92 22 104 34S120 50 126 36" fill="none" stroke={AMBER} stroke-width="3" stroke-linecap="round" />
      {([[44, 47, 160], [80, 27, 20], [97, 30, 40], [112, 43, 150]] as const).map(([x, y, r]) => <At x={x} y={y} r={r} s={0.3}><Leaf fill={LEAF} /></At>)}<At x={56} y={26} r={-20} s={0.72}><Buta /></At><circle cx="126" cy="33" r="4" fill={SAFFRON} />
    </Both>
    <Bloom x={0} y={30} s={1.16} />
  </svg>
);

/** A lotus. */
const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M0-15C9-6 9 5 0 11C-9 5-9-6 0-15ZM-5-9C-10-12-13-12-14-12C-15-1-10 8 0 11M5-9C10-12 13-12 14-12C15-1 10 8 0 11M-14-5C-18-4-20-3-21-2C-17 8-9 12 0 11M14-5C18-4 20-3 21-2C17 8 9 12 0 11M-9 17H9" /></g>
  </svg>
);

/** The border of a printed cloth. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={GOLD} /><rect x="-1200" y="5" width="2400" height="46" fill={MAGENTA} />
    <path d="M-1200 10H1200M-1200 46H1200" stroke={SUN} stroke-width="3.5" stroke-dasharray="0 9" stroke-linecap="round" />
    {range(41).map((i) => <At x={(i - 20) * 60} y={28}><g transform="scale(.6)"><Genda /></g><At x={30} y={4} s={0.72}><Buta fill={CREAM} line={TEAL} /></At></At>)}
  </svg>
);

/** The palace on the lake in the evening. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cy="104" r="76" fill={SUN} /><circle cy="104" r="60" fill="#ffe3a0" />
    <Both><path d="M96 150V112H300V150Z" fill={PEACH} /><path d={`M96 112${range(12).map(() => "q8.5-14 17 0").join("")}Z`} fill={PEACH} />{range(6).map((i) => <path d={cusped(116 + i * 33, 10, 120, 131, 150, 3)} fill={WINE} />)}<At x={300} y={112} s={0.62}><Dome fill={SAFFRON} rib={CREAM} /></At><rect x="282" y="112" width="36" height="38" fill={TERRACOTTA} /></Both>
    <rect x="-96" y="84" width="192" height="66" fill={SAND} /><path d="M-104 84H104V78H-104Z" fill={GOLD} />{[-64, 0, 64].map((x) => <path d={cusped(x, 21, 98, 122, 150, 5)} fill={MAGENTA} />)}<At x={0} y={78} s={0.74}><Dome fill={SAFFRON} rib={CREAM} /></At><Both><At x={72} y={78} s={0.46}><Dome fill={SAFFRON} rib={CREAM} /></At></Both>
    <Ground y={150} fill="#0f6f86" /><path d="M-60 160H60M-36 168H36M-18 176H18" stroke={SUN} stroke-width="3" stroke-linecap="round" opacity=".7" /><path d="M-300 162H-220M-180 172H-130M300 162H220M180 172H130" stroke="#5fb3c4" stroke-width="3" stroke-linecap="round" />
    {([[-106, 172, 1], [94, 176, 4], [-196, 180, 6], [190, 178, 2]] as const).map(([x, y, step]) => <At x={x} y={y}><g class={`teratai step-${step}`}><ellipse cy="3" rx="22" ry="4" fill={MOSS} /><path d="M0-16Q8-6 0 3Q-8-6 0-16ZM-4-10Q-14-12-17-7Q-12 3 0 3M4-10Q14-12 17-7Q12 3 0 3" fill="#ff9fc0" stroke={MAGENTA} stroke-width="1" /></g></At>)}
    <Both><At x={366} y={182} s={0.5}><g transform="scale(-1 1)"><Elephant rider={false} /></g></At>{range(3).map((i) => <Bloom x={312 + i * 58} y={184} s={i % 2 ? 0.6 : 0.8} step={i} yellow={i % 2 === 1} leaves />)}</Both>
  </svg>
);

const Corner = ({ x, y }: { x: number; y: number }) => <><Bloom x={x} y={y} s={1.5} step={2} leaves /><Bloom x={x + 38} y={y + 12} s={1} step={3} yellow /></>;

/** Jharokha: a balcony window with a dome. The front lies over the photo, so the photo gets the cusped shape. */
const balcony = {
  name: "india-balcony",
  box: "0 0 300 420",
  art: <rect x="52" y="120" width="196" height="230" fill={WINE} />,
  over: (
    <>
      <At x={150} y={86} s={1.5}><path d="M-48 0H48V-7H-48Z" fill={GOLD} /><path d="M-40-7C-50-32-16-40 0-52C16-40 50-32 40-7Z" fill={SAFFRON} /><path d="M-20-7C-26-28-10-40 0-50C10-40 26-28 20-7M0-50V-7" fill="none" stroke={CREAM} stroke-width="2" /><circle cy="-54" r="3" fill={GOLD} /></At>
      <path d="M20 104L40 84H260L280 104Z" fill={GOLD} /><path d={range(21).map((i) => `M${30 + i * 12} 104v7`).join("")} stroke={AMBER} stroke-width="5" stroke-linecap="round" />
      <path d={`M34 104H266V352H34Z${cusped(150, 88, 130, 210, 353, 7)}`} fill={SAND} fill-rule="evenodd" /><path d={cusped(150, 88, 130, 210, 350, 7)} fill="none" stroke={GOLD} stroke-width="6" /><path d="M48 120V340M252 120V340" stroke={MAGENTA} stroke-width="5" stroke-dasharray="0 14" stroke-linecap="round" />
      <path d="M20 340H280V358H20Z" fill={GOLD} /><path d="M32 358H268L236 398H64Z" fill={SAND} /><path d="M64 398H236L214 414H86Z" fill={GOLD} />{range(6).map((i) => <path d={`M${66 + i * 34} 390q-10-22 0-26q10 4 0 26Z`} fill={MAGENTA} />)}<Corner x={36} y={350} /><g transform="translate(300 0) scale(-1 1)"><Corner x={36} y={350} /></g>
    </>
  ),
};

/** A window in white marble with flowers of inlaid stone. */
const marble = {
  name: "india-marble",
  box: "0 0 300 380",
  art: <rect x="50" y="50" width="200" height="290" fill={WINE} />,
  over: (
    <>
      <path d={`M10 8H290V372H10Z${cusped(150, 98, 52, 150, 332, 9)}`} fill="#fffaf0" fill-rule="evenodd" stroke={GOLD} stroke-width="5" /><path d={cusped(150, 98, 52, 150, 332, 9)} fill="none" stroke={GOLD} stroke-width="5" />
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}><path d="M31 350V120C31 90 50 90 52 66S80 40 100 30" fill="none" stroke={LEAF} stroke-width="3" />{([[31, 300, 60], [31, 250, -60], [31, 200, 60], [31, 150, -60], [44, 92, -70], [76, 42, 10]] as const).map(([x, y, r]) => <At x={x} y={y} r={r} s={0.32}><Leaf fill={LEAF} /></At>)}{([[31, 276], [31, 176], [52, 68], [104, 28]] as const).map(([x, y], i) => <At x={x} y={y}>{range(5).map((k) => <ellipse cy="-6" rx="4" ry="6" fill={i % 2 ? TEAL : MAGENTA} transform={`rotate(${k * 72})`} />)}<circle r="3" fill={GOLD} /></At>)}</g>)}
      <Corner x={222} y={346} />
    </>
  ),
};

/** The photo as the heart of a rangoli. */
const rangoli = {
  name: "india-rangoli",
  box: "-150 -150 300 300",
  art: (
    <>
      {range(16).map((i) => <path d="M-26-108C-30-130-10-136 0-150C10-136 30-130 26-108Z" fill={i % 2 ? SAFFRON : TEAL} transform={`rotate(${i * 22.5})`} />)}<circle r="118" fill={GOLD} />{range(24).map((i) => <circle cy="-110" r="5" fill={MAGENTA} transform={`rotate(${i * 15})`} />)}<circle r="102" fill={CREAM} />
    </>
  ),
  over: <Corner x={76} y={100} />,
};

/** On a cloth printed by hand. */
const print = {
  name: "india-print",
  box: "0 0 300 300",
  art: (
    <>
      <rect width="300" height="300" fill={MAGENTA} /><rect x="7" y="7" width="286" height="286" fill="none" stroke={GOLD} stroke-width="4" />{[0, 90, 180, 270].map((r) => <g transform={`rotate(${r} 150 150)`}>{range(4).map((i) => <At x={84 + i * 44} y={33} s={0.72}><Buta fill={CREAM} line={TEAL} /></At>)}<At x={33} y={33} s={0.7}><Genda /></At></g>)}<rect x="50" y="50" width="200" height="200" fill={GOLD} />
    </>
  ),
  over: <Corner x={222} y={262} />,
};

/** Three arches of a garden pavilion before one wide view. */
const pavilion = {
  name: "india-pavilion",
  box: "0 0 300 230",
  art: <rect x="20" y="80" width="260" height="126" fill={WINE} />,
  over: (
    <>
      <path d={`M14 70H286V120H14Z${cusped(60, 38, 84, 112, 121, 5)}${cusped(150, 44, 78, 112, 121, 5)}${cusped(240, 38, 84, 112, 121, 5)}`} fill={SAND} fill-rule="evenodd" />{[14, 98, 194, 278].map((x) => <path d={`M${x} 112h8v94h-8Z`} fill={SAND} />)}
      <path d="M0 72L16 54H284L300 72Z" fill={GOLD} /><At x={150} y={55} s={0.62}><Dome fill={SAFFRON} rib={CREAM} /></At><At x={46} y={55} s={0.42}><Dome fill={SAFFRON} rib={CREAM} /></At><At x={254} y={55} s={0.42}><Dome fill={SAFFRON} rib={CREAM} /></At><path d="M4 204H296V222H4Z" fill={GOLD} /><path d="M10 213H290" stroke={MAGENTA} stroke-width="6" stroke-dasharray="0 14" stroke-linecap="round" /><Bloom x={24} y={206} s={1} step={2} leaves /><Bloom x={276} y={206} s={1} step={4} yellow leaves />
    </>
  ),
};

/** Inside of the Indian theme, as src/views/scenes/body.tsx asks of every theme. */
export const INDIA_BODY = { heading, seal, band, ending, frames: { arch: balcony, portrait: marble, circle: rangoli, polaroid: print, wide: pavilion } };
