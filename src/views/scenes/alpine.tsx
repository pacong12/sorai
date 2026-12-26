import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const NIGHT = "#152c47";
const DUSK = "#2f5f8f";
const PEAK = "#6f93b8";
const ICE = "#8fd3f0";
const FROST = "#dbe9f5";
const SNOW = "#ffffff";
const GOLD = "#ffd66b";
const HONEY = "#d99a35";
const WOOD = "#9a5b34";
const DARK_WOOD = "#5a3422";
const PINE = "#1f5a4c";
const FIR = "#2f7d66";
const RED = "#d03a3a";
const WINE = "#8f2330";
const CREAM = "#fff6e2";
const GREY = "#8b98a8";
const INK = "#1d2233";
const SKIN = "#f3c6a5";

/** Edelweiss, the white flower of the high meadows; radius 20 around 0,0. */
export const Edelweiss = () => (
  <>
    {range(6).map((i) => <path d="M0 0C-8-8-7-17 0-21C7-17 8-8 0 0Z" fill={FROST} transform={`rotate(${i * 60 + 30})`} />)}{range(6).map((i) => <path d="M0 0C-6.5-7-6-14 0-18C6-14 6.5-7 0 0Z" fill={SNOW} stroke="#c3d6e6" stroke-width=".8" transform={`rotate(${i * 60})`} />)}{range(6).map((i) => <circle cx={(Math.cos((i * Math.PI) / 3) * 4.6).toFixed(1)} cy={(Math.sin((i * Math.PI) / 3) * 4.6).toFixed(1)} r="2.8" fill={GOLD} />)}<circle r="2.8" fill={HONEY} />
  </>
);
/** A fir twig with berries; grows upwards from 0,0. */
const Twig = ({ r, s = 1, berries = true }: { r: number; s?: number; berries?: boolean }) => <g transform={`rotate(${r}) scale(${s})`}><path d={`M0 0Q4-26 0-52${range(6).map((i) => `M${2 - i * 0.3} ${-6 - i * 8}l-11-9M${2 - i * 0.3} ${-6 - i * 8}l11-9`).join("")}`} fill="none" stroke={FIR} stroke-width="4.4" stroke-linecap="round" />{berries && <><circle cx="-7" cy="-14" r="4.4" fill={RED} /><circle cx="7" cy="-26" r="4.4" fill={RED} /></>}</g>;
const Bloom = ({ x, y, s = 1, step = 0 }: { x: number; y: number; s?: number; step?: number }) => <At x={x} y={y}><g class={`edelweis step-${step % 8}`}><Twig r={-104} s={0.62 * s} /><Twig r={92} s={0.62 * s} /><g transform={`scale(${s})`}><Edelweiss /></g></g></At>;

/** A fir under snow; foot at 0,0 and 176 high. */
const Fir = ({ fill = PINE }: { fill?: string }) => (
  <>
    <rect x="-7" y="-20" width="14" height="20" fill={DARK_WOOD} />{([[62, -16, 70], [50, -62, 62], [36, -106, 56]] as const).map(([half, y, h]) => <><path d={`M${-half} ${y}Q${-half * 0.4} ${y - h * 0.4} 0 ${y - h}Q${half * 0.4} ${y - h * 0.4} ${half} ${y}Q${half * 0.66} ${y + 9} ${half * 0.33} ${y}T${-half * 0.33} ${y}T${-half} ${y}Z`} fill={fill} /><path d={`M${-half * 0.46} ${y - h * 0.46}Q${-half * 0.16} ${y - h * 0.7} 0 ${y - h}Q${half * 0.16} ${y - h * 0.7} ${half * 0.46} ${y - h * 0.46}Q${half * 0.24} ${y - h * 0.3} ${half * 0.08} ${y - h * 0.46}T${-half * 0.46} ${y - h * 0.46}Z`} fill={SNOW} /></>)}
  </>
);

type CottageProps = { wall?: string; roof?: string; step?: number };
/** A half-timbered house under snow; foot at 0,0, 152 wide and 184 high. */
const Cottage = ({ wall = "#fbe9c8", roof = "#a83232", step = 0 }: CottageProps) => (
  <>
    <path d="M22-140V-176H42V-120Z" fill={GREY} /><path d="M18-176H46V-184Q32-192 18-184Z" fill={SNOW} /><g class={`asap-desa step-${step % 8}`}><path d="M28-196C16-204 24-218 34-212C36-224 54-220 50-208C60-204 54-194 46-196Z" fill={FROST} opacity=".6" /></g>
    <path d="M-54 0V-96L0-160L54-96V0Z" fill={wall} /><path d="M-54-96H54M-54-50H54M-54 0V-96M54 0V-96M0-50V-96M-54-50L-8-96M54-50L8-96M-24-50V0M24-50V0M-24-122V-96M24-122V-96" stroke={DARK_WOOD} stroke-width="6.5" fill="none" /><path d="M-74-84L0-170L74-84L62-78L0-150L-62-78Z" fill={roof} />
    <path d="M-80-82L0-178L80-82C70-72 62-86 52-80C42-72 32-90 22-86C14-80 8-96 0-94C-8-96-14-80-22-86C-32-90-42-72-52-80C-62-86-70-72-80-82Z" fill={SNOW} transform="translate(0 -6) scale(1 .96)" />
    <g class={`nyala-desa step-${step % 8}`} fill={GOLD}><path d="M-9-104V-118Q0-130 9-118V-104ZM-48-16V-38H-32V-16ZM32-16V-38H48V-16Z" /></g><path d="M0-126V-104M-40-38V-16M-48-27H-32M40-38V-16M32-27H48" stroke={DARK_WOOD} stroke-width="2.4" /><path d="M-52-14H-28V-9H-52ZM28-14H52V-9H28Z" fill={WOOD} /><path d="M-51-18q4-7 8 0q4-7 8 0q4-7 7 0ZM29-18q4-7 8 0q4-7 8 0q4-7 7 0Z" fill={RED} /><path d="M-14 0V-34Q0-48 14-34V0Z" fill={FIR} /><path d="M0-24c-5-7-10 0 0 7c10-7 5-14 0-7Z" fill={CREAM} />
  </>
);

