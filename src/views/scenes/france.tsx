import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, type Sheet } from "./kit";

const VIOLET = "#5b3f95";
const DEEP = "#3a2768";
const LILAC = "#8b63c9";
const MAUVE = "#c3aeea";
const HAZE = "#d8cdee";
const GOLD = "#c99a3c";
const PALE_GOLD = "#e6cc85";
const IVORY = "#fffaf0";
const STONE = "#f3e7d3";
const SHADE = "#dcc9ab";
const ZINC = "#8295b8";
const SLATE = "#62759b";
const ROSE = "#e58aa6";
const BLUSH = "#f7c4d2";
const SAGE = "#4d7352";
const LEAF = "#6f9a62";
const RED = "#c94055";
const INK = "#2c2145";
const SKIN = "#f0c3a0";

/** A sprig of lavender, foot at 0,0 and about 100 high. */
export const Lavender = () => (
  <>
    <path d="M0 0V-52M0-14Q-10-20-14-32M0-22Q10-28 13-40" fill="none" stroke="#5f8a55" stroke-width="3" stroke-linecap="round" />{range(6).map((i) => <><ellipse cx="-4.5" cy={-46 - i * 9} rx="6" ry="5.5" fill={i % 2 ? LILAC : "#a584dd"} /><ellipse cx="4.5" cy={-50 - i * 9} rx="6" ry="5.5" fill={i % 2 ? "#a584dd" : "#7650b5"} /></>)}<ellipse cy="-104" rx="4.5" ry="6" fill="#a584dd" />
  </>
);

/** An old garden rose, radius 20 around 0,0. */
const Rose = ({ fill = ROSE }: { fill?: string }) => <>{range(6).map((i) => <circle cy="-10.5" r="9.5" fill={fill} transform={`rotate(${i * 60})`} />)}<circle r="13" fill={BLUSH} /><path d="M-8 1A8 8 0 1 1 5 6M-4 1A4.4 4.4 0 1 1 3 4M-10 6Q0 14 10 5" fill="none" stroke="#b9557a" stroke-width="1.8" stroke-linecap="round" /></>;
const Bloom = ({ x, y, s = 1, step = 0 }: { x: number; y: number; s?: number; step?: number }) => (
  <At x={x} y={y}><g class={`mawar-paris step-${step % 8}`}>{[-110, 100].map((r) => <At x={0} y={0} r={r} s={0.7 * s}><Leaf fill={r > 0 ? LEAF : SAGE} /></At>)}<g transform={`scale(${s})`}><Rose fill={[ROSE, "#fbe3df", LILAC][step % 3] ?? ROSE} /></g></g></At>
);

/** A silk bow; its knot is at 0,0 and it is about 90 wide. */
const Bow = ({ fill = LILAC }: { fill?: string }) => <><path class="ekor-pita" d="M-4 4C-14 20-26 32-34 46L-22 42L-18 54C-10 38-2 22 2 6ZM4 4C14 20 26 32 34 46L22 42L18 54C10 38 2 22-2 6Z" fill={VIOLET} /><path d="M0 0C-14-20-42-24-46-8C-48 10-20 14 0 0C14-20 42-24 46-8C48 10 20 14 0 0Z" fill={fill} /><path d="M-6-1C-18-10-30-12-38-8M6-1C18-10 30-12 38-8" fill="none" stroke={DEEP} stroke-width="1.8" stroke-linecap="round" /><rect x="-8" y="-8" width="16" height="16" rx="5" fill={VIOLET} /></>;

/** Half the width of the upper tower at a height. */
const slim = (y: number) => 6 + 32 * ((y - 96) / 152) ** 1.35;
const LEVELS = [248, 224, 202, 182, 164, 148, 133, 119, 106, 96] as const;
const lattice = LEVELS.slice(1).map((y, i) => { const below = LEVELS[i] ?? 248; const a = slim(below).toFixed(1); const b = slim(y).toFixed(1); return `M-${a} ${below}L${b} ${y}M${a} ${below}L-${b} ${y}M-${b} ${y}H${b}`; }).join("");
const LEG = "M-106 440C-92 404-78 372-66 342H-32C-42 372-52 406-60 440Z";
const KNEE = "M-62 328C-54 300-48 280-42 262H-16C-20 284-26 306-30 328Z";
/** The tower of Paris in four parts, each of which grows from the one below. */
const Tower = () => (
  <>
    <g class="menara menara-1"><Both><path d={LEG} fill={VIOLET} /><path d="M-96 420L-50 404M-60 420L-84 396M-86 396L-44 380M-52 396L-76 372M-76 372L-37 358M-44 372L-68 348" stroke={MAUVE} stroke-width="3" /><path d="M-112 438H-54V448H-112Z" fill={DEEP} /></Both><path d="M-62 432A62 76 0 0 1 62 432" fill="none" stroke={VIOLET} stroke-width="10" /><path d="M-62 432A62 76 0 0 1 62 432" fill="none" stroke={PALE_GOLD} stroke-width="3" stroke-dasharray="3 5" /></g>
    <g class="menara menara-2"><path d="M-78 328H78V342H-78Z" fill={DEEP} /><path d="M-74 335H74" stroke={PALE_GOLD} stroke-width="4" stroke-dasharray="5 4" /><Both><path d={KNEE} fill={VIOLET} /><path d="M-58 318L-24 300M-32 318L-52 292M-52 296L-20 280M-26 296L-45 270" stroke={MAUVE} stroke-width="2.6" /></Both></g>
    <g class="menara menara-3"><path d="M-48 248H48V262H-48Z" fill={DEEP} /><path d="M-44 255H44" stroke={PALE_GOLD} stroke-width="4" stroke-dasharray="5 4" /><path d={`M-38 248${LEVELS.slice(1).map((y) => `L-${slim(y).toFixed(1)} ${y}`).join("")}H6${[...LEVELS].reverse().map((y) => `L${slim(y).toFixed(1)} ${y}`).join("")}H15C8 226-8 226-15 248Z`} fill={VIOLET} /><path d={lattice} fill="none" stroke={MAUVE} stroke-width="1.9" /></g>
    <g class="menara menara-4"><path d="M-13 86H13V97H-13Z" fill={DEEP} /><path d="M-8 86V78C-8 68 8 68 8 78V86Z" fill={VIOLET} /><path d="M0 72V46" stroke={DEEP} stroke-width="3.4" stroke-linecap="round" /><circle cy="46" r="3.4" fill={GOLD} /></g>
    <g class="nyala-menara">{([[-82, 392, 1], [70, 366, 3], [-46, 300, 5], [40, 284, 2], [-24, 226, 6], [22, 206, 4], [-13, 170, 0], [10, 140, 7], [0, 112, 3], [0, 58, 1]] as const).map(([x, y, step], i) => <At x={x} y={y}><g class={`kilau-paris step-${step}`}><path d="M0-11L2.4-2.4L11 0L2.4 2.4L0 11L-2.4 2.4L-11 0L-2.4-2.4Z" fill={i % 2 ? IVORY : "#ffe9a8"} /></g></At>)}</g>
  </>
);

