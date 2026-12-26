import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const PINK = "#e6397f";
const MAGENTA = "#b01260";
const YELLOW = "#ffb400";
const SUN = "#ffd75e";
const TEAL = "#0b8f87";
const AQUA = "#4fc3b8";
const ORANGE = "#f26a2e";
const RED = "#c4412a";
const PURPLE = "#7b3fa0";
const PLUM = "#4a1259";
const CREAM = "#fff6e0";
const GREEN = "#1f8f63";
const DARK_GREEN = "#176b4c";
const INK = "#2b0f35";
const SKIN = "#c98a5e";
const SILVER = "#cfd6df";
const TIN = "#aab4c2";
const PAPERS = [PINK, YELLOW, PURPLE, TEAL, ORANGE] as const;
const paper = (n: number) => PAPERS[n % PAPERS.length] ?? PINK;

/** Dahlia, the national flower; radius 20 around 0,0. */
export const Dahlia = ({ outer = PINK, inner = "#ff86b3" }: { outer?: string; inner?: string }) => (
  <>
    {range(12).map((i) => <path d="M0 0C-7-8-6-16 0-20.5C6-16 7-8 0 0Z" fill={outer} transform={`rotate(${i * 30})`} />)}{range(10).map((i) => <path d="M0 0C-5.5-6-5-11 0-15C5-11 5.5-6 0 0Z" fill={inner} transform={`rotate(${i * 36 + 12})`} />)}{range(8).map((i) => <path d="M0 0C-4-4-3-7 0-9.5C3-7 4-4 0 0Z" fill={outer} transform={`rotate(${i * 45})`} />)}<circle r="3.4" fill={SUN} />
  </>
);
const BLOOMS = [[PINK, "#ff86b3"], [ORANGE, SUN], [MAGENTA, PINK], [YELLOW, "#ffe9a3"]] as const;
/** The same flower with leaves, opening from its heart. */
const Bloom = ({ x, y, s = 1, step = 0 }: { x: number; y: number; s?: number; step?: number }) => {
  const [outer, inner] = BLOOMS[step % BLOOMS.length] ?? BLOOMS[0];
  return <At x={x} y={y}>{[-100, 100, 160].map((r) => <At x={0} y={2} r={r} s={0.74 * s}><Leaf fill={r > 120 ? DARK_GREEN : GREEN} /></At>)}<g class={`dahlia step-${step % 8}`}><g transform={`scale(${s})`}><Dahlia outer={outer} inner={inner} /></g></g></At>;
};