const Alp = () => <><path d="M-300 0L-120-240L-50-146L40-300L250 0Z" fill={PEAK} /><path d="M-120-240L-168-176L-138-190L-116-164L-92-186L-72-176ZM40-300L-10-214L18-230L42-196L66-226L94-222Z" fill={SNOW} /><path d="M40-300L94-222L66-226L88-150L140-90L250 0H120L60-110Z" fill={DUSK} opacity=".35" /></>;
/** A cabin of the cable car, hanging from 0,0. */
const Cabin = () => <><path d="M-10-5H10V3H-10ZM0 0V22" stroke={INK} stroke-width="4" fill={INK} /><path d="M-34 24H34Q42 24 42 34V66Q42 80 30 80H-30Q-42 80-42 66V34Q-42 24-34 24Z" fill={RED} /><path d="M-36 34H-14V56H-36ZM-10 34H10V56H-10ZM14 34H36V56H14Z" fill={GOLD} /><path d="M-42 64H42" stroke={CREAM} stroke-width="4" /><path d="M-36 24Q-30 14-14 17Q0 10 14 17Q30 14 36 24Z" fill={SNOW} /></>;

/** A village of the Alps in the evening; the glass ball in the middle comes with alpineProps. */
export const alpine: Sheet[] = [
  { depth: 0, art: <><circle cx="-196" cy="86" r="34" fill="#fff3c9" /><circle cx="-196" cy="86" r="48" fill="#fff3c9" opacity=".16" />{range(50).map((i) => <At x={((i * 197) % 3800) - 1900} y={(i * 83) % 230}><circle r={1.6 + (i % 3) * 0.7} fill={SNOW} class={`kedip-alpin step-${i % 8}`} /></At>)}</> },
  { depth: 1, art: <><Both>{range(5).map((i) => <At x={250 + i * 430} y={440} s={i % 2 ? 0.86 : 1.08}><Alp /></At>)}</Both><path d="M-2100 176Q0 236 2100 176" fill="none" stroke={INK} stroke-width="3" /><g class="kereta-gantung"><At x={-330} y={205} s={0.7}><Cabin /></At></g></> },
  { depth: 2, art: <><Ridge y={420} height={36} step={560} fill="#a9c6df" /><Both>{range(7).map((i) => <><At x={250 + i * 290} y={440} s={i % 2 ? 0.9 : 1.06}><Cottage wall={i % 3 ? "#fbe9c8" : "#f2d2ad"} roof={i % 2 ? "#7a3b2a" : "#a83232"} step={i} /></At><At x={392 + i * 290} y={442} s={0.76}><Cottage wall="#fff3dd" roof="#5b4a72" step={i + 3} /></At></>)}</Both></> },
  { depth: 3, art: <><Ridge y={448} height={18} step={420} fill={FROST} /><Both>{range(14).map((i) => <At x={206 + i * 144} y={458 + (i % 2) * 8} s={i % 2 ? 0.72 : 0.94}><Fir fill={i % 3 ? PINE : FIR} /></At>)}</Both></> },
  { depth: 4, art: <Ridge y={468} height={16} step={360} fill={SNOW} /> },
  { depth: 5, art: <><Both>{range(22).map((i) => <Bloom x={196 + i * 88} y={498 - (i % 3) * 7} s={i % 2 ? 0.9 : 1.2} step={i} />)}</Both><Ridge y={508} height={14} step={300} fill={SNOW} /></> },
];