/** Solid outline of the tower, 44 wide and 92 high, for a seal or a stamp; foot at 0,0. */
const Icon = ({ fill }: { fill: string }) => <path d="M-1.5-92H1.5V-84H4V-78C6-60 9-48 13-38H17V-32H14C16-20 20-10 25 0H12C10-14 5-20 0-20S-10-14-12 0H-25C-20-10-16-20-14-32H-17V-38H-13C-9-48-6-60-4-78V-84H-1.5Z" fill={fill} />;

/** A balloon of paper and silk, as the Montgolfier brothers flew; 92 wide around 0,0. */
const Balloon = ({ fill = VIOLET }: { fill?: string }) => (
  <>
    <path d="M-46-6C-46-70 46-70 46-6C46 26 18 46 12 62H-12C-18 46-46 26-46-6Z" fill={fill} /><path d="M-20-48C-34-26-30 24-7 62H-12C-18 46-46 26-46-6C-46-26-36-40-20-48ZM20-48C34-26 30 24 7 62H12C18 46 46 26 46-6C46-26 36-40 20-48ZM-8-54H8C16-18 14 28 4 62H-4C-14 28-16-18-8-54Z" fill={PALE_GOLD} /><path d="M-46-8Q0 10 46-8L44 6Q0 24-44 6Z" fill={IVORY} /><path d={range(7).map((i) => `M${-39 + i * 13} ${[2, 7, 10, 11, 10, 7, 2][i]}l4 4l-4 4l-4-4Z`).join("")} fill={ROSE} /><path d="M-45-2C-38 14-24 14-15 6M45-2C38 14 24 14 15 6" fill="none" stroke={GOLD} stroke-width="2" />
    <path d="M-11 62L-9 82M11 62L9 82M0 62V82" stroke={GOLD} stroke-width="2" /><path d="M-12 80H12L9 96H-9Z" fill="#a5703f" /><path d="M-13 80H13" stroke={PALE_GOLD} stroke-width="3" />
  </>
);

/** A tall window with a small iron rail; foot at 0,0. */
const Casement = ({ lit }: { lit: boolean }) => <><path d="M-11 0V-36H11V0Z" fill={IVORY} /><path d="M-8 0V-33H8V0Z" fill={lit ? "#ffe3a1" : SLATE} /><path d="M0-33V0M-8-18H8" stroke={IVORY} stroke-width="1.8" /><path d="M-13-10H13V0H-13ZM-8-10V0M-3-10V0M3-10V0M8-10V0" fill="none" stroke={INK} stroke-width="1.6" /><path d="M-14-37H14V-41H-14Z" fill={SHADE} /></>;
/** A Parisian block with a café below and zinc on top; foot at 0,0, 176 wide. */
const Block = ({ floors, awning, step }: { floors: number; awning: string; step: number }) => {
  const top = -62 - floors * 52;
  return (
    <>
      <path d={`M0 0V${top}H176V0Z`} fill={STONE} /><path d={`M8 ${top}L22 ${top - 46}Q88 ${top - 60} 154 ${top - 46}L168 ${top}Z`} fill={ZINC} /><path d={`M34 ${top - 48}v-20h14v18M126 ${top - 50}v-20h14v22`} fill={SHADE} /><path d={`M36 ${top - 68}v-8h4v8M42 ${top - 68}v-8h4v8M128 ${top - 70}v-8h4v8M134 ${top - 70}v-8h4v8`} fill={RED} />
      {[44, 88, 132].map((x) => <><path d={`M${x - 11} ${top - 2}V${top - 28}Q${x} ${top - 40} ${x + 11} ${top - 28}V${top - 2}Z`} fill={IVORY} /><path d={`M${x - 7} ${top - 2}V${top - 25}Q${x} ${top - 33} ${x + 7} ${top - 25}V${top - 2}Z`} fill={SLATE} /></>)}
      {range(floors).map((f) => <><path d={`M-4 ${top + f * 52}H180V${top + f * 52 + 6}H-4Z`} fill={SHADE} />{[26, 67, 109, 150].map((x, c) => <At x={x} y={top + 50 + f * 52}><Casement lit={(f * 3 + c + step) % 4 === 0} /></At>)}</>)}
      <path d="M-4-64H180V-56H-4Z" fill={SHADE} /><path d="M8-52H168V0H8Z" fill={awning} /><path d="M18-36H66V-6H18ZM110-36H158V-6H110Z" fill="#ffe3a1" /><path d="M42-36V-6M134-36V-6" stroke={awning} stroke-width="3" /><path d="M76-38H100V0H76Z" fill={INK} /><path d="M80-34H96V-14H80Z" fill="#ffe3a1" />
      {range(10).map((i) => <path d={`M${8 + i * 16}-54h16v16a8 7 0 0 1-16 0Z`} fill={i % 2 ? IVORY : awning} />)}<path d="M8-54H168" stroke={DEEP} stroke-width="2" />
    </>
  );
};