const PETAL = "M0-15C8-6 8 6 0 15C-8 6-8-6 0-15Z";
const DIAMOND = "M0-10L7 0L0 10L-7 0Z";
const DROP = "M0-12C10 0 8 11 0 11S-10 0 0-12Z";
const BIRD = "M-26-6C-16-14-6-10 0-2C4-16 16-22 28-20C22-12 18-6 14 0C20 0 26 2 34 8C22 14 8 16-2 10C-12 12-20 8-24 2L-34 0Z";
type Cut = readonly [d: string, x: number, y: number, r: number, s: number, step: number];
/** Every hole of the big sheet, in the order in which it is cut: the flower first, then outwards. */
const CUTS: readonly Cut[] = [
  [DROP, 0, 246, 0, 0.5, 0],
  ...range(8).map((i): Cut => [PETAL, Math.sin((i * Math.PI) / 4) * 17, 246 - Math.cos((i * Math.PI) / 4) * 17, i * 45, 0.52, 1]),
  ...range(12).map((i): Cut => [PETAL, Math.sin((i * Math.PI) / 6) * 41, 246 - Math.cos((i * Math.PI) / 6) * 41, i * 30, 0.96, 2 + (i % 2)]),
  [BIRD, -58, 306, -16, 0.72, 4], [BIRD, 58, 306, 196, -0.72, 4],
  ...range(4).map((i): Cut => [PETAL, (i < 2 ? -1 : 1) * 70, i % 2 ? 214 : 262, (i < 2 ? -1 : 1) * (i % 2 ? 30 : -24), 0.9, 5]),
  ...range(9).map((i): Cut => [DIAMOND, (i - 4) * 19.5, 176, 0, 0.9, 6]),
  ...range(6).map((i): Cut => [DROP, (i - 2.5) * 30, 344, 180, 0.72, 7]),
];
const cuts = (fill: string) => CUTS.map(([d, x, y, r, s]) => <path d={d} fill={fill} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(${Math.abs(s)} ${s})`} />);

/** The big sheet of cut paper in the gate. With motion the holes are still closed at first and their pieces drop out. */
const BigSheet = () => (
  <g class="lembar-picado">
    <path d="M-104 156Q0 170 104 156" fill="none" stroke={PLUM} stroke-width="3" />
    <path d={`M-92 158Q0 168 92 158V346${range(6).map(() => "a15.35 15 0 0 1-30.7 0").join("")}Z`} fill={PURPLE} />{cuts("#fff0b8")}
    <g visibility="hidden" class="guntingan">{CUTS.map(([d, x, y, r, s, step], i) => <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><g class={`potong step-${step} ${i % 2 ? "potong-balik" : ""}`}><path d={d} fill={PURPLE} stroke={PURPLE} transform={`rotate(${r}) scale(${Math.abs(s)} ${s})`} /></g></g>)}</g>
  </g>
);

const FLAG = [
  "M0 15L6 26L18 22L13 33L24 40L12 44L14 57L0 49L-14 57L-12 44L-24 40L-13 33L-18 22L-6 26Z",
  "M0 32C-6 14-20 16-20 28C-20 40-6 44 0 58C6 44 20 40 20 28C20 16 6 14 0 32Z",
] as const;
/** One small flag hanging from 0,0; 88 wide and 78 high. */
const Flag = ({ n }: { n: number }) => (
  <><path fill={paper(n)} d="M-44 0H44V66L33 77L22 66L11 77L0 66L-11 77L-22 66L-33 77L-44 66Z" /><path d={`${FLAG[n % 2]}M-38 8h9v9h-9ZM29 8h9v9h-9ZM-37 50l5-6l5 6l-5 6ZM27 50l5-6l5 6l-5 6ZM-37 32l5-7l5 7l-5 7ZM27 32l5-7l5 7l-5 7Z`} fill={CREAM} opacity=".88" /></>
);

/** Prickly pear; foot at 0,0 and about 120 high. */
const Nopal = () => (
  <>
    <ellipse cy="-26" rx="21" ry="29" fill={GREEN} /><ellipse cx="-21" cy="-66" rx="17" ry="25" fill={DARK_GREEN} transform="rotate(-24 -21 -66)" /><ellipse cx="19" cy="-70" rx="18" ry="26" fill="#2ba374" transform="rotate(20 19 -70)" /><ellipse cx="38" cy="-104" rx="12" ry="18" fill={GREEN} transform="rotate(28 38 -104)" />
    <path d={([[-7, -34], [8, -22], [0, -12], [9, -40], [-24, -72], [-17, -56], [16, -80], [25, -64], [38, -106]] as const).map(([x, y]) => `M${x - 3} ${y}h6M${x} ${y - 3}v6`).join("")} stroke="#c9efd9" stroke-width="1.6" />{([[-36, -88], [-24, -93], [16, -99], [29, -91], [48, -119], [38, -123]] as const).map(([x, y], i) => <ellipse cx={x} cy={y} rx="5" ry="7.5" fill={i % 2 ? PINK : RED} />)}
  </>
);
/** Saguaro; foot at 0,0 and 170 high. */
const Saguaro = () => <><path d="M-17 0V-150C-17-176 17-176 17-150V0ZM17-62H40V-104C40-120 62-120 62-104V-62C62-48 52-40 40-40H17ZM-17-84H-38V-116C-38-132-60-132-60-116V-84C-60-70-50-62-38-62H-17Z" fill={GREEN} /><path d="M-6-6V-152M6-6V-152M51-62V-106M-49-84V-118" stroke="#63c08f" stroke-width="3" stroke-linecap="round" /><At x={0} y={-172} s={0.5}><Dahlia /></At><At x={51} y={-118} s={0.34}><Dahlia outer={ORANGE} inner={SUN} /></At></>;
/** Agave; foot at 0,0, 100 wide. */
const Agave = ({ fill = "#3c9a94" }: { fill?: string }) => <>{[-74, 74, -52, 52, -30, 30, -10, 10].map((r, i) => <path d="M-7 0C-9-26-5-48 0-64C5-48 9-26 7 0Z" fill={i % 4 < 2 ? "#2b7f7b" : fill} transform={`rotate(${r})`} />)}</>;

/** The snow-capped volcano; 620 wide with its foot at 0,0. */
const Volcano = () => <><path d="M-310 0C-190-40-110-150-46-206H46C110-150 190-40 310 0Z" fill="#8d74bd" /><path d="M-46-206H46C62-192 78-174 94-156L70-140L50-160L28-130L4-156L-22-128L-44-158L-68-138L-94-156C-78-174-62-192-46-206Z" fill={CREAM} /><g class="asap"><path d="M-8-212C-34-226-20-246 0-240C4-262 40-262 42-242C62-242 62-220 40-218Z" fill={CREAM} opacity=".85" /></g></>;

/** A stretch of arcade, 360 wide from 0,0 to the right; 150 high. */
const Arcade = ({ wall, trim }: { wall: string; trim: string }) => <><path d={`M0 0V-150H360V0Z${range(3).map((i) => `M${20 + i * 116} 0V-62A44 44 0 0 1 ${108 + i * 116}-62V0Z`).join("")}`} fill={wall} fill-rule="evenodd" /><path d={range(3).map((i) => `M${20 + i * 116} 0V-62A44 44 0 0 1 ${108 + i * 116}-62V0`).join("")} fill="none" stroke={trim} stroke-width="7" /><path d="M-4-150H364V-162H-4Z" fill={trim} /><path d={range(12).map((i) => `M${i * 30} -162h30v-6a15 12 0 0 0-30 0Z`).join("")} fill={wall} /></>;

const PORTAL = "V158H-184V130H-146C-128 130-128 92-96 88C-66 84-60 44 0 40C60 44 66 84 96 88C128 92 128 130 146 130H184V158H210V440";
/** Mexico: the holes of a sheet of papel picado are cut one by one in the gate of a hacienda. */
export const mexico: Sheet[] = [
  { depth: 0, art: <><g transform="translate(0 226)"><g class="surya-meksiko">{range(20).map((i) => <path d={i % 2 ? "M-9-128Q-2-150 0-176Q2-150 9-128Z" : "M-13-126C-22-146 8-160-6-190C18-168 8-146 13-126Z"} fill={i % 2 ? YELLOW : "#ff9a2e"} transform={`rotate(${i * 18})`} />)}</g><circle r="130" fill={SUN} /></g><Both>{range(3).map((i) => <At x={430 + i * 700} y={410} s={i % 2 ? 0.8 : 1.05}><Volcano /></At>)}</Both></> },
  { depth: 1, art: <><Ridge y={392} height={50} step={620} fill="#5fbf9b" /><Both>{range(24).map((i) => <At x={226 + i * 84} y={404 + (i % 3) * 8} s={0.52}><Agave /></At>)}</Both></> },
  { depth: 2, art: <Both>{range(5).map((i) => <At x={196 + i * 384} y={440}><Arcade wall={[YELLOW, TEAL, ORANGE][i % 3] ?? YELLOW} trim={i % 3 === 1 ? SUN : CREAM} /></At>)}</Both> },
  {
    depth: 3,
    art: (
      <>
        <Ground y={436} fill={ORANGE} /><path d={range(70).map((i) => `M${-2100 + i * 60} 438l-14 26`).join("")} stroke={RED} stroke-width="3" /><path d="M-2100 450H2100" stroke={RED} stroke-width="3" />
        <path d={`M-210 440${PORTAL}ZM-128 440V232A128 128 0 0 1 128 232V440Z`} fill={PINK} fill-rule="evenodd" /><path d={`M-210 440${PORTAL}`} fill="none" stroke={CREAM} stroke-width="8" stroke-linejoin="round" /><path d="M-128 440V232A128 128 0 0 1 128 232V440" fill="none" stroke={YELLOW} stroke-width="11" />
        {range(11).map((i) => { const a = (i - 5) * 0.29; return <At x={Math.sin(a) * 143} y={232 - Math.cos(a) * 143} r={(a * 180) / Math.PI} s={0.6}><path d="M0-12L10 0L0 12L-10 0Z" fill={i % 2 ? TEAL : CREAM} /></At>; })}
        <At x={0} y={66} s={0.95}><Dahlia outer={YELLOW} inner={SUN} /></At>
        <Both><path d="M150 436V250H200V436Z" fill={MAGENTA} /><path d="M144 244H206V256H144Z" fill={CREAM} />{range(4).map((i) => <At x={175} y={284 + i * 42} s={0.86}><Dahlia outer={i % 2 ? AQUA : YELLOW} inner={i % 2 ? CREAM : ORANGE} /></At>)}<g fill="none" stroke={CREAM} stroke-width="4" stroke-linecap="round"><path d="M160 232C136 214 160 192 174 206C184 218 168 228 164 218M182 230C202 222 204 196 190 186C180 180 172 190 180 196" /></g></Both>
        <BigSheet />
        <path d="M-228 438H228V452H-228Z" fill={CREAM} /><path d="M-244 452H244V466H-244Z" fill="#e8cfa0" />
      </>
    ),
  },
  { depth: 4, art: <><Ground y={466} fill={RED} /><path d={range(106).map((i) => `M${-2120 + i * 40} 468l20 16l20-16Z`).join("")} fill={YELLOW} /><path d={range(106).map((i) => `M${-2110 + i * 40} 468l10 8l10-8Z`).join("")} fill={PLUM} /><Both>{range(8).map((i) => <At x={262 + i * 236} y={470} s={i % 2 ? 1 : 0.98}>{i % 2 ? <Saguaro /> : <Nopal />}</At>)}</Both></> },
  { depth: 5, art: <Both>{range(22).map((i) => <Bloom x={214 + i * 84} y={498 - (i % 3) * 9} s={i % 2 ? 1.05 : 1.45} step={i} />)}</Both> },
];

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke="#8e1f2a" stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill="#e8604e" opacity=".6" /><circle cx="8.5" cy="2.5" r="2.3" fill="#e8604e" opacity=".6" /></>;

/** Wide hat with embroidery; sits on a head whose middle is at 0,0. */
const Sombrero = ({ fill = INK }: { fill?: string }) => <><path d="M-34-8Q0 2 34-8Q38-16 28-16Q0-8-28-16Q-38-16-34-8Z" fill={fill} /><path d="M-32-9Q0 0 32-9" fill="none" stroke={SUN} stroke-width="2.4" stroke-dasharray="4 3" /><path d="M-14-11C-14-34-7-40 0-37C7-40 14-34 14-11Q0-6-14-11Z" fill={fill} /><path d="M-14-13Q0-8 14-13" fill="none" stroke={SUN} stroke-width="3.4" /></>;

/** In a black charro suit with silver buttons; feet at 0,0 and 160 high. */
const Groom = () => (
  <>
    <path d="M-16-5H-2V2H-20ZM2-5H16L20 2H2Z" fill="#5a3020" /><path d="M-15-62H15L18-4H3L0-46L-3-4H-18Z" fill={INK} /><path d={range(6).map((i) => `M${-15 - i * 0.4} ${-52 + i * 9}h.1M${15 + i * 0.4} ${-52 + i * 9}h.1`).join("")} stroke={SILVER} stroke-width="4" stroke-linecap="round" /><path d="M-17-106Q0-114 17-106L15-58H-15Z" fill={CREAM} /><path d="M-6-108L-19-104L-23-60L-8-58ZM6-108L19-104L23-60L8-58Z" fill={INK} /><path d="M-8-59L-6-107M8-59L6-107" stroke={SILVER} stroke-width="2.4" stroke-dasharray="3 2" /><path d="M-15-64H15V-56H-15Z" fill={RED} /><path d="M0-102L-13-109V-93ZM0-102L13-109V-93ZM-3-100L-8-84L0-88L8-84L3-100Z" fill={PINK} />
    <path d="M-17-99L-30-74L-21-54M17-99L30-74L18-58" fill="none" stroke={INK} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-20" cy="-50" r="5" fill={SKIN} /><circle cx="15" cy="-55" r="5" fill={SKIN} />
    <g class="angguk-meksiko"><rect x="-5" y="-114" width="10" height="9" fill="#b07448" /><circle cy="-123" r="13.5" fill={SKIN} /><path d="M-14-122C-15-138 15-138 14-122L11-129H-11Z" fill={INK} /><g transform="translate(0 -122)"><Sombrero /></g><g transform="translate(0 -119)"><Face /></g><path d="M-6-117Q-3-119.5 0-117.5Q3-119.5 6-117" fill="none" stroke={INK} stroke-width="2.4" stroke-linecap="round" /></g>
  </>
);

/** In white with embroidered flowers and a crown of dahlias; feet at 0,0 and 148 high. */
const Bride = () => (
  <>
    <path d="M-16-126C-40-96-52-46-56-3H56C52-46 40-96 16-126Z" fill="#fffdf7" opacity=".78" /><path d="M-13-74H13C30-54 44-28 48-4Q0 4-48-4C-44-28-30-54-13-74Z" fill={CREAM} /><path d="M-46-14Q0-5 46-14M-40-32Q0-24 40-32" fill="none" stroke={PINK} stroke-width="2.4" />{([[-32, -22, 0], [-16, -18, 1], [0, -17, 2], [16, -18, 1], [32, -22, 0]] as const).map(([x, y, n]) => <At x={x} y={y} s={0.38}><Dahlia outer={[PINK, TEAL, ORANGE][n] ?? PINK} inner={SUN} /></At>)}
    <path d="M-16-104Q0-111 16-104L14-70H-14Z" fill={CREAM} /><path d="M-12-105Q0-84 12-105" fill="none" stroke={PINK} stroke-width="5" /><path d="M-14-72H14" stroke={PINK} stroke-width="5" /><path d="M-15-102L-31-70L-10-58M15-102L31-70L10-58" fill="none" stroke={CREAM} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><path d="M-9-57H9" stroke={SKIN} stroke-width="9" stroke-linecap="round" />
    <At x={0} y={-58} s={0.8}><At x={-8} y={6} r={-130} s={0.6}><Leaf fill={GREEN} /></At><At x={8} y={6} r={130} s={0.6}><Leaf fill={GREEN} /></At><At x={-10} y={0} s={0.55}><Dahlia /></At><At x={10} y={0} s={0.55}><Dahlia outer={ORANGE} inner={SUN} /></At><At x={0} y={-9} s={0.55}><Dahlia outer={YELLOW} inner="#ffe9a3" /></At></At>
    <g class="angguk-meksiko"><path d="M-15-116C-20-146 20-146 15-116Q0-108-15-116Z" fill={INK} /><rect x="-4" y="-112" width="8" height="8" fill="#b07448" /><circle cy="-120" r="12.5" fill={SKIN} /><path d="M-13-121C-13-138 13-138 13-121Q4-126 0-132Q-4-126-13-121Z" fill={INK} />{([[-13, -131, 0], [-5, -137, 1], [5, -137, 2], [13, -131, 0]] as const).map(([x, y, n]) => <At x={x} y={y} s={0.33}><Dahlia outer={[PINK, YELLOW, ORANGE][n] ?? PINK} inner={CREAM} /></At>)}<circle cx="-13" cy="-113" r="2.4" fill={YELLOW} /><circle cx="13" cy="-113" r="2.4" fill={YELLOW} /><g transform="translate(0 -117)"><Face /></g></g>
  </>
);

/** A hummingbird drinking to the right; its beak ends at 44,-6. */
const Colibri = ({ body = TEAL, throat = PINK }: { body?: string; throat?: string }) => (
  <>
    <path d="M-10 6L-40 26L-28 10L-44 12L-14-2Z" fill={PURPLE} /><path d="M-16 6C-10-10 4-18 14-16C24-16 26-4 18 2C8 14-8 16-16 6Z" fill={body} /><path d="M10-2C18 2 24-2 25-8C20-10 12-8 10-2Z" fill={throat} /><path d="M24-11L46-7L24-7Z" fill={INK} /><circle cx="18" cy="-10" r="2.2" fill={INK} />
    <g transform="translate(-2 -8)"><g class="sayap-kolibri"><path d="M0 0C-24-8-34-28-32-46C-12-40 6-24 8-2Z" fill={AQUA} /><path d="M-2-6C-14-14-22-26-24-36" fill="none" stroke={CREAM} stroke-width="2" /></g></g>
  </>
);

/** Rows of crepe paper; the lower edge is cut into fringe. */
const Crepe = ({ x, y, w, h, rows, from = 0 }: { x: number; y: number; w: number; h: number; rows: number; from?: number }) => {
  const teeth = Math.max(2, Math.round(w / 7));
  return <>{range(rows).map((r) => rows - 1 - r).map((r) => <path d={`M${x} ${y + (r * h) / rows}h${w}v${h / rows + 3}${range(teeth).map((i) => `l${-w / teeth / 2} ${i % 2 ? 4 : 5}l${-w / teeth / 2} ${i % 2 ? -4 : -5}`).join("")}Z`} fill={paper(from + r)} />)}</>;
};
/** A donkey piñata on a rope from above; its back is at 0,0. */
const Burro = () => (
  <>
    <path d="M0 4V-170" stroke={PLUM} stroke-width="3.5" /><path d="M-54 6L-74 34" stroke={PINK} stroke-width="6" stroke-linecap="round" /><path d="M-80 30L-68 36L-76 50Z" fill={ORANGE} />
    {[-46, -26, 22, 42].map((x, i) => <Crepe x={x - 8} y={40} w={17} h={42} rows={4} from={i} />)}<Crepe x={-56} y={0} w={112} h={46} rows={5} />
    <g transform="translate(46 8) rotate(24)"><Crepe x={-14} y={-50} w={32} h={58} rows={5} from={2} /></g><path d="M64-56L56-90L76-66ZM80-58L86-92L94-60Z" fill={PINK} /><path d="M66-60L60-82L74-66Z" fill={SUN} /><Crepe x={56} y={-62} w={42} h={26} rows={3} from={1} /><path d="M94-50H116Q124-34 112-26H92Z" fill={CREAM} /><circle cx="88" cy="-48" r="5.5" fill={CREAM} /><circle cx="89.5" cy="-48" r="2.8" fill={INK} /><circle cx="114" cy="-40" r="2" fill={INK} /><path d="M102-32Q108-29 114-32" fill="none" stroke={RED} stroke-width="2" />
  </>
);
const Candy = ({ fill }: { fill: string }) => <><path d="M-6 0L-14-6V6ZM6 0L14-6V6Z" fill={fill} /><circle r="7" fill={fill} /><path d="M-5-3Q0 3 5-3" fill="none" stroke={CREAM} stroke-width="2" /></>;

type KidProps = { look: "boy" | "girl"; pose: "hit" | "cheer" };
/** A child at the party; feet at 0,0 and 116 high. */
const Kid = ({ look, pose }: KidProps) => {
  const girl = look === "girl";
  const top = girl ? CREAM : TEAL;
  return (
    <>
      <path d="M-10-3H-1M2-3H11" stroke="#5a3020" stroke-width="6" stroke-linecap="round" />{girl ? <><path d="M-12-54H12L27-7Q0 1-27-7Z" fill={PINK} /><path d="M-24-15Q0-7 24-15M-19-30Q0-23 19-30" fill="none" stroke={YELLOW} stroke-width="4.5" /></> : <path d="M-12-44H12L11-5H2L0-32L-2-5H-11Z" fill={CREAM} />}<path d="M-14-76Q0-82 14-76L13-42H-13Z" fill={top} />{girl ? <path d="M-11-77Q0-60 11-77" fill="none" stroke={RED} stroke-width="5" /> : <path d="M-13-64H13M-13-54H13" stroke={SUN} stroke-width="4" />}
      {pose === "hit" ? <g class="pukul-pinata"><path d="M26-94L62-142" stroke={YELLOW} stroke-width="6" stroke-linecap="round" /><path d="M32-102l7 5M40-112l7 5M48-123l7 5" stroke={PINK} stroke-width="3" /><path d="M-13-73L10-86L26-94M13-73L28-90" fill="none" stroke={top} stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" /><circle cx="28" cy="-96" r="5.4" fill={SKIN} /></g> : <Both><g class="sorak"><path d="M13-73L29-94" stroke={top} stroke-width="9.5" stroke-linecap="round" /><circle cx="32" cy="-98" r="4.8" fill={SKIN} /></g></Both>}
      <g class="angguk-meksiko">{girl && <path d="M-15-92L-26-70L-15-74ZM15-92L26-70L15-74Z" fill={INK} />}<circle cy="-92" r="14" fill={SKIN} /><path d="M-14.5-93C-15-111 15-111 14.5-93Q7-102 0-101T-14.5-93Z" fill={INK} />{girl && <><At x={-15} y={-84} s={0.3}><Dahlia outer={ORANGE} inner={SUN} /></At><At x={15} y={-84} s={0.3}><Dahlia outer={ORANGE} inner={SUN} /></At></>}{pose === "hit" ? <><path d="M-14-96H14V-88H-14Z" fill={RED} /><path d="M-13-92L-26-86L-24-96Z" fill={RED} /><path d="M-4-84Q0-79 4-84" fill="none" stroke="#8e1f2a" stroke-width="2.2" stroke-linecap="round" /></> : <g transform="translate(0 -89)"><Face /></g>}</g>
    </>
  );
};

/** A dancer of Jalisco who spreads her skirt with both hands; feet at 0,0, 170 wide. */
const Dancer = () => (
  <g class="penari-jalisco">
    <path d="M-7-4H-1M2-4H8" stroke={INK} stroke-width="6" stroke-linecap="round" />
    <Both><g class="rok-jalisco"><path d="M0-74H12C38-74 62-90 84-104C96-64 82-22 54-6Q28 2 0 2Z" fill={YELLOW} /><path d="M0-8Q28-8 50-15C74-29 88-66 78-100" fill="none" stroke={PINK} stroke-width="7" /><path d="M0-21Q24-21 42-27C62-39 74-66 67-94" fill="none" stroke={TEAL} stroke-width="6" /><path d="M0-34Q20-34 34-39C50-49 58-68 54-87" fill="none" stroke={PURPLE} stroke-width="5" /><path d="M0-46Q15-46 26-50C37-57 43-68 41-81" fill="none" stroke={RED} stroke-width="4" /><path d="M0-1Q30-1 55-9C82-24 95-66 84-105" fill="none" stroke={CREAM} stroke-width="5" stroke-dasharray="7 3" /><path d="M13-103L42-88L78-103" fill="none" stroke={YELLOW} stroke-width="10" stroke-linecap="round" stroke-linejoin="round" /><circle cx="82" cy="-105" r="5" fill={SKIN} /></g></Both>
    <path d="M-15-106Q0-112 15-106L13-72H-13Z" fill={YELLOW} /><path d="M-15-105Q0-82 15-105L12-94Q0-76-12-94Z" fill={CREAM} /><path d="M-13-73H13" stroke={PINK} stroke-width="6" />
    <g class="angguk-meksiko"><path d="M-15-114C-20-145 20-145 15-114Q0-107-15-114Z" fill={INK} /><rect x="-4" y="-112" width="8" height="8" fill="#b07448" /><circle cy="-119" r="12.5" fill={SKIN} /><path d="M-13-120C-13-137 13-137 13-120Q4-125 0-131Q-4-125-13-120Z" fill={INK} />{([[-15, -129, PINK], [-6, -136, YELLOW], [6, -136, TEAL], [15, -129, PINK]] as const).map(([x, y, fill]) => <At x={x} y={y} s={0.36}><Dahlia outer={fill} inner={CREAM} /></At>)}<g transform="translate(0 -116)"><Face /></g></g>
  </g>
);

/** A boy playing the vihuela; feet at 0,0 and 130 high. */
const Player = () => (
  <>
    <path d="M-12-4H-2M2-4H12" stroke="#5a3020" stroke-width="6" stroke-linecap="round" /><path d="M-13-46H13L13-6H2L0-32L-2-6H-13Z" fill={INK} /><path d={range(4).map((i) => `M-12 ${-38 + i * 9}h.1M12 ${-38 + i * 9}h.1`).join("")} stroke={SILVER} stroke-width="3.6" stroke-linecap="round" /><path d="M-15-78Q0-85 15-78L14-44H-14Z" fill={INK} /><path d="M-6-80L0-60L6-80Z" fill={CREAM} /><path d="M0-76L-10-82V-69ZM0-76L10-82V-69Z" fill={RED} />
    <g transform="translate(-2 -50) rotate(-24)"><path d="M-26 0C-26-15-10-16-4-10C2-16 18-14 18 0S2 16-4 10C-10 16-26 15-26 0Z" fill="#c9762c" stroke="#7a3f14" stroke-width="2" /><circle cx="2" r="5" fill="#5a2a0c" /><path d="M16-3H50V3H16Z" fill="#7a3f14" /><path d="M48-6H60V6H48Z" fill="#5a2a0c" /><path d="M-16-1.6H56M-16 1.6H56" stroke={CREAM} stroke-width=".9" /></g>
    <path d="M14-75L30-58L34-66" fill="none" stroke={INK} stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" /><circle cx="34" cy="-67" r="4.6" fill={SKIN} /><g class="petik"><path d="M-14-75L-23-56L-6-49" fill="none" stroke={INK} stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-3" cy="-48" r="4.6" fill={SKIN} /></g>
    <g class="angguk-meksiko"><circle cy="-95" r="14" fill={SKIN} /><path d="M-14.5-95C-15-112 15-112 14.5-95L12-101H-12Z" fill={INK} /><g transform="translate(0 -95)"><Sombrero fill={MAGENTA} /></g><g transform="translate(0 -91)"><Face /></g></g>
  </>
);
const Note = ({ fill }: { fill: string }) => <><ellipse cx="-5" cy="8" rx="6" ry="4.6" fill={fill} transform="rotate(-20 -5 8)" /><path d="M0.5 7V-14Q10-10 9 0" fill="none" stroke={fill} stroke-width="3" stroke-linecap="round" /></>;

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** A couple between two hummingbirds, children breaking a piñata, or a dancer with a musician. */
export function mexicoProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return <><g transform="translate(-112 262)"><g class="kolibri"><At x={0} y={0} s={1.25}><Colibri /></At></g></g><g transform="translate(112 252) scale(-1 1)"><g class="kolibri step-4"><At x={0} y={0} s={1.25}><Colibri body={GREEN} throat={ORANGE} /></At></g></g><At x={-46} y={488} s={1.2}><Groom /></At><At x={46} y={488} s={1.2}><Bride /></At></>;
  }
  if (!occasion || MERRY.includes(occasion)) {
    return (
      <>
        <g transform="translate(-4 110)"><g class="pinata"><At x={0} y={172} s={0.98}><Burro /></At></g></g>
        {([[-52, 372, PINK], [-20, 386, TEAL], [8, 370, ORANGE], [34, 388, PURPLE], [58, 374, YELLOW], [-36, 398, YELLOW]] as const).map(([x, y, fill], i) => <g transform={`translate(${x} ${y + 60})`}><g class={`permen step-${(i * 3) % 7}`}><Candy fill={fill} /></g></g>)}
        <At x={-112} y={490} s={1.12}><Kid look="boy" pose="hit" /></At><At x={122} y={490} s={1.12}><Kid look="girl" pose="cheer" /></At>
      </>
    );
  }
  return <>{([[52, 316, PINK, 0], [150, 330, YELLOW, 3], [96, 288, TEAL, 6]] as const).map(([x, y, fill, step]) => <g transform={`translate(${x} ${y})`}><g class={`nada-meksiko step-${step}`}><Note fill={fill} /></g></g>)}<At x={-46} y={490} s={1.24}><Dancer /></At><At x={112} y={490} s={1.14}><Player /></At></>;
}

/** Two rows of papel picado on strings. */
export const mexicoValance = (
  <svg viewBox="-1200 0 2400 104" preserveAspectRatio="xMidYMin slice">
    <path d={`M-1200 6${range(6).map(() => "q200 22 400 0").join("")}`} fill="none" stroke={PLUM} stroke-width="3" />
    {range(24).map((i) => { const t = ((i % 4) + 0.5) / 4; return <g transform={`translate(${-1150 + i * 100} ${7 + 44 * t * (1 - t)})`}><g class={`kertas-picado step-${(i * 3) % 8}`}><Flag n={i} /></g></g>; })}
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <path class="sulur-meksiko" pathLength="1" d="M22 34C44 10 58 48 78 30C92 18 104 34 122 26" fill="none" stroke={GREEN} stroke-width="3" stroke-linecap="round" />
      <At x={44} y={24} r={20} s={0.4}><Leaf fill={GREEN} /></At><At x={62} y={38} r={160} s={0.4}><Leaf fill={DARK_GREEN} /></At><At x={84} y={24} s={0.52}><Dahlia outer={YELLOW} inner={ORANGE} /></At><At x={104} y={28} r={150} s={0.32}><Leaf fill={GREEN} /></At><At x={122} y={26} s={0.36}><Dahlia outer={TEAL} inner={AQUA} /></At>
    </Both>
    <At x={0} y={31} s={1.15}><Dahlia /></At>
  </svg>
);

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">{range(10).map((i) => <path d="M0-7C-5-12-4-18 0-21C4-18 5-12 0-7Z" transform={`rotate(${i * 36})`} />)}<circle r="7" /><circle r="3" /></g>
  </svg>
);

/** Sarape: stripes with rows of stepped diamonds. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    {([[0, 6, YELLOW], [6, 6, PINK], [12, 32, PLUM], [44, 6, TEAL], [50, 6, ORANGE]] as const).map(([y, h, fill]) => <rect x="-1200" y={y} width="2400" height={h} fill={fill} />)}
    {range(61).map((i) => <At x={(i - 30) * 40} y={28}><path d="M0-14H5V-9H10V-4H15V4H10V9H5V14H-5V9H-10V4H-15V-4H-10V-9H-5V-14Z" fill={[PINK, YELLOW, AQUA][Math.abs(i) % 3]} /><path d="M0-6L6 0L0 6L-6 0Z" fill={CREAM} /></At>)}
  </svg>
);

/** The agave fields below the volcano. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="96" cy="92" r="46" fill={SUN} /><At x={-60} y={150} s={0.62}><Volcano /></At><At x={330} y={150} s={0.46}><Volcano /></At><At x={-360} y={150} s={0.4}><Volcano /></At><Ridge y={142} height={22} step={420} fill="#5fbf9b" />
    <At x={96} y={150} s={0.36}><Arcade wall={PINK} trim={CREAM} /></At><At x={-330} y={150} s={0.36}><Arcade wall={YELLOW} trim={CREAM} /></At><Ground y={148} fill={ORANGE} />
    {range(30).map((i) => <At x={-435 + i * 30} y={162} s={0.3}><Agave /></At>)}{range(20).map((i) => <At x={-430 + i * 46} y={182} s={0.46}><Agave fill={AQUA} /></At>)}
    <At x={-190} y={172} s={0.62}><Saguaro /></At><At x={250} y={174} s={0.7}><Saguaro /></At><At x={-110} y={176} s={0.52}><Nopal /></At><At x={330} y={178} s={0.6}><Nopal /></At><At x={-300} y={180} s={0.6}><Nopal /></At>
    <path d="M-450 8Q-225 44 0 10Q225 44 450 8" fill="none" stroke={PLUM} stroke-width="2" />{range(18).map((i) => { const t = ((i % 9) + 0.5) / 9; return <g transform={`translate(${-450 + i * 50 + 25} ${9 + 70 * t * (1 - t)}) scale(.44)`}><g class={`kertas-picado step-${(i * 3) % 8}`}><Flag n={i} /></g></g>; })}
  </svg>
);

const Corner = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <><Bloom x={x} y={y} s={1.35 * s} step={0} /><Bloom x={x + 34 * s} y={y + 14 * s} s={0.9 * s} step={1} /></>;

/** The gate of the hacienda; it lies over the photo. */
const gate = {
  name: "mexico-gate",
  box: "0 0 300 400",
  over: (
    <>
      <path d="M16 392V112H42V84H66C82 84 82 56 104 54C124 50 126 20 150 16C174 20 176 50 196 54C218 56 218 84 234 84H258V112H284V392ZM60 354H240V170A90 90 0 0 0 60 170Z" fill={PINK} fill-rule="evenodd" /><path d="M16 392V112H42V84H66C82 84 82 56 104 54C124 50 126 20 150 16C174 20 176 50 196 54C218 56 218 84 234 84H258V112H284V392Z" fill="none" stroke={CREAM} stroke-width="6" stroke-linejoin="round" /><path d="M60 354H240V170A90 90 0 0 0 60 170Z" fill="none" stroke={YELLOW} stroke-width="8" />
      {range(9).map((i) => { const a = (i - 4) * 0.34; return <At x={150 + Math.sin(a) * 106} y={170 - Math.cos(a) * 106} r={(a * 180) / Math.PI} s={0.6}><path d="M0-12L10 0L0 12L-10 0Z" fill={i % 2 ? TEAL : CREAM} /></At>; })}<At x={150} y={42} s={0.62}><Dahlia outer={YELLOW} inner={SUN} /></At>
      {[37, 263].map((x) => range(4).map((i) => <At x={x} y={216 + i * 42} s={0.72}><Dahlia outer={i % 2 ? AQUA : YELLOW} inner={i % 2 ? CREAM : ORANGE} /></At>))}<path d={range(12).map((i) => `M${20 + i * 22} 364l11 10l11-10Z`).join("")} fill={YELLOW} /><Corner x={40} y={366} />
    </>
  ),
};

/** Hojalata: a mirror frame of punched tin with glass stones. */
const tin = {
  name: "mexico-tin",
  box: "0 0 300 380",
  art: (
    <>
      {range(28).map((i) => <path d="M-13-96Q0-112 0-168Q0-112 13-96Z" fill={i % 2 ? TIN : SILVER} transform={`translate(150 ${i > 7 && i < 21 ? 236 : 144}) rotate(${(i * 360) / 28})`} />)}<path d="M20 140L52 128V146ZM20 176L52 164V182ZM20 212L52 200V218ZM280 140L248 128V146ZM280 176L248 164V182ZM280 212L248 200V218Z" fill={TIN} /><rect x="38" y="36" width="224" height="308" rx="14" fill={SILVER} /><rect x="45" y="43" width="210" height="294" rx="10" fill="none" stroke="#7d8896" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round" />
    </>
  ),
  over: (
    <>
      <path d="M66 64H234V316H66Z" fill="none" stroke="#7d8896" stroke-width="7" /><path d="M66 64H234V316H66Z" fill="none" stroke={CREAM} stroke-width="2.4" />{([[52, 50], [150, 50], [248, 50], [52, 330], [248, 330], [52, 190], [248, 190], [150, 330]] as const).map(([x, y], i) => <><circle cx={x} cy={y} r="10" fill={TIN} /><circle cx={x} cy={y} r="7.5" fill={paper(i)} /><circle cx={x - 2} cy={y - 2.4} r="2" fill={CREAM} /></>)}
      <Corner x={218} y={338} s={0.9} />
    </>
  ),
};

/** The sun of painted clay around the photo. */
const sun = {
  name: "mexico-sun",
  box: "-150 -150 300 300",
  art: (
    <>
      {range(16).map((i) => <path d={i % 2 ? "M-15-92Q-4-118 0-140Q4-118 15-92Z" : "M-18-90C-28-114 14-122-6-149C28-134 16-112 18-90Z"} fill={i % 2 ? ORANGE : YELLOW} stroke={RED} stroke-width="2" transform={`rotate(${i * 22.5})`} />)}<circle r="104" fill={RED} /><circle r="99" fill={SUN} />{range(24).map((i) => <circle cy="-92" r="3.6" fill={i % 2 ? TEAL : PINK} transform={`rotate(${i * 15})`} />)}<circle r="85" fill={RED} />
    </>
  ),
  over: <Corner x={62} y={86} s={0.9} />,
};

/** The photo on a sheet of papel picado. */
const sheet = {
  name: "mexico-picado",
  box: "0 0 300 300",
  art: (
    <>
      <path d="M-14 6Q150 20 314 6" fill="none" stroke={PLUM} stroke-width="4" /><path d={`M6 8Q150 20 294 8V278${range(8).map(() => "a18 17 0 0 1-36 0").join("")}Z`} fill={PURPLE} />
      <g fill={CREAM}>{range(9).map((i) => <path d={PETAL} transform={`translate(${30 + i * 30} 31) rotate(${i % 2 ? 60 : -60}) scale(.72)`} />)}{[23, 277].map((x) => range(7).map((i) => <path d={i % 2 ? DIAMOND : PETAL} transform={`translate(${x} ${64 + i * 32}) scale(.9)`} />))}{range(8).map((i) => <path d={DROP} transform={`translate(${24 + i * 36} 276) rotate(180) scale(.86)`} />)}</g><rect x="42" y="46" width="216" height="210" fill={YELLOW} />
    </>
  ),
  over: <Corner x={228} y={254} s={0.95} />,
};

/** Woven sarape with fringes at both ends. */
const sarape = {
  name: "mexico-sarape",
  box: "0 0 300 230",
  art: (
    <>
      <path d={range(20).map((i) => `M6 ${10 + i * 11}H-10M294 ${10 + i * 11}H310`).join("")} stroke={CREAM} stroke-width="4" stroke-linecap="round" /><path d={range(20).map((i) => `M2 ${10 + i * 11}H-8M298 ${10 + i * 11}H308`).join("")} stroke={YELLOW} stroke-width="2" stroke-linecap="round" />
      {([[4, PINK], [12, YELLOW], [18, TEAL], [28, PLUM], [40, ORANGE], [46, CREAM]] as const).map(([x, fill], i, all) => { const w = (all[i + 1]?.[0] ?? 150) - x; return <><rect x={x} y="4" width={w} height="222" fill={fill} /><rect x={300 - x - w} y="4" width={w} height="222" fill={fill} /></>; })}{[34, 266].map((x) => range(9).map((i) => <path d="M0-10L5 0L0 10L-5 0Z" fill={i % 2 ? YELLOW : PINK} transform={`translate(${x} ${17 + i * 24.6})`} />))}
      <path d="M46 4H254V22H46ZM46 208H254V226H46Z" fill={PINK} /><path d={range(13).map((i) => `M${46 + i * 16} 22l8-12l8 12ZM${46 + i * 16} 208l8 12l8-12Z`).join("")} fill={YELLOW} />
    </>
  ),
  over: <Corner x={236} y={200} s={0.86} />,
};

/** Inside of the Mexican theme, as src/views/scenes/body.tsx asks of every theme. */
export const MEXICO_BODY = { heading, seal, band, ending, frames: { arch: gate, portrait: tin, circle: sun, polaroid: sheet, wide: sarape } };