const FLAKES = range(34).map((i) => { const r = 150 * Math.sqrt((i + 0.5) / 34); return [Math.round(Math.cos(i * 2.4) * r), Math.round(262 + Math.sin(i * 2.4) * r), 2 + (i % 3) * 0.9] as const; });
/** The glass ball on its carved foot. It is shaken once; the snow whirls and settles on what is inside. */
const Globe = ({ children }: { children: Child }) => (
  <g class="bola-salju">
    <circle cy="268" r="182" fill={ICE} opacity=".3" /><circle cy="268" r="176" fill="#3f78ad" /><circle cx="-6" cy="250" r="140" fill="#5b95c8" /><circle cx="-10" cy="236" r="96" fill="#79aed8" />
    <path d="M-172 305L-112 206L-70 258L-18 178L44 258L96 210L172 305L160 342H-160Z" fill={PEAK} /><path d="M-112 206L-132 240L-114 230L-98 244L-90 232ZM-18 178L-46 220L-22 210L-4 228L12 216ZM96 210L74 230L92 228L110 240L118 234Z" fill={SNOW} /><path d="M-160 342Q-90 314-10 332T160 342A176 176 0 0 1-160 342Z" fill={SNOW} /><path d="M-134 366Q-40 344 40 362T146 366" fill="none" stroke={FROST} stroke-width="6" stroke-linecap="round" />
    {children}
    <g class="pusaran-salju">{FLAKES.map(([x, y, r], i) => <g transform={`translate(${x} ${y})`}><circle r={r} fill={SNOW} class={`turun-salju step-${i % 8}`} /></g>)}</g>
    <path d="M-150 214C-138 156-98 118-50 108C-92 132-120 168-130 220C-134 236-154 232-150 214Z" fill={SNOW} opacity=".5" /><circle cx="-134" cy="258" r="9" fill={SNOW} opacity=".5" /><path d="M150 318C140 350 122 374 98 392" fill="none" stroke={SNOW} stroke-width="7" stroke-linecap="round" opacity=".35" /><circle cy="268" r="176" fill="none" stroke={FROST} stroke-width="5" />
    <g transform="translate(150 468)"><g class="kunci-musik"><path d="M0-4H20V4H0Z" fill={HONEY} /><path d="M18 0C22-20 44-18 40-4C38 0 38 0 40 4C44 18 22 20 18 0Z" fill={GOLD} stroke={HONEY} stroke-width="3" /></g></g>
    <path d="M-112 420Q0 452 112 420L126 446Q0 474-126 446Z" fill={HONEY} /><path d="M-126 442Q0 470 126 442L154 484Q0 510-154 484Z" fill={WOOD} /><path d="M-154 484Q0 510 154 484V496Q0 522-154 496Z" fill={DARK_WOOD} /><path d="M-120 446Q0 474 120 446" fill="none" stroke={GOLD} stroke-width="4" /><path d="M-142 482Q0 506 142 482" fill="none" stroke={GOLD} stroke-width="2.6" stroke-dasharray="2 7" stroke-linecap="round" /><At x={0} y={480} s={0.84}><Edelweiss /></At><Both><At x={42} y={477} s={0.56}><Edelweiss /></At><g transform="translate(78 471) rotate(-8)"><path d="M0-5C-7-14-15-4 0 9C15-4 7-14 0-5Z" fill={RED} stroke={GOLD} stroke-width="1.6" /></g><At x={108} y={465} s={0.42}><Edelweiss /></At></Both>
  </g>
);

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke="#a8364e" stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.4" fill="#ee8a80" opacity=".8" /><circle cx="8.5" cy="2.5" r="2.4" fill="#ee8a80" opacity=".8" /></>;