/** A plane tree of the boulevards; foot at 0,0. */
const Tree = ({ fill = LEAF }: { fill?: string }) => <><path d="M-4 0L-3-60H3L4 0Z" fill="#8a6a55" /><path d="M-30-72C-46-96-28-124-6-122C10-140 40-124 36-100C48-80 30-60 10-64C-4-54-24-58-30-72Z" fill={fill} /><path d="M-14-84C-20-96-8-106 2-102M8-80C16-80 24-88 22-96" fill="none" stroke="#9cc08c" stroke-width="3" stroke-linecap="round" /></>;
/** A street lamp; foot at 0,0 and 150 high. */
const Lamp = ({ step }: { step: number }) => <><path d="M-12 0H12L7-12H-7Z" fill={INK} /><path d="M0-10V-108" stroke={INK} stroke-width="6" /><path d="M-10-34H10M-16-100Q0-88 16-100M-7-62H7" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" /><circle cy="-122" r="24" fill="#ffe9a8" opacity=".3" class={`kilau-paris step-${step}`} /><path d="M-9-108H9L13-134H-13Z" fill="#ffe9a8" /><path d="M-9-108H9L13-134H-13ZM0-108V-134" fill="none" stroke={INK} stroke-width="2.4" /><path d="M-16-134H16L6-146H-6Z" fill={INK} /><circle cy="-149" r="3" fill={GOLD} /></>;

/** France: the tower of Paris grows storey by storey while balloons fill and rise. */
export const france: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <circle cx="96" cy="150" r="58" fill="#fff3cf" /><circle cx="96" cy="150" r="78" fill="#fff3cf" opacity=".4" />
        {([[-170, 214], [250, 112], [-420, 150], [560, 190], [-760, 120], [900, 150], [-1180, 180], [1300, 120]] as const).map(([x, y], i) => <g transform={`translate(${x} ${y})`}><g class={`awan-paris step-${i % 8}`}><path d="M-44 0C-52-18-30-28-20-20C-14-38 14-38 18-20C32-28 50-16 42 0Z" fill={IVORY} opacity=".85" /></g></g>)}
      </>
    ),
  },
  { depth: 1, art: <>{([[-166, 150, 1.02, VIOLET, 0], [176, 222, 0.62, ROSE, 3], [-372, 96, 0.7, ROSE, 5], [398, 104, 0.95, SAGE, 2], [-700, 150, 1, SAGE, 4], [742, 170, 0.8, VIOLET, 6], [-1080, 110, 0.9, VIOLET, 1], [1100, 110, 1, ROSE, 3]] as const).map(([x, y, s, fill, step]) => <g transform={`translate(${x} ${y})`}><g class={`balon-udara step-${step}`}><g class={`apung step-${step}`}><g transform={`scale(${s})`}><Balloon fill={fill} /></g></g></g></g>)}</> },
  { depth: 2, art: <><Ground y={432} fill={HAZE} /><Both>{range(10).map((i) => <At x={142 + i * 196} y={440}><Block floors={[2, 3, 2, 4][i % 4] ?? 3} awning={[RED, SAGE, VIOLET, SLATE][i % 4] ?? RED} step={i} /></At>)}</Both></> },
  { depth: 3, art: <><Ground y={440} fill="#efe6d6" /><Tower /><Both>{range(10).map((i) => <At x={236 + i * 196} y={450} s={i % 2 ? 0.9 : 1.02}><Tree fill={i % 2 ? SAGE : LEAF} /></At>)}</Both></> },
  { depth: 4, art: <><Ground y={456} fill="#e4d6bd" /><path d="M-2100 456H2100V464H-2100Z" fill={LEAF} /><Both>{range(14).map((i) => <path d={`M${128 + i * 150} 482C${150 + i * 150} 462 ${182 + i * 150} 470 ${176 + i * 150} 484C${172 + i * 150} 494 ${156 + i * 150} 490 ${160 + i * 150} 482M${186 + i * 150} 486C${206 + i * 150} 500 ${246 + i * 150} 494 ${240 + i * 150} 478C${234 + i * 150} 468 ${218 + i * 150} 474 ${224 + i * 150} 482`} fill="none" stroke={SAGE} stroke-width="6" stroke-linecap="round" />)}{range(7).map((i) => <At x={186 + i * 290} y={480} s={1.1}><Lamp step={i} /></At>)}</Both></> },
  { depth: 5, art: <Both>{range(50).map((i) => <g transform={`translate(${172 + i * 38} ${532 + (i % 4) * 5}) rotate(${(i % 5) * 4 - 8}) scale(${0.84 + (i % 3) * 0.16})`}><g class={`ayun-lavender step-${i % 8}`}><Lavender /></g></g>)}{range(9).map((i) => <Bloom x={238 + i * 216} y={506} s={1.15} step={i} />)}</Both> },
];

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke="#a8364e" stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill={ROSE} opacity=".7" /><circle cx="8.5" cy="2.5" r="2.3" fill={ROSE} opacity=".7" /></>;