/** In a grey loden jacket, leather breeches and a feathered hat; feet at 0,0 and 156 high. */
const Groom = () => (
  <>
    <path d="M-15-5H-2V2H-19ZM2-5H15L19 2H2Z" fill={DARK_WOOD} /><path d="M-13-36H-3V-4H-13ZM3-36H13V-4H3Z" fill={CREAM} /><path d="M-13-30H-3M3-30H13" stroke={FIR} stroke-width="3.4" /><path d="M-15-64H15L16-32H3L0-46L-3-32H-16Z" fill="#7a5230" /><path d="M-11-60H11V-50H-11Z" fill="#8f6440" stroke={GOLD} stroke-width="1.4" /><path d="M-17-106Q0-114 17-106L15-60H-15Z" fill={SNOW} /><path d="M-8-108L-19-104L-22-52L-6-50ZM8-108L19-104L22-52L6-50Z" fill={GREY} /><path d="M-6-50L-8-108L-13-106L-10-88M6-50L8-108L13-106L10-88" fill="none" stroke={PINE} stroke-width="3.6" /><path d="M-13-78h.1M-13-66h.1M13-78h.1M13-66h.1" stroke={GOLD} stroke-width="4.4" stroke-linecap="round" /><path d="M0-102L-8-107V-96ZM0-102L8-107V-96Z" fill={RED} /><At x={15} y={-94} s={0.24}><Edelweiss /></At>
    <path d="M-17-99L-29-75L-20-55M17-99L29-75L17-58" fill="none" stroke={GREY} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-19" cy="-51" r="5" fill={SKIN} /><circle cx="14" cy="-55" r="5" fill={SKIN} />
    <g class="angguk-alpin"><rect x="-5" y="-114" width="10" height="9" fill="#d9a683" /><circle cy="-123" r="13.5" fill={SKIN} /><path d="M-14-123C-15-138 15-138 14-123L11-129H-11Z" fill="#8a5a35" /><path d="M-24-132Q0-124 24-132Q20-138 13-137C12-152 6-158-1-156C-10-157-13-150-13-137Q-20-138-24-132Z" fill={PINE} /><path d="M-13-137Q0-132 13-137L12.4-142Q0-137-12.6-142Z" fill={GOLD} /><path d="M11-140C16-156 24-162 32-162C30-152 22-142 13-138Z" fill={SNOW} stroke={GREY} /><g transform="translate(0 -120)"><Face /></g></g>
  </>
);
/** In a white dirndl with lace, an ice-blue apron and flowers in her hair; feet at 0,0 and 146 high. */
const Bride = () => (
  <>
    <path d="M-15-128C-36-98-48-48-52-4H52C48-48 36-98 15-128Z" fill={SNOW} opacity=".62" /><path d="M-13-74H13C26-54 40-28 46-4Q0 4-46-4C-40-28-26-54-13-74Z" fill={SNOW} /><path d={range(9).map((i) => `M${-45 + i * 10}-4a5 5 0 0 0 10 0`).join("")} fill={SNOW} stroke="#c3d6e6" /><path d="M-9-73H9C16-52 22-30 25-10Q0-5-25-10C-22-30-16-52-9-73Z" fill="#cfeaf7" /><path d="M-24-15Q0-10 24-15" fill="none" stroke={SNOW} stroke-width="2.6" stroke-dasharray="1 5" stroke-linecap="round" /><path d="M-15-103Q0-111 15-103L13-71H-13Z" fill="#cfe0ee" /><path d="M-12-105Q0-88 12-105L9-94Q0-84-9-94Z" fill={SNOW} /><path d="M-5-90L5-84M5-90L-5-84M-5-82L5-76M5-82L-5-76" stroke={GREY} stroke-width="1.6" /><path d="M-13-72H13" stroke={ICE} stroke-width="5" /><path d="M10-71L16-48L8-56ZM10-71L24-56L14-60Z" fill={ICE} />
    <path d="M-15-101L-30-71L-10-58M15-101L30-71L10-58" fill="none" stroke="#d3e2ee" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" /><path d="M-15-101L-30-71L-10-58M15-101L30-71L10-58" fill="none" stroke={SNOW} stroke-width="9.6" stroke-linecap="round" stroke-linejoin="round" /><path d="M-9-57H9" stroke={SKIN} stroke-width="9" stroke-linecap="round" /><At x={0} y={-56}><Twig r={-130} s={0.34} /><Twig r={130} s={0.34} /><At x={-9} y={0} s={0.5}><Edelweiss /></At><At x={9} y={0} s={0.5}><Edelweiss /></At><At x={0} y={-8} s={0.5}><Edelweiss /></At><circle cy="5" r="4" fill={RED} /></At>
    <g class="angguk-alpin"><rect x="-4" y="-112" width="8" height="9" fill="#d9a683" /><circle cy="-120" r="12.5" fill={SKIN} /><path d="M-13-119C-14-138 14-138 13-119Q9-128 0-130Q-9-128-13-119Z" fill="#b97b3c" /><path d="M-14-128Q0-142 14-128" fill="none" stroke="#a0662c" stroke-width="7" stroke-linecap="round" />{([[-13, -128], [-5, -134], [5, -134], [13, -128]] as const).map(([x, y]) => <At x={x} y={y} s={0.27}><Edelweiss /></At>)}<g transform="translate(0 -117)"><Face /></g></g>
  </>
);

type KidProps = { look: "boy" | "girl"; coat: string; cap: string; wave?: boolean };
/** A child wrapped up for the snow; feet at 0,0 and 112 high. */
const Kid = ({ look, coat, cap, wave = false }: KidProps) => (
  <>
    <path d="M-11-8H-1V1H-14ZM1-8H11L14 1H1Z" fill={DARK_WOOD} /><path d="M-10-24H-2V-6H-10ZM2-24H10V-6H2Z" fill={INK} /><path d={look === "girl" ? "M-13-70Q0-76 13-70L24-20Q0-13-24-20Z" : "M-15-70Q0-76 15-70L17-22Q0-17-17-22Z"} fill={coat} /><path d={look === "girl" ? "M-24-20Q0-13 24-20L23-27Q0-20-23-27Z" : "M-17-22Q0-17 17-22V-29Q0-24-17-29Z"} fill={CREAM} /><path d="M0-68V-28" stroke={CREAM} stroke-width="3" /><path d="M6-58h.1M6-46h.1M6-34h.1" stroke={GOLD} stroke-width="4.4" stroke-linecap="round" />
    <path d="M-14-66L-25-46" stroke={coat} stroke-width="10.5" stroke-linecap="round" /><circle cx="-27" cy="-41" r="5.6" fill={cap} /><g class={wave ? "lambai-alpin" : undefined}><path d={wave ? "M14-66L29-84" : "M14-66L25-46"} stroke={coat} stroke-width="10.5" stroke-linecap="round" /><circle cx={wave ? 32 : 27} cy={wave ? -88 : -41} r="5.6" fill={cap} /></g>
    <path d="M-13-72Q0-64 13-72V-64Q0-56-13-64Z" fill={cap} /><path d="M-8-62L-13-42H-4L-3-61Z" fill={cap} /><path d="M-13-46H-4" stroke={CREAM} stroke-width="3" /><g class="angguk-alpin">{look === "girl" && <path d="M-13-86L-21-62L-11-68ZM13-86L21-62L11-68Z" fill="#b97b3c" />}<circle cy="-84" r="13.5" fill={SKIN} /><path d="M-15-87C-15-108 15-108 15-87Q0-94-15-87Z" fill={cap} /><path d="M-16-90Q0-97 16-90V-83Q0-91-16-83Z" fill={CREAM} /><circle cy="-105" r="6" fill={CREAM} /><g transform="translate(0 -80)"><Face /></g></g>
  </>
);
const Snowman = () => <><circle cy="-26" r="30" fill={FROST} /><circle cx="-2" cy="-28" r="28" fill={SNOW} /><path d="M-18-66L-46-84M-38-78L-44-92M18-66L46-86M39-80L48-92" stroke={DARK_WOOD} stroke-width="4" stroke-linecap="round" /><circle cy="-66" r="21" fill={SNOW} /><path d="M0-70h.1M0-58h.1M0-38h.1" stroke={INK} stroke-width="5" stroke-linecap="round" /><g class="angguk-alpin"><circle cy="-98" r="17" fill={SNOW} /><path d="M-6-102h.1M6-102h.1" stroke={INK} stroke-width="4.6" stroke-linecap="round" /><path d="M0-98L20-94L0-91Z" fill="#ee8a3a" /><path d="M-7-89Q0-84 7-89" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" /><path d="M-22-111H22V-105H-22Z" fill={INK} /><path d="M-13-110V-134H13V-110Z" fill={INK} /><path d="M-13-118H13V-111H-13Z" fill={RED} /></g><path d="M-17-84Q0-74 17-84V-76Q0-66-17-76ZM8-74L16-52H7L2-72Z" fill={RED} /></>;
const Sled = () => <><path d="M-34-12H32M-24-12V0M20-12V0" stroke={WOOD} stroke-width="6" stroke-linecap="round" /><path d="M-36 0H30Q44 0 42-16" fill="none" stroke={HONEY} stroke-width="5" stroke-linecap="round" /></>;

/** A red deer, looking to the right; feet at 0,0 and about 140 high with its antlers. */
const Deer = ({ stag = true }: { stag?: boolean }) => (
  <>
    <path d="M-28-46L-31 0M-19-42L-18 0M20-46L18 0M28-46L32 0" stroke="#8a5530" stroke-width="6.5" stroke-linecap="round" /><path d="M-40-58C-48-62-48-52-42-50Z" fill={SNOW} /><path d="M-40-54C-44-74-22-78 2-74C18-74 24-84 28-98L42-94C44-78 42-62 34-50C24-36-6-38-22-38C-34-38-38-44-40-54Z" fill="#b06f3f" /><path d="M-22-68h.1M-10-64h.1M-26-58h.1M2-66h.1M-14-54h.1" stroke={CREAM} stroke-width="4" stroke-linecap="round" /><path d="M26-52C32-60 34-72 32-82C40-74 42-60 34-50Z" fill={CREAM} />
    <g class="rusa-angguk"><path d="M26-94C22-108 32-114 42-110L60-100C62-94 56-90 48-92L40-88C34-86 28-88 26-94Z" fill="#b06f3f" /><path d="M28-108L14-116L24-100Z" fill="#8a5530" /><circle cx="59" cy="-98" r="3.4" fill={INK} /><circle cx="42" cy="-102" r="2.4" fill={INK} />{stag && <path d="M32-110C26-124 18-128 12-140M24-124L14-126M36-111C38-126 48-130 50-144M42-126L54-128M20-132L22-142M47-134L42-144" fill="none" stroke={DARK_WOOD} stroke-width="4" stroke-linecap="round" />}</g>
  </>
);

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** What stands in the glass ball. The dressed tree is for Christmas only. */
export function alpineProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return <Globe><At x={-94} y={362} s={0.72}><Fir /></At><At x={94} y={362} s={0.72}><Fir fill={FIR} /></At><At x={0} y={354} s={0.78}><Cottage step={2} /></At><g class="dansa-alpin"><At x={-36} y={416} s={0.96}><Groom /></At><At x={36} y={416} s={0.96}><Bride /></At></g></Globe>;
  }
  if (occasion === "christmas") {
    return (
      <Globe>
        <At x={-104} y={364} s={0.6}><Cottage step={1} /></At><At x={106} y={364} s={0.6}><Cottage roof="#7a3b2a" step={4} /></At><At x={0} y={404} s={1.36}><Fir fill={FIR} /></At>
        <g class="pohon-natal"><g transform="translate(0 404) scale(1.36)"><path d="M0-190L5-177L19-177L8-168L12-155L0-163L-12-155L-8-168L-19-177L-5-177Z" fill={GOLD} /><path d="M-30-112Q0-96 34-116M-40-68Q0-48 46-72M-50-24Q0-4 56-28" fill="none" stroke={GOLD} stroke-width="3" />{([[-38, -22], [-14, -16], [12, -15], [38, -21], [-28, -66], [0, -58], [28, -64], [-16, -106], [14, -106], [0, -134]] as const).map(([x, y], i) => <At x={x} y={y}><circle r="5.4" fill={[RED, GOLD, ICE, CREAM][i % 4]} class={`kedip-alpin step-${(i * 3) % 8}`} /></At>)}</g></g>
        <At x={-72} y={412} s={0.86}><Kid look="girl" coat={RED} cap={FIR} /></At><At x={74} y={412} s={0.86}><Kid look="boy" coat={PINE} cap={RED} wave /></At>
      </Globe>
    );
  }
  if (!occasion || MERRY.includes(occasion)) {
    return <Globe><At x={-112} y={360} s={0.62}><Fir /></At><At x={112} y={360} s={0.7}><Fir fill={FIR} /></At><At x={-30} y={350} s={0.74}><Cottage step={2} /></At><g transform="translate(-68 408)"><g class="seluncur"><Sled /><At x={-2} y={-10} s={0.86}><Kid look="boy" coat={HONEY} cap={RED} wave /></At></g></g><At x={18} y={398} s={0.96}><Snowman /></At><g class="loncat-alpin"><At x={82} y={406} s={0.92}><Kid look="girl" coat={RED} cap={FIR} wave /></At></g></Globe>;
  }
  return <Globe><At x={-104} y={364} s={0.82}><Fir /></At><At x={-54} y={352} s={0.6}><Fir fill={FIR} /></At><At x={100} y={362} s={0.9}><Fir fill={FIR} /></At><At x={34} y={350} s={0.72}><Cottage step={2} /></At><At x={-40} y={408} s={1.08}><Deer /></At><g transform="translate(64 412) scale(-.74 .74)"><Deer stag={false} /></g></Globe>;
}