/** In a morning coat with lavender in the buttonhole; feet at 0,0 and 142 high. */
const Groom = () => (
  <>
    <path d="M-15-5H-2V2H-19ZM2-5H15L19 2H2Z" fill={INK} /><path d="M-15-62H15L15-4H3L0-48L-3-4H-15Z" fill="#6f6791" /><path d="M-17-106Q0-114 17-106L15-58H-15Z" fill={IVORY} /><path d="M-11-94L0-74L11-94L13-60H-13Z" fill={MAUVE} /><path d="M-7-108L-19-104C-26-80-28-56-30-28L-16-34L-6-74ZM7-108L19-104C26-80 28-56 30-28L16-34L6-74Z" fill={DEEP} /><path d="M0-104L-6-100L0-78L6-100Z" fill={VIOLET} /><At x={12} y={-86} s={0.16}><Lavender /></At>
    <path d="M-17-99L-30-74L-20-56M17-99L30-74L18-58" fill="none" stroke={DEEP} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-19" cy="-52" r="5" fill={SKIN} /><circle cx="15" cy="-55" r="5" fill={SKIN} />
    <g class="angguk-paris"><rect x="-5" y="-114" width="10" height="9" fill="#dba67f" /><circle cy="-123" r="13.5" fill={SKIN} /><path d="M-14.5-122C-19-143 14-148 15-128C16-124 15-122 14-119C12-129 4-132-4-131C-10-131-13-128-14.5-122Z" fill="#5a3b2a" /><g transform="translate(0 -120)"><Face /></g></g>
  </>
);

/** In ivory silk with a long veil and an armful of lavender; feet at 0,0 and 142 high. */
const Bride = () => (
  <>
    <path d="M-15-130C-40-100-56-50-64-3H64C56-50 40-100 15-130Z" fill="#fff" opacity=".72" /><path d="M-13-74H13C24-54 42-28 52-4Q0 4-52-4C-42-28-24-54-13-74Z" fill={IVORY} /><path d="M-6-70C-10-44-20-20-30-6M6-70C10-44 20-20 30-6M0-70V-6" fill="none" stroke={HAZE} stroke-width="2.4" /><path d="M-51-7Q0 1 51-7" fill="none" stroke={PALE_GOLD} stroke-width="3" /><path d="M-14-98Q0-88 14-98L13-70H-13Z" fill={IVORY} /><path d="M-16-103Q0-110 16-103L14-96Q0-86-14-96Z" fill="#fff" /><path d="M-13-72H13" stroke={PALE_GOLD} stroke-width="4" />
    <path d="M-15-100L-30-70L-10-58M15-100L30-70L10-58" fill="none" stroke={HAZE} stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M-15-100L-30-70L-10-58M15-100L30-70L10-58" fill="none" stroke={IVORY} stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M-10-57H10" stroke={SKIN} stroke-width="8.5" stroke-linecap="round" />{[-32, -16, 0, 16, 32].map((r) => <g transform={`translate(0 -52) rotate(${r}) scale(.36)`}><Lavender /></g>)}<At x={-6} y={-60} s={0.34}><Rose /></At><At x={7} y={-61} s={0.34}><Rose fill="#fbe3df" /></At><At x={0} y={-52} s={0.22}><Bow /></At>
    <g class="angguk-paris"><rect x="-4" y="-112" width="8" height="9" fill="#dba67f" /><circle cy="-133" r="7" fill="#8a5a35" /><circle cy="-120" r="12.5" fill={SKIN} /><path d="M-13-119C-14-138 14-138 13-119Q10-129 0-130Q-10-129-13-119Z" fill="#8a5a35" />{[-9, -3, 3, 9].map((x) => <circle cx={x} cy={-131 + Math.abs(x) * 0.3} r="2.8" fill={x % 2 && Math.abs(x) > 5 ? LILAC : BLUSH} />)}<circle cx="-12.5" cy="-114" r="1.9" fill={PALE_GOLD} /><circle cx="12.5" cy="-114" r="1.9" fill={PALE_GOLD} /><g transform="translate(0 -117)"><Face /></g></g>
  </>
);

/** An iron rose arch behind the couple; it draws itself. */
const Arbour = () => (
  <>
    <Both><g fill="none" stroke={INK} stroke-linecap="round"><path class="tonnelle" pathLength="1" d="M-112 484V322A112 112 0 0 1 0 210" stroke-width="6" /><path class="tonnelle" pathLength="1" d="M-92 484V322A92 92 0 0 1 0 230" stroke-width="4" /><path class="tonnelle" pathLength="1" d="M-102 470C-92 456-112 448-102 434S-92 412-102 398S-112 376-102 362S-92 340-102 324C-98 300-84 286-86 268C-68 262-62 240-40 236C-28 226-14 224 0 220" stroke-width="2.6" /></g>
      <Bloom x={-104} y={330} s={0.9} step={2} /><Bloom x={-92} y={278} s={1.1} step={3} /><Bloom x={-58} y={236} s={1} step={4} /><Bloom x={-106} y={392} s={0.74} step={1} /><Bloom x={-100} y={446} s={0.86} step={0} /></Both>
    <Bloom x={-20} y={216} s={1} step={5} /><Bloom x={20} y={216} s={1} step={6} /><g transform="translate(0 222)"><g class="mawar-paris step-7"><At x={0} y={0} s={0.62}><Bow /></At></g></g>
  </>
);

/** A child; feet at 0,0 and 116 high. */
const Head = ({ girl = false, beret }: { girl?: boolean; beret: string }) => <>{girl && <path d="M-14-6C-20 6-18 14-12 16L-9 0ZM14-6C20 6 18 14 12 16L9 0Z" fill="#a8683a" />}<circle r="13.5" fill={SKIN} /><path d="M-14-1C-14-18 14-18 14-1Q8-9 0-8T-14-1Z" fill={girl ? "#a8683a" : "#4a3040"} /><path d="M-17-9C-20-24 10-28 18-16C22-8 8-6 0-7S-14-4-17-9Z" fill={beret} /><path d="M1-22L3-28" stroke={beret} stroke-width="3" stroke-linecap="round" /><g transform="translate(0 3)"><Face /></g></>;