/** The carved eaves of a chalet with snow above and icicles below. */
export const alpineValance = (
  <svg viewBox="-1200 0 2400 104" preserveAspectRatio="xMidYMin slice">
    {range(60).map((i) => <g transform={`translate(${-1180 + i * 40} 40)`}><g class={`es-gantung step-${(i * 3) % 8}`}><path d={`M-9 0H9Q4 ${12 + ((i * 7) % 5) * 5} 0 ${24 + ((i * 7) % 5) * 8}Q-4 ${12 + ((i * 7) % 5) * 5}-9 0Z`} fill={ICE} /><path d={`M-5 0H-1L-1 ${14 + ((i * 7) % 5) * 5}Z`} fill={SNOW} /></g></g>)}
    <path d={`M-1200 0H1200V32${range(30).map(() => "q-20 26-40 10t-40-10").join("")}Z`} fill={WOOD} /><path d={range(30).map((i) => `M${-1200 + i * 80} 32q20 26 40 10t40-10`).join("")} fill="none" stroke={HONEY} stroke-width="3" />{range(30).map((i) => <path d="M0 6C-7-3-15 7 0 19C15 7 7-3 0 6Z" fill={NIGHT} transform={`translate(${-1160 + i * 80} 18) scale(.9)`} />)}<path d={`M-1200 0H1200V8${range(30).map((i) => `q-20 ${i % 2 ? 14 : 8}-40 0t-40 0`).join("")}Z`} fill={SNOW} />
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <path class="sulur-alpin" pathLength="1" d="M24 32C48 10 66 46 88 30C100 22 110 28 122 24" fill="none" stroke={ICE} stroke-width="3" stroke-linecap="round" /><At x={24} y={30}><Twig r={72} s={0.62} /></At><At x={30} y={34}><Twig r={104} s={0.5} berries={false} /></At><At x={90} y={28} s={0.5}><Edelweiss /></At><circle cx="122" cy="24" r="4" fill={RED} />
    </Both>
    <At x={0} y={30} s={1.18}><Edelweiss /></At>
  </svg>
);

const seal = (
  <svg viewBox="-26 -26 52 52">
    <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">{range(6).map((i) => <path d="M0-4V-22M0-13L-6-19M0-13L6-19M0-7L-4-11M0-7L4-11" transform={`rotate(${i * 60})`} />)}<path d="M0-5L4.3-2.5V2.5L0 5L-4.3 2.5V-2.5Z" /></g>
  </svg>
);