/** A wooden horse, looking right; the pole goes through 0,0. */
const Horse = ({ coat, saddle }: { coat: string; saddle: string }) => (
  <>
    <path d="M-30-2C-40 2-42 16-38 26C-32 20-30 10-26 6Z" fill={saddle} /><path d="M-26 8L-34 24L-24 32M-16 10L-12 28L-22 36M16 8L32 14L30 28M10 10L20 26L10 34" fill="none" stroke={coat} stroke-width="7" stroke-linecap="round" stroke-linejoin="round" /><path d="M-30 4C-34-14-10-14 6-12C14-18 18-30 26-36L30-44L35-37C44-34 50-24 50-18C46-12 40-14 36-18C32-12 30 0 22 10C8 18-24 18-30 4Z" fill={coat} /><path d="M26-38C16-34 10-22 6-12C14-12 20-18 22-24L18-22C22-28 26-32 28-34Z" fill={saddle} /><path d="M-14-13Q0-8 10-13L6 6Q-4 10-12 4Z" fill={saddle} /><path d="M-14-4Q-2 1 8-4" fill="none" stroke={PALE_GOLD} stroke-width="2.4" /><circle cx="37" cy="-28" r="2" fill={INK} /><path d="M31-22L44-19M31-22L22-8" stroke={PALE_GOLD} stroke-width="2" />
  </>
);
const Jockey = ({ coat, beret, girl = false }: { coat: string; beret: string; girl?: boolean }) => <><path d="M-4-14L6 6" stroke={INK} stroke-width="8" stroke-linecap="round" /><path d="M-12-12Q-10-40 0-42Q12-40 9-12Z" fill={coat} /><path d="M4-34L12-24" stroke={coat} stroke-width="7.5" stroke-linecap="round" /><circle cx="13" cy="-21" r="4" fill={SKIN} /><g transform="translate(0 -52) scale(.94)"><Head girl={girl} beret={beret} /></g></>;

/** A merry-go-round; foot at 0,0, 268 wide and about 250 high. */
const Carousel = () => (
  <>
    <path d="M-118-26V-160H118V-26Z" fill={DEEP} opacity=".86" /><path d="M-30-22V-158H30V-22Z" fill={MAUVE} /><path d="M-22-34H22V-140H-22Z" fill={IVORY} /><path d="M-22-34H22V-140H-22Z" fill="none" stroke={GOLD} stroke-width="4" /><At x={0} y={-60} s={0.72}><Icon fill={MAUVE} /></At>
    {([[-88, -64, IVORY, ROSE, 0, null], [88, -64, IVORY, SAGE, 3, null], [-46, -48, "#f3d9b8", VIOLET, 4, "boy"], [46, -48, IVORY, LILAC, 1, "girl"]] as const).map(([x, y, coat, saddle, step, kid]) => <><path d={`M${x}-26V-160`} stroke={PALE_GOLD} stroke-width="4" /><g transform={`translate(${x} ${y})`}><g class={`kuda-putar step-${step}`}><g transform={`scale(${kid ? 0.98 : 0.74})`}><Horse coat={coat} saddle={saddle} />{kid && <Jockey coat={kid === "boy" ? SAGE : ROSE} beret={kid === "boy" ? RED : VIOLET} girl={kid === "girl"} />}</g></g></g></>)}
    <path d="M-134-160Q-60-196 0-246Q60-196 134-160Z" fill={IVORY} />{[-1, 1].map((side) => <path d={`M0-246Q${side * 26}-196 ${side * 45}-160H${side * 15}Q${side * 8}-200 0-246ZM0-246Q${side * 54}-198 ${side * 105}-160H${side * 75}Q${side * 40}-200 0-246Z`} fill={side > 0 ? LILAC : VIOLET} />)}
    {range(9).map((i) => <path d={`M${-135 + i * 30}-162h30v12a15 12 0 0 1-30 0Z`} fill={i % 2 ? LILAC : PALE_GOLD} />)}<path d="M-136-162H136" stroke={GOLD} stroke-width="5" />{range(10).map((i) => <circle cx={-135 + i * 30} cy="-146" r="4" fill="#fff3c4" class={`kilau-paris step-${i % 8}`} />)}<path d="M0-246V-266" stroke={GOLD} stroke-width="4" /><g transform="translate(0 -264)"><path class="panji" d="M0 0Q12-8 22-2T42-4V12Q32 18 22 13T0 14Z" fill={RED} /></g>
    <path d="M-130-26H130V-14H-130Z" fill={PALE_GOLD} /><path d="M-138-14H138V2H-138Z" fill={VIOLET} />{range(13).map((i) => <circle cx={-120 + i * 20} cy="-6" r="3.6" fill={i % 2 ? PALE_GOLD : BLUSH} />)}
  </>
);