const PIXELS = ["...x.x...", "...xxx...", ".x..x..x.", "xx..x..xx", ".xxxxxxx.", "xx..x..xx", ".x..x..x.", "...xxx...", "...x.x..."] as const;
const stitches = (x: number, y: number, u: number) => PIXELS.flatMap((row, r) => [...row].flatMap((cell, c) => (cell === "x" ? [`M${x + (c - 4.5) * u} ${y + (r - 4.5) * u}l${u / 2} ${u * 0.4}l${u / 2}-${u * 0.4}v${u * 0.72}l-${u / 2} ${u * 0.4}l-${u / 2}-${u * 0.4}Z`] : []))).join("");
/** Knitted stars, as on a winter jumper. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={WINE} /><path d={range(41).map((i) => stitches((i - 20) * 60, 28, 4.2)).join("")} fill={SNOW} /><path d={range(40).map((i) => `M${(i - 20) * 60 + 30} 18l7 10l-7 10l-7-10Z`).join("")} fill={GOLD} /><path d="M-1200 4H1200M-1200 52H1200" stroke={SNOW} stroke-width="4" stroke-dasharray="6 6" />
  </svg>
);

/** The village at night below the cable car. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="-60" cy="36" r="20" fill="#fff3c9" />{range(26).map((i) => <At x={((i * 197) % 880) - 440} y={(i * 37) % 80}><circle r={1.2 + (i % 3) * 0.5} fill={SNOW} class={`kedip-alpin step-${i % 8}`} /></At>)}<At x={-210} y={160} s={0.46}><Alp /></At><At x={120} y={160} s={0.42}><Alp /></At><At x={360} y={160} s={0.5}><Alp /></At><At x={-420} y={160} s={0.4}><Alp /></At><path d="M-450 56Q0 82 450 50" fill="none" stroke={INK} stroke-width="2" /><At x={30} y={69} s={0.36}><Cabin /></At>
    <Ridge y={146} height={18} step={300} fill={FROST} />{[-400, -306, -210, -116, 84, 178, 272, 366].map((x, i) => <At x={x} y={158 - (i % 2) * 5} s={i % 2 ? 0.42 : 0.5}><Cottage roof={["#a83232", "#7a3b2a", "#5b4a72"][i % 3] ?? RED} step={i} /></At>)}{[-354, -258, -164, -64, 34, 132, 226, 318, 420].map((x, i) => <At x={x} y={164} s={i % 2 ? 0.4 : 0.5}><Fir fill={i % 2 ? FIR : PINE} /></At>)}<At x={-14} y={172} s={0.44}><Deer /></At><Ridge y={168} height={12} step={260} fill={SNOW} />
  </svg>
);

const Corner = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <><Bloom x={x} y={y} s={1.2 * s} step={0} /><Bloom x={x + 32 * s} y={y + 12 * s} s={0.8 * s} step={2} /></>;
const Pinecone = ({ x, y }: { x: number; y: number }) => <At x={x} y={y}><path d="M0-58V0" stroke={HONEY} stroke-width="3" stroke-dasharray="4 3" /><path d="M0 0C-12 4-12 26 0 36C12 26 12 4 0 0Z" fill={DARK_WOOD} /><path d="M-9 10L0 16L9 10M-9 20L0 26L9 20M-6 5L0 8L6 5" fill="none" stroke={HONEY} stroke-width="2" /></At>;

/** A cuckoo clock of the Black Forest; the photo is where its dial would be. */
const cuckoo = {
  name: "alpin-cuckoo",
  box: "0 0 300 400",
  art: <><g transform="translate(150 326)"><g class="bandul"><path d="M0 0V44" stroke={HONEY} stroke-width="5" /><path d="M0 40C-18 34-18 62 0 74C18 62 18 34 0 40Z" fill={GOLD} stroke={HONEY} stroke-width="3" /></g></g><Pinecone x={92} y={360} /><Pinecone x={208} y={352} /></>,
  over: (
    <>
      <path d="M36 338V112L150 40L264 112V338ZM62 312H238V120H62Z" fill={WOOD} fill-rule="evenodd" /><path d="M62 312H238V120H62Z" fill="none" stroke={GOLD} stroke-width="5" /><path d="M28 334H272V348H28Z" fill={DARK_WOOD} /><path d="M130 112V84Q150 62 170 84V112Z" fill={INK} /><g transform="translate(150 110)"><g class="kukuk"><path d="M-14 0C-20-14-8-24 2-22C10-26 18-20 16-14L26-11L16-8C14 0 4 4-14 0Z" fill={ICE} /><circle cx="10" cy="-15" r="2" fill={INK} /><path d="M-8-4Q-4-14 6-10Q2-2-8-4Z" fill={DUSK} /></g></g><path d="M130 112V84L116 78V116ZM170 112V84L184 78V116Z" fill={HONEY} />
      <path d="M150 6L-2 104L10 122L150 34L290 122L302 104Z" fill={DARK_WOOD} /><path d="M150-4L-10 100C-4 112 8 104 18 98C28 102 38 90 48 80C60 82 70 68 80 60C92 60 100 48 112 40C124 40 136 28 150 22C164 28 176 40 188 40C200 48 208 60 220 60C230 68 240 82 252 80C262 90 272 102 282 98C292 104 304 112 310 100Z" fill={SNOW} />
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}>{([[46, 150, -28], [44, 196, 8], [46, 244, -20], [46, 292, 14]] as const).map(([x, y, r], i) => <At x={x} y={y + 18} r={r} s={0.8}><Leaf fill={i % 2 ? FIR : PINE} /></At>)}</g>)}<Corner x={48} y={336} />
    </>
  ),
};