const Wheel = () => <><circle r="27" fill="none" stroke={INK} stroke-width="5" /><g class="roda-sepeda"><path d={range(6).map((i) => { const a = (i * Math.PI) / 6; const x = (Math.cos(a) * 25).toFixed(1); const y = (Math.sin(a) * 25).toFixed(1); return `M${x} ${y}L${-Number(x)} ${-Number(y)}`; }).join("")} stroke={ZINC} stroke-width="1.4" /></g><circle r="4" fill={INK} /></>;
/** A girl on a bicycle with lavender and bread in the basket; wheels stand on y = 0. */
const Cyclist = () => (
  <g class="kayuh">
    <path d="M-14-64L4-36" stroke={SKIN} stroke-width="8" stroke-linecap="round" /><g transform="translate(-54 -29)"><Wheel /></g><g transform="translate(56 -29)"><Wheel /></g>
    <path d="M-54-29L-28-62L38-66L4-28ZM-28-62L4-28M-54-29H4M56-29L38-76" fill="none" stroke={ROSE} stroke-width="5.5" stroke-linejoin="round" /><path d="M-30-62L-34-74M-46-76H-22" stroke={INK} stroke-width="5" stroke-linecap="round" /><path d="M38-76L24-82" stroke={INK} stroke-width="4.5" stroke-linecap="round" /><g transform="translate(4 -28)"><g class="roda-sepeda"><path d="M0 0L9 13M0 0L-9-13" stroke={INK} stroke-width="4" /></g></g>
    <path d="M-20-76L8-54L12-18" fill="none" stroke={SKIN} stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M7-16H22" stroke={RED} stroke-width="7" stroke-linecap="round" /><path d="M-36-80C-34-92-16-94-10-86L6-66Q-4-52-16-58L-40-68Z" fill={VIOLET} /><path d="M-32-84C-30-112-16-122-6-120C6-116 0-96-10-82Z" fill={IVORY} /><path d="M-30-94L-7-88M-27-103L-2-97M-22-111L1-106" stroke={SLATE} stroke-width="3.4" /><path d="M-8-112L10-94L24-84" fill="none" stroke={IVORY} stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" /><circle cx="25" cy="-83" r="4.6" fill={SKIN} />
    <g transform="translate(-6 -134)"><Head girl beret={RED} /></g><path d="M-16-124Q-26-112-40-118L-34-110L-42-104Q-24-104-12-118Z" fill={ROSE} class="syal" />
    {[-22, -8, 8, 20].map((r) => <g transform={`translate(58 -78) rotate(${r}) scale(.46)`}><Lavender /></g>)}<path d="M66-78L78-112" stroke="#d99a4e" stroke-width="9" stroke-linecap="round" /><path d="M68-90l7 2M71-99l7 2" stroke={IVORY} stroke-width="2" /><path d="M40-80H78L72-56H46Z" fill="#c08a52" /><path d="M42-72H76M44-64H74M52-80L54-56M66-80L64-56" stroke="#8a5a2f" stroke-width="1.8" />
  </g>
);
/** A boy with a paper windmill; feet at 0,0. */
const WindmillBoy = () => (
  <>
    <path d="M-10-3H-1M2-3H11" stroke={INK} stroke-width="6" stroke-linecap="round" /><path d="M-12-46H12L11-22H2L0-32L-2-22H-11Z" fill={SLATE} /><path d="M-7-24V-6M7-24V-6" stroke={SKIN} stroke-width="7" /><path d="M-14-76Q0-82 14-76L13-42H-13Z" fill={IVORY} /><path d="M-13-68H13M-13-59H13M-13-50H13" stroke={RED} stroke-width="3.4" /><path d="M-9-78L0-68L9-78Z" fill={RED} /><path d="M-13-73L-24-52" stroke={IVORY} stroke-width="9.5" stroke-linecap="round" /><circle cx="-25" cy="-48" r="4.6" fill={SKIN} /><path d="M34-78V-128" stroke={GOLD} stroke-width="3" stroke-linecap="round" /><path d="M13-73L30-80" stroke={IVORY} stroke-width="9.5" stroke-linecap="round" /><circle cx="34" cy="-82" r="4.6" fill={SKIN} />
    <g transform="translate(34 -128)"><g class="kincir">{range(4).map((i) => <path d="M0 0L0-22L16-14Z" fill={[ROSE, PALE_GOLD, LILAC, SAGE][i]} transform={`rotate(${i * 90})`} />)}</g><circle r="3" fill={IVORY} /></g><g class="angguk-paris"><g transform="translate(0 -92)"><Head beret={VIOLET} /></g></g>
  </>
);
const Pigeon = ({ step }: { step: number }) => <><path d="M-4 0V-6M3 0V-6" stroke={ROSE} stroke-width="2" /><g class={`merpati-paris step-${step}`}><path d="M-24-12C-14-10-12-22 0-22C6-22 8-32 15-31C22-30 22-22 18-18C14-6 4-3-6-5C-14-6-20-8-24-12Z" fill={ZINC} /><path d="M-14-11C-8-20 4-20 8-14C2-8-8-7-14-11Z" fill={MAUVE} /><path d="M21-26L27-23L20-22Z" fill={GOLD} /><circle cx="17" cy="-27" r="1.5" fill={INK} /></g></>;

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** A couple under a rose arch, a merry-go-round, or a girl on her bicycle. */
export function franceProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><Arbour /><At x={-43} y={488} s={1.2}><Groom /></At><At x={46} y={488} s={1.2}><Bride /></At></>;
  if (!occasion || MERRY.includes(occasion)) return <At x={0} y={494} s={1.02}><Carousel /></At>;
  return <><At x={-46} y={492} s={1.18}><Cyclist /></At><At x={102} y={490} s={1.12}><WindmillBoy /></At><At x={48} y={500} s={0.86}><Pigeon step={1} /></At><g transform="translate(158 502) scale(-.8 .8)"><Pigeon step={5} /></g></>;
}

/** The striped awning of a café with a string of lights. */
export const franceValance = (
  <svg viewBox="-1200 0 2400 104" preserveAspectRatio="xMidYMin slice">
    <path d={`M-1200 50${range(15).map(() => "q80 34 160 0").join("")}`} fill="none" stroke={INK} stroke-width="2" />{range(60).map((i) => { const t = ((i % 4) + 0.5) / 4; return <g transform={`translate(${-1180 + i * 40} ${(50 + 68 * t * (1 - t)).toFixed(1)})`}><path d="M-3 0H3V5H-3Z" fill={INK} /><circle cy="10" r="6.4" fill="#ffd978" /><circle cy="10" r="11" fill="#ffe9a8" opacity=".45" class={`kilau-paris step-${(i * 3) % 8}`} /></g>; })}
    <g class="tenda-kafe">{range(60).map((i) => <path d={`M${-1200 + i * 40} 0h40v40a20 14 0 0 1-40 0Z`} fill={i % 2 ? IVORY : VIOLET} />)}<path d="M-1200 38H1200" stroke={DEEP} stroke-width="2" opacity=".35" /><path d={range(60).map((i) => `M${-1200 + i * 40} 40a20 14 0 0 0 40 0`).join("")} fill="none" stroke={GOLD} stroke-width="3" /></g>
  </svg>
);