/** A chalet window: shutters with hearts, snow on the sill. */
const chalet = {
  name: "alpin-window",
  box: "0 0 300 380",
  over: (
    <>
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}><path d="M6 48H54V316H6Z" fill={RED} /><path d="M6 48H54V316H6ZM6 130H54M6 234H54" fill="none" stroke={CREAM} stroke-width="4" /><path d="M30 178C18 162 4 180 30 202C56 180 42 162 30 178Z" fill={CREAM} /><path d="M12 124L48 56M12 310L48 240" stroke={WINE} stroke-width="3" /></g>)}
      <path d="M54 34H246V328H54ZM74 308H226V62H74Z" fill={WOOD} fill-rule="evenodd" /><path d="M74 308H226V62H74Z" fill="none" stroke={CREAM} stroke-width="6" /><path d="M40 20H260V38H40Z" fill={DARK_WOOD} /><path d="M32 22C40 4 64 12 78 6C100-4 122 10 150 4C178 10 200-4 222 6C236 12 260 4 268 22C258 34 246 24 236 30C222 38 210 24 196 28C180 36 166 24 150 28C134 24 120 36 104 28C90 24 78 38 64 30C54 24 42 34 32 22Z" fill={SNOW} />{range(7).map((i) => <path d={`M${64 + i * 28} 30l5 ${14 + (i % 3) * 7}l5-${14 + (i % 3) * 7}Z`} fill={ICE} />)}
      <path d="M34 336H266V362H34Z" fill={DARK_WOOD} />{range(9).map((i) => <circle cx={50 + i * 25} cy={326 - (i % 2) * 7} r="12" fill={i % 2 ? RED : WINE} />)}{range(8).map((i) => <At x={62 + i * 25} y={340} r={i % 2 ? 24 : -24} s={0.5}><Leaf fill={FIR} /></At>)}<path d="M28 338C44 328 60 340 80 334C104 328 122 342 150 334C178 342 196 328 220 334C240 340 256 328 272 338C268 348 34 348 28 338Z" fill={SNOW} />
    </>
  ),
};

/** A gingerbread heart with icing, as sold at the fairs. */
const heart = {
  name: "alpin-heart",
  box: "-150 -150 300 300",
  art: <><path d="M-74-142C-54-164 54-164 74-142" fill="none" stroke={ICE} stroke-width="6" stroke-linecap="round" /><path d="M0-108C-44-160-150-134-146-42C-142 40-58 92 0 146C58 92 142 40 146-42C150-134 44-160 0-108Z" fill="#9a5a2a" /><path d="M0-94C-42-140-134-118-131-40C-128 32-52 80 0 128C52 80 128 32 131-40C134-118 42-140 0-94Z" fill="#b8743c" /><path d="M0-94C-42-140-134-118-131-40C-128 32-52 80 0 128C52 80 128 32 131-40C134-118 42-140 0-94Z" fill="none" stroke={SNOW} stroke-width="9" stroke-dasharray="1 15" stroke-linecap="round" /><circle cy="-16" r="88" fill={SNOW} /><circle cy="-16" r="92" fill="none" stroke={RED} stroke-width="5" stroke-dasharray="1 12.8" stroke-linecap="round" /></>,
  over: <><path d="M-34 86Q0 72 34 86M-20 98Q0 88 20 98" fill="none" stroke={SNOW} stroke-width="5" stroke-linecap="round" /><circle cy="110" r="5" fill={RED} /><At x={-106} y={-70} s={0.8}><Edelweiss /></At><At x={106} y={-70} s={0.8}><Edelweiss /></At></>,
};

/** A knitted square with stars around the photo. */
const knit = {
  name: "alpin-knit",
  box: "0 0 300 300",
  art: (
    <>
      <path d={range(24).map((i) => `M${10 + i * 12.2} 4V-8M${10 + i * 12.2} 296V308`).join("")} stroke={SNOW} stroke-width="4" stroke-linecap="round" /><rect width="300" height="300" rx="8" fill={WINE} /><path d={range(6).flatMap((i) => [[24 + i * 50.4, 24], [24 + i * 50.4, 276], ...(i > 0 && i < 5 ? [[24, 24 + i * 50.4], [276, 24 + i * 50.4]] : [])]).map(([x, y]) => stitches(x ?? 0, y ?? 0, 3.7)).join("")} fill={SNOW} /><path d="M4 4H296V296H4Z" fill="none" stroke={SNOW} stroke-width="3.4" stroke-dasharray="6 6" /><rect x="46" y="46" width="208" height="208" fill={GOLD} />
    </>
  ),
  over: <Corner x={226} y={262} s={0.95} />,
};

/** The cabin of a cable car; the photo is its window. */
const cabin = {
  name: "alpin-cabin",
  box: "0 0 300 230",
  art: <path d="M40 30H260Q290 30 290 60V186Q290 218 258 218H42Q10 218 10 186V60Q10 30 40 30Z" fill={RED} />,
  over: (
    <>
      <path d="M-10 0Q150 14 310-4" fill="none" stroke={ICE} stroke-width="4" /><path d="M126 2H174V14H126Z" fill={GREY} /><path d="M150 10V32" stroke={GREY} stroke-width="8" /><path d="M28 50H272V170H28Z" fill="none" stroke={CREAM} stroke-width="7" /><path d="M10 184H290" stroke={CREAM} stroke-width="6" /><path d="M10 196H290" stroke={GOLD} stroke-width="3" />
      <path d="M26 40C30 20 56 28 72 20C96 12 120 26 150 18C180 26 204 12 228 20C244 28 270 20 274 40C262 50 250 38 236 42C220 48 208 38 192 42C176 48 164 38 150 42C136 38 124 48 108 42C92 38 80 48 64 42C50 38 38 50 26 40Z" fill={SNOW} /><At x={150} y={191} s={0.96}><Edelweiss /></At><Corner x={34} y={206} s={0.8} />
    </>
  ),
};

/** Inside of the snow theme, as src/views/scenes/body.tsx asks of every theme. */
export const ALPINE_BODY = { heading, seal, band, ending, frames: { arch: cuckoo, portrait: chalet, circle: heart, polaroid: knit, wide: cabin } };