const Sprig = ({ r }: { r: number }) => <g transform={`rotate(${r}) scale(.42)`}><Lavender /></g>;
const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <g fill="none" stroke={GOLD} stroke-width="2.6" stroke-linecap="round"><path class="sulur-paris" pathLength="1" d="M26 30C48 4 78 16 74 32C71 44 56 40 60 30" /><path class="sulur-paris" pathLength="1" d="M72 38C88 54 116 44 112 28C109 18 96 22 100 31" /></g>
      <At x={28} y={34} s={1}><Sprig r={74} /></At><At x={32} y={40} s={0.8}><Sprig r={98} /></At>
    </Both>
    <At x={0} y={24} s={0.66}><Bow /></At>
  </svg>
);

const seal = (
  <svg viewBox="-56 -56 112 112">
    <At x={0} y={44} s={0.96}><Icon fill="currentColor" /></At><Both><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M12 48C36 40 48 18 42-8" /><path d="M30 38Q42 40 50 32M42 20Q52 18 54 8M44 2Q52-4 50-14M36 28Q34 18 40 10" /></g></Both>
  </svg>
);

/** Wrought iron, as along the balconies. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={PALE_GOLD} /><path d="M-1200 4H1200M-1200 52H1200" stroke={DEEP} stroke-width="6" />
    {range(41).map((i) => <At x={(i - 20) * 60} y={28}><path d="M-30-22V22" stroke={DEEP} stroke-width="4" /><g fill="none" stroke={DEEP} stroke-width="3.4" stroke-linecap="round"><path d="M0-20C-24-20-24 0-10-2C-2-4-6-14-12-10M0-20C24-20 24 0 10-2C2-4 6-14 12-10M0 20C-24 20-24 0-10 2C-2 4-6 14-12 10M0 20C24 20 24 0 10 2C2 4 6 14 12 10" /></g><circle r="4.4" fill={VIOLET} /></At>)}
  </svg>
);

/** The river under its bridge, with the roofs behind. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="70" cy="56" r="32" fill="#fff3cf" /><At x={0} y={-62} s={0.46}><Tower /></At><g transform="translate(-112 52) scale(.5)"><g class="apung step-2"><Balloon /></g></g><g transform="translate(150 34) scale(.36)"><g class="apung step-5"><Balloon fill={ROSE} /></g></g>
    {[-440, -352, -264, -176, 90, 178, 266, 354].map((x, i) => <At x={x} y={142} s={0.48}><Block floors={[3, 2, 3, 2][i % 4] ?? 2} awning={[RED, SAGE, VIOLET, SLATE][i % 4] ?? RED} step={i} /></At>)}{[-70, 62, -92, 84].map((x, i) => <At x={x} y={142} s={0.46}><Tree fill={i % 2 ? SAGE : LEAF} /></At>)}
    <path d="M-1000 140H1000V156H-1000Z" fill={STONE} /><path d="M-1000 140H1000" stroke={SHADE} stroke-width="4" /><path d={`M-600 156${range(10).map(() => "h14a46 30 0 0 1 92 0h14").join("")}V192H-600Z`} fill={ZINC} /><path d={range(26).map((i) => `M${-600 + i * 46} ${176 + (i % 3) * 5}q8-5 16 0t16 0`).join("")} fill="none" stroke={HAZE} stroke-width="2.4" stroke-linecap="round" />
    <Both>{range(8).map((i) => <g transform={`translate(${262 + i * 26} 196) rotate(${(i % 5) * 4 - 8}) scale(.6)`}><g class={`ayun-lavender step-${i}`}><Lavender /></g></g>)}</Both>
  </svg>
);

const Corner = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <><g transform={`translate(${x} ${y}) scale(${s})`}>{[-34, -12, 58].map((r) => <Sprig r={r} />)}</g><Bloom x={x} y={y} s={1.15 * s} step={3} /><Bloom x={x + 28 * s} y={y + 12 * s} s={0.85 * s} step={1} /></>;

/** An entrance of the métro in Art Nouveau iron; it lies over the photo. */
const metro = {
  name: "paris-metro",
  box: "0 0 300 400",
  over: (
    <>
      <path d="M22 392V152C22 66 86 20 150 20S278 66 278 152V392H236V376H64V392ZM60 360H240V160C240 100 200 62 150 62S60 100 60 160Z" fill={SAGE} fill-rule="evenodd" /><path d="M60 360H240V160C240 100 200 62 150 62S60 100 60 160Z" fill="none" stroke={PALE_GOLD} stroke-width="6" />
      <g transform="translate(150 0)"><Both><g fill="none" stroke="#8fb98a" stroke-width="4.4" stroke-linecap="round"><path d="M110 388C96 330 124 290 108 240C98 206 112 180 104 150C94 104 60 60 14 42" /><path d="M116 268C124 250 116 236 106 244M104 196C94 184 92 168 104 164M92 108C104 100 114 106 110 118M56 62C62 48 78 50 76 64M106 330C94 322 94 304 106 306" /></g><path d="M118 112C132 96 138 70 122 46" fill="none" stroke={SAGE} stroke-width="8" stroke-linecap="round" /><path d="M122 54C104 50 104 20 118 6C134 18 138 46 122 54Z" fill="#f2a24a" /><path d="M120 48C112 40 112 24 118 14" fill="none" stroke="#ffe0a0" stroke-width="3.4" stroke-linecap="round" /></Both><path d="M-34 14H34Q42 26 34 40H-34Q-42 26-34 14Z" fill={PALE_GOLD} stroke={SAGE} stroke-width="4" /><At x={0} y={24} s={0.34}><Bow /></At></g>
      <Corner x={40} y={366} />
    </>
  ),
};

/** Carved and gilded wood with a ribbon on top. */
const gilt = {
  name: "paris-gilt",
  box: "0 0 300 380",
  over: (
    <>
      <path d="M34 34Q150 22 266 34Q278 190 266 346Q150 358 34 346Q22 190 34 34ZM62 312H238V68H62Z" fill={GOLD} fill-rule="evenodd" /><path d="M42 42Q150 32 258 42Q268 190 258 338Q150 348 42 338Q32 190 42 42Z" fill="none" stroke={PALE_GOLD} stroke-width="4" /><path d="M62 312H238V68H62Z" fill="none" stroke={IVORY} stroke-width="5" /><path d="M55 319H245V61H55Z" fill="none" stroke="#8a6420" stroke-width="2.4" stroke-dasharray="1 7" stroke-linecap="round" />
      {[[0, 0, 1, 1], [300, 0, -1, 1], [0, 380, 1, -1], [300, 380, -1, -1]].map(([x, y, a, b]) => <g transform={`translate(${x} ${y}) scale(${a} ${b})`}><path d="M18 18C44 10 74 18 92 42C74 38 62 46 58 60C46 64 40 74 42 92C18 74 10 44 18 18Z" fill={PALE_GOLD} stroke="#8a6420" stroke-width="2.4" /><path d="M26 26C38 34 46 44 48 54M32 24C50 28 62 34 70 40M24 32C28 50 34 62 38 72" fill="none" stroke={GOLD} stroke-width="3.4" stroke-linecap="round" /></g>)}
      <At x={150} y={34} s={1.15}><Bow fill={ROSE} /></At><Corner x={222} y={336} s={0.9} />
    </>
  ),
};

/** A wreath of lavender tied with a ribbon. */
const wreath = {
  name: "paris-wreath",
  box: "-150 -150 300 300",
  art: <circle r="106" fill={PALE_GOLD} />,
  over: (
    <>
      <circle r="103" fill="none" stroke={SAGE} stroke-width="6" />{range(34).map((i) => <g transform={`rotate(${i * (360 / 34)}) translate(0 ${i % 2 ? -104 : -110}) rotate(${i % 2 ? 72 : 58}) scale(.52)`}><Lavender /></g>)}{([[-42, 2], [36, 0], [110, 4], [212, 1]] as const).map(([a, step]) => <Bloom x={Math.round(Math.sin((a * Math.PI) / 180) * 110)} y={Math.round(-Math.cos((a * Math.PI) / 180) * 110)} s={0.92} step={step} />)}<At x={0} y={108} s={1.05}><Bow fill={ROSE} /></At>
    </>
  ),
};

const teeth = (dx: number, dy: number) => range(15).map(() => `l${dx * 3} ${dy * 3}a7 7 0 0 0 ${dx * 14} ${dy * 14}l${dx * 3} ${dy * 3}`).join("");
/** A postage stamp with its postmark. */
const stamp = {
  name: "paris-stamp",
  box: "0 0 300 300",
  art: <><path d={`M0 0${teeth(1, 0)}${teeth(0, 1)}${teeth(-1, 0)}${teeth(0, -1)}Z`} fill="#fff" stroke={HAZE} stroke-width="1.6" /><path d="M20 20H280V280H20Z" fill={VIOLET} /><path d="M26 26H274V274H26Z" fill="none" stroke={PALE_GOLD} stroke-width="2.4" /><At x={48} y={270} s={0.32}><Icon fill={PALE_GOLD} /></At><path d="M72 252H206M72 262H180" stroke={MAUVE} stroke-width="3.4" stroke-linecap="round" /></>,
  over: <><g fill="none" stroke={DEEP} stroke-width="3" opacity=".72"><circle cx="58" cy="52" r="33" /><circle cx="58" cy="52" r="23" /><path d="M94 34q13-9 26 0t26 0t26 0M96 48q13-9 26 0t26 0t26 0M94 62q13-9 26 0t26 0t26 0" /></g><Corner x={232} y={250} s={0.92} /></>,
};

/** The front of a café: the photo is its window. */
const cafe = {
  name: "paris-cafe",
  box: "0 0 300 230",
  art: <path d="M6 22H294V222H6Z" fill={SAGE} />,
  over: (
    <>
      <path d="M22 46H278V190H22Z" fill="none" stroke={PALE_GOLD} stroke-width="5" /><path d="M12 28V218M288 28V218" stroke="#37553c" stroke-width="5" /><path d="M0 214H300V228H0Z" fill={DEEP} />{range(12).map((i) => <path d={`M${-6 + i * 26} 4h26v40a13 11 0 0 1-26 0Z`} fill={i % 2 ? IVORY : VIOLET} />)}<path d="M-6 4H306" stroke={DEEP} stroke-width="5" stroke-linecap="round" /><path d={range(12).map((i) => `M${-6 + i * 26} 44a13 11 0 0 0 26 0`).join("")} fill="none" stroke={GOLD} stroke-width="2.4" />
      <path d="M22 196H278V212H22Z" fill="#a5703f" />{range(17).map((i) => <g transform={`translate(${32 + i * 14.8} 200) rotate(${(i % 5) * 6 - 12}) scale(.34)`}><Lavender /></g>)}<Bloom x={30} y={200} s={0.9} step={2} /><Bloom x={270} y={200} s={0.9} step={4} />
    </>
  ),
};

/** Inside of the French theme, as src/views/scenes/body.tsx asks of every theme. */
export const FRANCE_BODY = { heading, seal, band, ending, frames: { arch: metro, portrait: gilt, circle: wreath, polaroid: stamp, wide: cafe } };
