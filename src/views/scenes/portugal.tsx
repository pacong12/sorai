import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const BLUE = "#1b4f9c";
const MID = "#4f86cf";
const PALE = "#a9c8ec";
const MIST = "#dbe9f8";
const MILK = "#fbfdff";
const YELLOW = "#f5b81c";
const GOLD = "#c98a12";
const TERRA = "#d9683c";
const BRICK = "#b3491f";
const RED = "#c8323a";
const PINK = "#d6357f";
const LEAF = "#3f8f5f";
const DARK_LEAF = "#2c6b4a";
const STONE = "#d8dee6";
const IRON = "#24324a";
const INK = "#17263b";
const SKIN = "#e0aa80";

/** The painted flower of one tile; 40 × 40 with its middle at x, y. Whole walls are a single path this way. */
const motif = (x: number, y: number) =>
  `M${x} ${y - 15}C${x + 6} ${y - 8} ${x + 8} ${y - 6} ${x + 15} ${y}C${x + 8} ${y + 6} ${x + 6} ${y + 8} ${x} ${y + 15}C${x - 6} ${y + 8} ${x - 8} ${y + 6} ${x - 15} ${y}C${x - 8} ${y - 6} ${x - 6} ${y - 8} ${x} ${y - 15}Z`;
const corners = (x: number, y: number) => `M${x - 20} ${y - 20}h9a9 9 0 0 1-9 9ZM${x + 20} ${y - 20}v9a9 9 0 0 1-9-9ZM${x - 20} ${y + 20}v-9a9 9 0 0 1 9 9ZM${x + 20} ${y + 20}h-9a9 9 0 0 1 9-9Z`;

/** Azulejo: one tin-glazed tile, 40 × 40 around 0,0. */
export const Azulejo = () => (
  <>
    <rect x="-20" y="-20" width="40" height="40" fill={MILK} stroke={PALE} /><path d={corners(0, 0)} fill={MID} /><path d={motif(0, 0)} fill={BLUE} /><path d="M0-8L3-3L8 0L3 3L0 8L-3 3L-8 0L-3-3Z" fill={MILK} /><circle r="2.6" fill={YELLOW} />
  </>
);

/** A wall of such tiles, from its top left corner. */
const Tiled = ({ x, y, columns, rows }: { x: number; y: number; columns: number; rows: number }) => {
  const middles = range(columns).flatMap((c) => range(rows).map((r) => [x + 20 + c * 40, y + 20 + r * 40] as const));
  return (
    <>
      <rect x={x} y={y} width={columns * 40} height={rows * 40} fill={MILK} /><path d={middles.map(([a, b]) => corners(a, b)).join("")} fill={PALE} /><path d={middles.map(([a, b]) => motif(a, b)).join("")} fill="none" stroke={MID} stroke-width="3" />
    </>
  );
};

/** A tall window with an iron balcony; foot at 0,0 and 70 high. */
const Balcony = ({ shutter, flowers }: { shutter: string; flowers: boolean }) => (
  <>
    <path d="M-19 0V-50Q0-70 19-50V0Z" fill={MILK} /><path d="M-13 0V-48Q0-62 13-48V0Z" fill={IRON} /><path d="M0-56V0M-13-34H13" stroke={MILK} stroke-width="2.4" /><path d="M-13 0V-48L-24-44V2ZM13 0V-48L24-44V2Z" fill={shutter} />
    {flowers && range(5).map((i) => <circle cx={-18 + i * 9} cy={-24 - (i % 2) * 4} r="6" fill={i % 2 ? RED : PINK} />)}
    <path d="M-27-20H27M-27 2H27M-25-20V2M-15-20V2M-5-20V2M5-20V2M15-20V2M25-20V2" stroke={INK} stroke-width="2.4" /><path d="M-30 2H30V7H-30Z" fill={STONE} />
  </>
);

type HouseProps = { columns: number; rows: number; wall: string; shutter: string; tiled?: boolean };
/** A house of the old quarters; foot at 0,0, its left wall at x = 0. */
const House = ({ columns, rows, wall, shutter, tiled = false }: HouseProps) => {
  const width = columns * 40;
  const height = rows * 40;
  return (
    <>
      <rect y={-height} width={width} height={height} fill={wall} />{tiled && <Tiled x={0} y={-height} columns={columns} rows={rows} />}
      <path d={`M-9 ${-height}L12 ${-height - 30}H${width - 12}L${width + 9} ${-height}Z`} fill={TERRA} /><path d={range(Math.floor(width / 14)).map((i) => `M${10 + i * 14} ${-height - 2}l4-24`).join("")} stroke={BRICK} stroke-width="2.4" /><path d={`M-9 ${-height}H${width + 9}`} stroke={MILK} stroke-width="6" />
      <path d={`M${width - 44} ${-height - 28}v-24h16v24Z`} fill={wall} /><path d={`M${width - 47} ${-height - 52}h22v-6h-22Z`} fill={BRICK} />
      {range(Math.floor((height - 60) / 84)).map((r) => [0.27, 0.73].map((t, c) => <At x={width * t} y={-height + 88 + r * 84}><Balcony shutter={shutter} flowers={(r + c) % 2 === 0} /></At>))}
      <path d={`M${width / 2 - 17} 0V-44Q${width / 2}-62 ${width / 2 + 17}-44V0Z`} fill={shutter} stroke={MILK} stroke-width="5" />
    </>
  );
};

/** Washing on a line between two houses; 150 long, from 0,0. */
const Washing = ({ step }: { step: number }) => (
  <>
    <path d="M0 0Q75 16 150 0" fill="none" stroke={INK} stroke-width="2" />
    {([[24, 5, MILK], [56, 8, YELLOW], [92, 8, RED], [124, 5, MID]] as const).map(([x, y, fill], i) => <g transform={`translate(${x} ${y})`}><g class={`jemuran step-${(step + i) % 8}`}><path d={i % 2 ? "M-11 0H11V34H-11Z" : "M-8 0Q0 5 8 0L18 8L13 17L9 14V34H-9V14L-13 17L-18 8Z"} fill={fill} stroke={PALE} /></g></g>)}
  </>
);

/** Small houses climbing a hill; 260 wide, its foot at 0,0. */
const Hillside = () => (
  <>
    {([[0, -20, 44, MILK], [48, -34, 40, "#f7c9b0"], [92, -52, 46, "#fbe39a"], [142, -46, 40, MILK], [186, -28, 48, "#bfe0d4"], [28, -72, 38, "#fbe39a"], [70, -92, 42, MILK], [116, -98, 40, "#f7c9b0"], [160, -84, 40, MILK]] as const).map(([x, y, w, fill]) => <><path d={`M${x} ${y + 60}V${y}h${w}v60Z`} fill={fill} /><path d={`M${x - 3} ${y}l8-13h${w - 10}l8 13Z`} fill={TERRA} /><path d={`M${x + 9} ${y + 10}h7v11h-7ZM${x + w - 16} ${y + 10}h7v11h-7Z`} fill={MID} /></>)}
  </>
);

/** Rabelo, the river boat of the Douro, painted in blue; its waterline is at 0,0. */
const Rabelo = () => (
  <>
    <path d="M0-14V-96" stroke={BLUE} stroke-width="4" /><path class="layar-rabelo" d="M-32-90Q0-98 32-90Q42-58 30-30Q0-22-30-30Q-20-58-32-90Z" fill={MILK} stroke={BLUE} stroke-width="3" /><path d="M-26-74Q0-80 35-74M-25-52Q0-58 36-52" fill="none" stroke={MID} stroke-width="2.4" />
    <path d="M-56-24C-40-10 34-10 60-30C54-6 40 4 0 4S-46-4-56-24Z" fill={BLUE} /><path d="M-46-14C-26-4 30-6 50-18" fill="none" stroke={PALE} stroke-width="2.4" /><path d="M-52-22L-82 2" stroke={BLUE} stroke-width="3.5" stroke-linecap="round" /><path d="M-24-15h14v-9h-14ZM12-15h14v-9h-14Z" fill={MID} />
  </>
);

/** Bougainvillea; hangs or lies around 0,0 within a radius of about 30. */
const Bougainvillea = ({ step = 0 }: { step?: number }) => (
  <>
    {[-130, -60, 20, 95, 160].map((r, i) => <At x={0} y={0} r={r} s={0.62}><Leaf fill={i % 2 ? LEAF : DARK_LEAF} /></At>)}
    <g class={`bugenvil step-${step % 8}`}>{([[-12, -8, 0], [11, -10, 40], [0, 9, 80], [-17, 10, 20], [18, 8, 60]] as const).map(([x, y, r], i) => <At x={x} y={y} r={r}>{range(3).map((n) => <path d="M0 0C9-5 9-14 0-18C-9-14-9-5 0 0Z" fill={i % 2 ? "#ee6ba6" : PINK} transform={`rotate(${n * 120})`} />)}<circle r="2.2" fill="#fff6d0" /></At>)}</g>
  </>
);

/** A clay pot of red carnations; foot at 0,0 and about 74 high. */
const Carnations = ({ step = 0, tiled = false }: { step?: number; tiled?: boolean }) => (
  <>
    <path d="M-14-30C-18-46-26-50-30-58M-4-30V-66M4-30C8-46 10-52 14-62M12-30C18-42 26-46 32-50" fill="none" stroke={DARK_LEAF} stroke-width="3" />{[-70, -30, 20, 64].map((r) => <At x={0} y={-30} r={r} s={0.7}><Leaf fill={LEAF} /></At>)}
    {([[-30, -60], [-4, -70], [15, -64], [33, -52]] as const).map(([x, y], i) => <At x={x} y={y}><g class={`anyelir step-${(step + i) % 8}`}><path d="M-4 5H4L3 16H-3Z" fill={LEAF} /><path d="M-16-2L-15-8L-11-7L-10-13L-5-11L-3-16L0-12L3-16L5-11L10-13L11-7L15-8L16-2Q11 6 4 8H-4Q-11 6-16-2Z" fill={i % 2 ? "#e2555c" : RED} /><path d="M-10-3L-7-6L-4-2L0-6L4-2L7-6L10-3M-5 3L0-1L5 3" fill="none" stroke="#8e1f2a" stroke-width="1.6" stroke-linecap="round" /></g></At>)}
    <path d="M-22-32H22L16 0H-16Z" fill={tiled ? MILK : TERRA} /><path d="M-25-38H25V-29H-25Z" fill={tiled ? BLUE : BRICK} />{tiled && <path d="M-15-18l6-6l6 6l-6 6ZM3-18l6-6l6 6l-6 6Z" fill={MID} />}
  </>
);

/** Curls at the crest of the panel, right half. */
const crestLine = "M0 58C16 58 26 68 40 78C58 90 76 80 94 92C108 102 118 112 142 110C160 108 174 112 176 124";
/** Portugal: blank tiles turn over on a terrace above Lisbon and show a painting of the Douro. */
export const portugal: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <g transform="translate(-246 118)"><g class="surya-lisboa"><circle r="38" fill={YELLOW} />{range(16).map((i) => <path d={i % 2 ? "M-4-46L0-60L4-46Z" : "M-5-46L0-70L5-46Z"} fill={YELLOW} transform={`rotate(${i * 22.5})`} />)}</g></g>
        <rect x="-2400" y="330" width="4800" height="300" fill={PALE} /><path d={range(24).map((i) => `M${-2070 + i * 180} ${346 + (i % 3) * 14}h64`).join("")} stroke={MILK} stroke-width="3" stroke-linecap="round" />
      </>
    ),
  },
  { depth: 1, art: <><Ridge y={372} height={96} step={860} fill="#8fc0a5" /><Both>{range(5).map((i) => <At x={196 + i * 420} y={386} s={1.05}><Hillside /></At>)}</Both></> },
  {
    depth: 2,
    art: (
      <Both>
        {range(4).map((i) => (
          <At x={232 + i * 480} y={440}>
            <At x={0} y={0}><House columns={3} rows={i % 2 ? 5 : 6} wall={MILK} shutter={i % 2 ? RED : BLUE} tiled /></At><At x={126} y={0}><House columns={3} rows={i % 2 ? 6 : 5} wall={i % 2 ? "#bfe0d4" : "#f7c9b0"} shutter={LEAF} /></At><At x={250} y={-132}><Washing step={i * 2} /></At><At x={396} y={0}><House columns={2} rows={5} wall="#fbe39a" shutter={BLUE} /></At>
          </At>
        ))}
      </Both>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={436} fill={STONE} /><Both><rect x="180" y="392" width="2000" height="48" fill={MILK} /><Tiled x={180} y={398} columns={48} rows={1} /><rect x="176" y="386" width="2004" height="12" fill={YELLOW} />{range(8).map((i) => <At x={212 + i * 230} y={388} s={0.86}><Carnations step={i} /></At>)}</Both>
        <Both><path d={`${crestLine}V440H0Z`} fill={BLUE} /></Both>
        <Both><path d="M0 70C12 70 22 80 38 90C56 102 74 92 92 104C106 114 118 122 140 122H166V440H0Z" fill={MILK} /><path d={crestLine} fill="none" stroke={YELLOW} stroke-width="7" /><path d="M176 120V440" stroke={YELLOW} stroke-width="7" />
          <path d="M20 108C34 94 50 118 68 108C84 100 98 118 118 116M30 114C28 104 40 98 44 106M84 112C82 102 94 100 96 108" fill="none" stroke={MID} stroke-width="3.4" stroke-linecap="round" /></Both>
        <path d="M0 78C14 84 18 98 12 108C8 116-8 116-12 108C-18 98-14 84 0 78ZM0 78V112M-6 82L-8 111M6 82L8 111" fill={MIST} stroke={BLUE} stroke-width="2.6" />
        <rect x="-160" y="120" width="320" height="320" fill="#edf5fd" />
        <path d="M-160 262C-140 226-104 232-88 210C-60 182-30 232 0 236C34 238 60 182 92 200C120 216 136 236 160 230V300H-160Z" fill={PALE} /><path d="M-160 278C-120 252-92 262-64 268S30 276 70 262S140 262 160 270V310H-160Z" fill={MID} />
        <Both><path d="M96 280v-24h15v24ZM114 280v-34h15v34ZM132 284v-24h15v24Z" fill={MILK} stroke={BLUE} stroke-width="2" /><path d="M93 256l10-9l11 9ZM111 246l10-10l11 10ZM129 260l10-9l11 9Z" fill={BLUE} /></Both>
        <rect x="-160" y="296" width="320" height="144" fill={MIST} /><path d={range(26).map((i) => `M${-150 + ((i * 67) % 280)} ${306 + (i % 9) * 15}q9-6 18 0t18 0`).join("")} fill="none" stroke={MID} stroke-width="2.6" stroke-linecap="round" />
        <g fill="none" stroke={MID} stroke-width="3" stroke-linecap="round"><path d="M-136 158C-132 142-112 142-110 154C-100 146-88 154-92 164H-140M94 146C98 130 118 130 120 142C130 134 142 142 138 152H90" /><path d="M-60 150q8-8 14 0q6-8 14 0M40 176q7-7 12 0q5-7 12 0" stroke={BLUE} /></g>
        <g transform="translate(-80 330) scale(.86)"><g class="rabelo"><Rabelo /></g></g><g transform="translate(84 322) scale(-.8 .8)"><g class="rabelo step-5"><Rabelo /></g></g>
        <path d={range(9).map((i) => `M${-160 + i * 40} 120V440M-160 ${120 + i * 40}H160`).join("")} stroke={MILK} stroke-width="1.6" /><path d="M-160 120H160V440H-160Z" fill="none" stroke={BLUE} stroke-width="4" />
        <g visibility="hidden" class="ubin-polos">{range(8).map((c) => range(8).map((r) => <rect class={`step-${Math.floor((c + r) / 2)}`} x={-160 + c * 40} y={120 + r * 40} width="40" height="40" fill={(c + r) % 2 ? MILK : "#eef4fb"} stroke={PALE} stroke-width="1.5" />))}</g>
        <path d="M-206 438H206V452H-206Z" fill={MILK} /><path d="M-224 452H224V466H-224Z" fill="#c3ccd8" />
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <>
        <Ground y={464} fill="#f3f5f8" />
        {([[474, 5], [488, 8], [506, 11], [528, 14], [556, 18]] as const).map(([y, w]) => <path d={`M-2100 ${y}q22 ${-w} 44 0${range(94).map(() => "t44 0").join("")}`} fill="none" stroke="#3d4a5f" stroke-width={w * 0.8} />)}
      </>
    ),
  },
  { depth: 5, art: <Both>{range(13).map((i) => <At x={206 + i * 150} y={504} s={i % 2 ? 0.86 : 1.1}><Carnations step={i * 2} tiled={i % 2 === 0} /></At>)}{range(12).map((i) => <At x={280 + i * 150} y={496} s={0.8}><Bougainvillea step={i} /></At>)}</Both> },
];

/** The heart of Viana, worn in gold filigree; about 116 wide around 0,0. */
const Viana = ({ still = false }: { still?: boolean }) => {
  const line = { pathLength: "1", class: still ? undefined : "kerawang" };
  return (
    <g fill="none" stroke-linecap="round">
      <path class={still ? undefined : "isi-hati"} d="M2 66C-14 42-58 20-58-14C-58-44-22-52 0-22C22-52 58-44 58-14C58 18 32 36 16 48C8 54 8 64 2 66Z" fill="#fff3c9" opacity=".94" />
      <g stroke={GOLD} stroke-width="5"><path {...line} d="M22 62C10 70-2 60 0 52C-18 36-58 18-58-14C-58-44-22-52 0-22C22-52 58-44 58-14C58 18 32 36 16 48" /><path {...line} d="M0-22C-8-42-30-50-25-66C-20-78-4-70 0-56C4-70 20-78 25-66C30-50 8-42 0-22" /></g>
      <g stroke={YELLOW} stroke-width="3.2"><path {...line} d="M0-6C-14-32-44-28-44-8C-44 16-18 24 0 42M0-6C14-32 44-28 44-8C44 14 20 24 4 40" /><path {...line} d="M-12 14C-30 12-36-8-24-14C-14-18-8-6-16-2M12 14C30 12 36-8 24-14C14-18 8-6 16-2" /><path {...line} d="M0-2V34M-7 18Q0 26 7 18M0-34C-7-42-14-50-12-58M0-34C7-42 14-50 12-58" /></g>
      <g class={still ? undefined : "isi-hati"}><g fill={RED} stroke={GOLD} stroke-width="2"><circle cy="-10" r="5" /><circle cy="-47" r="3.6" /></g><g fill={GOLD}>{([[-48, 14], [48, 14], [-30, 32], [32, 30], [-52, -28], [52, -28]] as const).map(([x, y]) => <circle cx={x} cy={y} r="2.8" />)}</g></g>
    </g>
  );
};

const Face = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><path d="M-3.5 4Q0 7.5 3.5 4" fill="none" stroke="#8e1f2a" stroke-width="2" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill="#e8745e" opacity=".7" /><circle cx="8.5" cy="2.5" r="2.3" fill="#e8745e" opacity=".7" /></>;

/** In the black suit, red sash and hat of the Minho; feet at 0,0 and 154 high. */
const Groom = () => (
  <>
    <path d="M-15-5H-2V2H-19ZM2-5H15L19 2H2Z" fill={INK} /><path d="M-15-62H15L15-4H3L0-48L-3-4H-15Z" fill={IRON} /><path d="M-18-106Q0-114 18-106L16-58H-16Z" fill={MILK} /><path d="M-7-108L-18-105L-22-54L-9-52ZM7-108L18-105L22-54L9-52Z" fill={IRON} /><path d="M-9-52L-7-108M9-52L7-108" stroke={YELLOW} stroke-width="2" /><path d="M-16-66H16V-55H-16Z" fill={RED} /><path d="M12-60L20-34L11-36Z" fill={RED} /><path d="M-7-104L0-99L7-104V-94L0-99L-7-94Z" fill={RED} />
    <path d="M-17-100L-30-74L-22-54M17-100L30-74L18-58" fill="none" stroke={IRON} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-21" cy="-50" r="5" fill={SKIN} /><circle cx="15" cy="-55" r="5" fill={SKIN} />
    <g class="angguk-lisboa"><rect x="-5" y="-114" width="10" height="9" fill="#c98f66" /><circle cy="-123" r="13.5" fill={SKIN} /><path d="M-14-122C-16-138 16-138 14-122L11-130H-11Z" fill={INK} /><path d="M-26-133Q0-126 26-133Q22-139 13-138L11-152Q0-156-11-152L-13-138Q-22-139-26-133Z" fill={INK} /><path d="M-13-138Q0-134 13-138L12.4-143Q0-139-12.4-143Z" fill={RED} /><g transform="translate(0 -120)"><Face /></g></g>
  </>
);

/** In white lace with the gold of Viana over it; feet at 0,0 and 146 high. */
const Bride = () => (
  <>
    <path d="M-17-128C-42-96-54-44-58-3H58C54-44 42-96 17-128Z" fill="#eaf2fb" opacity=".92" /><path d={range(12).map((i) => `M${-58 + i * 9.7}-3a4.8 5 0 0 0 9.7 0`).join("")} fill={MILK} stroke={PALE} />
    <path d="M-13-74H13C28-52 42-28 46-4Q0 4-46-4C-42-28-28-52-13-74Z" fill={MILK} /><path d="M-41-18Q0-8 41-18M-34-34Q0-26 34-34" fill="none" stroke={PALE} stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round" /><path d="M-16-104Q0-111 16-104L14-70H-14Z" fill={MILK} /><path d="M-14-72H14" stroke={PALE} stroke-width="4" />
    <path d="M-10-105Q0-82 10-105M-12-104Q0-74 12-104M-7-106Q0-92 7-106" fill="none" stroke={YELLOW} stroke-width="2.6" /><g transform="translate(0 -83) scale(.12)"><Viana still /></g>
    <path d="M-15-102L-31-70L-10-58M15-102L31-70L10-58" fill="none" stroke={MILK} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><path d="M-24-66L-12-59M24-66L12-59" stroke={PALE} stroke-width="3" /><path d="M-9-57H9" stroke={SKIN} stroke-width="9" stroke-linecap="round" />
    <At x={0} y={-58} s={0.72}><At x={-9} y={8} r={-130} s={0.6}><Leaf fill={LEAF} /></At><At x={9} y={8} r={130} s={0.6}><Leaf fill={LEAF} /></At><circle cx="-10" r="10" fill={RED} /><circle cx="10" r="10" fill="#ee6ba6" /><circle cy="-10" r="10" fill={MILK} stroke={PALE} /><circle cy="7" r="9" fill="#e2555c" /></At>
    <g class="angguk-lisboa"><path d="M-16-116C-21-145 21-145 16-116C15-111 12-110 0-116C-12-110-15-111-16-116Z" fill="#4a2c22" /><rect x="-4" y="-112" width="8" height="8" fill="#c98f66" /><circle cy="-120" r="12.5" fill={SKIN} /><path d="M-13-121C-13-138 13-138 13-121Q4-126 0-132Q-4-126-13-121Z" fill="#4a2c22" /><path d="M-15-130Q0-144 15-130Q0-137-15-130Z" fill={MILK} stroke={PALE} />{[-9, 0, 9].map((x) => <circle cx={x} cy={-136 + Math.abs(x) * 0.25} r="3.4" fill={x ? "#ee6ba6" : RED} />)}<circle cx="-13" cy="-114" r="2.2" fill={YELLOW} /><circle cx="13" cy="-114" r="2.2" fill={YELLOW} /><g transform="translate(0 -117)"><Face /></g></g>
  </>
);

/** A girl in the red dress of the Minho holding a carnation; feet at 0,0 and 118 high. */
const MinhoGirl = () => (
  <>
    <path d="M-10-3H-1M2-3H11" stroke={INK} stroke-width="6" stroke-linecap="round" /><path d="M-12-70H12L30-7Q0 1-30-7Z" fill={RED} /><path d="M-30-7Q0 1 30-7L27-17Q0-9-27-17Z" fill={INK} /><path d="M-22-28Q0-21 22-28" fill="none" stroke={YELLOW} stroke-width="3" stroke-dasharray="4 4" /><path d="M-10-54H10L15-12Q0-8-15-12Z" fill={BLUE} /><path d="M-11-40H11M-12-28H12M-13-19H13" stroke={YELLOW} stroke-width="2.6" stroke-dasharray="3 3" /><path d="M-14-76Q0-82 14-76L12-54H-12Z" fill={MILK} /><path d="M-9-78V-54H9V-78Q0-66-9-78Z" fill={RED} /><path d="M-8-78Q0-64 8-78" fill="none" stroke={YELLOW} stroke-width="2.4" />
    <path d="M-13-73L-25-56L-13-46" fill="none" stroke={MILK} stroke-width="10" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-10" cy="-45" r="4.5" fill={SKIN} />
    <g class="bawa-anyelir"><path d="M13-73L32-84" stroke={MILK} stroke-width="10" stroke-linecap="round" /><circle cx="36" cy="-87" r="4.8" fill={SKIN} /><path d="M37-86L42-108" stroke={DARK_LEAF} stroke-width="3" /><path d="M30-112L34-122L38-116L43-125L47-116L53-120L54-111Q50-102 42-102T30-112Z" fill={RED} /></g>
    <g class="angguk-lisboa"><path d="M-17-92C-20-118 20-118 17-92C20-78 12-70 0-69C-12-70-20-78-17-92Z" fill={YELLOW} /><path d="M-15-80L-22-66L-8-72ZM15-80L22-66L8-72Z" fill={RED} /><circle cy="-92" r="13" fill={SKIN} /><path d="M-13.5-94C-12-110 12-110 13.5-94Q6-102 0-102T-13.5-94Z" fill="#4a2c22" /><path d="M-16-99Q0-117 16-99" fill="none" stroke={RED} stroke-width="3" stroke-dasharray="4 4" /><g transform="translate(0 -89)"><Face /></g></g>
  </>
);

/** The painted cockerel of Barcelos on its foot, looking to the right; 0,0 is below it and it is 220 high. */
const Barcelos = () => (
  <>
    <path d="M-58 0V-14C-58-38 58-38 58-14V0Z" fill={BLUE} /><path d="M-58-4H58" stroke={YELLOW} stroke-width="6" />{range(6).map((i) => <circle cx={-42 + i * 17} cy={-16 - Math.sin(((i + 0.5) / 6) * Math.PI) * 3} r="4" fill={i % 2 ? RED : MILK} />)}<path d="M-12-58V-28M10-58V-28" stroke={YELLOW} stroke-width="8" />
    <g class="jago">
      <g transform="translate(-44 -96)">{([[-78, BLUE], [-58, YELLOW], [-38, RED], [-18, LEAF], [2, YELLOW], [20, RED]] as const).map(([r, fill], i) => <g transform={`rotate(${r})`}><g class={`ekor-jago step-${i}`}><path d="M-9 0C-24-44-20-92 8-106C22-78 16-34 9 0Z" fill={fill} stroke={INK} stroke-width="3" /><circle cx="2" cy="-78" r="6" fill={MILK} /><path d="M0-64V-24" stroke={MILK} stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round" /></g></g>)}</g>
      <path d="M27-196C18-212 30-220 35-209C36-224 50-224 49-210C56-220 67-212 58-196Z" fill={RED} /><path d="M58-172C70-168 70-148 60-146C52-150 52-164 58-172Z" fill={RED} /><path d="M61-188L84-178L61-170Z" fill={YELLOW} />
      <path d="M-56-72C-76-98-72-128-58-142C-40-122-12-124 4-146C14-162 12-184 26-196C40-208 60-202 64-184C66-150 72-118 56-88C44-64 10-50-14-52C-34-54-48-62-56-72Z" fill={INK} />
      <path d="M12-140C28-128 48-128 65-138M15-152C30-142 48-142 65-150" fill="none" stroke={YELLOW} stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round" /><circle cx="48" cy="-184" r="6.4" fill={MILK} /><circle cx="49.5" cy="-184" r="3.2" fill={INK} />
      <path d="M22-66C2-82-4-92-4-103C-4-117 14-120 22-107C30-120 48-117 48-103C48-92 42-82 22-66Z" fill={RED} stroke={YELLOW} stroke-width="3.4" /><path d="M22-80C14-88 10-93 10-99C10-106 19-107 22-101C25-107 34-106 34-99C34-93 30-88 22-80Z" fill={YELLOW} />
      <path d="M-50-96C-44-120-22-116-14-98C-10-84-20-70-34-70C-46-72-52-84-50-96Z" fill={LEAF} stroke={MILK} stroke-width="3" />{([[-38, -98], [-27, -90], [-37, -84], [-25, -78]] as const).map(([x, y], i) => <circle cx={x} cy={y} r="3.6" fill={i % 2 ? YELLOW : MILK} />)}
    </g>
  </>
);

/** A child at the window of the tram. */
const Passenger = ({ coat, girl = false }: { coat: string; girl?: boolean }) => (
  <>
    <path d="M-15 0C-15-20 15-20 15 0Z" fill={coat} />{girl && <path d="M-14-26C-20-12-16-8-12-8H12C16-8 20-12 14-26Z" fill="#6b3b24" />}<circle cy="-24" r="12.5" fill={SKIN} /><path d="M-13-25C-14-42 14-42 13-25Q6-33-2-32T-13-25Z" fill={girl ? "#6b3b24" : INK} /><g transform="translate(0 -21) scale(.92)"><Face /></g>
    <g transform="translate(12 -6)"><g class="lambai-lisboa"><path d="M0 0L13-16" stroke={coat} stroke-width="7.5" stroke-linecap="round" /><circle cx="15" cy="-19" r="4.4" fill={SKIN} /></g></g>
  </>
);

/** The yellow tram of Lisbon with children on board; the rails are at y = 0 and it is 250 wide. */
const Tram = () => (
  <g class="trem">
    <path d="M-10-176L34-226M34-226H58" stroke={IRON} stroke-width="4" stroke-linecap="round" /><g class="gerbong">
      <path d="M-116-162Q-112-180-92-180H92Q112-180 116-162Z" fill={MILK} /><path d="M-124-164H124V-154H-124Z" fill={BRICK} /><path d="M-120-154H120V-34Q120-20 106-20H-106Q-120-20-120-34Z" fill={YELLOW} /><path d="M-120-78H120V-66H-120Z" fill={MILK} />
      {[-82, -28, 28, 82].map((x, i) => <><rect x={x - 24} y="-144" width="48" height="60" rx="6" fill={BRICK} /><rect x={x - 20} y="-140" width="40" height="52" rx="4" fill="#dff0fb" />{i > 0 && i < 3 ? <At x={x} y={-88}><Passenger coat={i === 1 ? RED : LEAF} girl={i === 1} /></At> : <path d={`M${x - 14}-104L${x + 2}-134M${x - 4}-98L${x + 14}-128`} stroke={MILK} stroke-width="4" />}</>)}
      <circle cy="-46" r="19" fill={MILK} stroke={BRICK} stroke-width="4" /><path d="M-10-50C-10-57-2-57-2-51C-2-46-10-44-10-39H-1M7-49a4 4 0 1 1 .1 0a5 5 0 1 1-.1 0" fill="none" stroke={INK} stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M-108-54h40v18h-40ZM68-54h40v18h-40Z" fill="none" stroke={BRICK} stroke-width="3" /><circle cx="112" cy="-46" r="7" fill="#fff6d0" stroke={BRICK} stroke-width="3" /><path d="M-128-22H128V-10H-128Z" fill={IRON} />
      <path d="M-116-154Q-58-134 0-154Q58-134 116-154" fill="none" stroke={INK} stroke-width="2" />{range(12).map((i) => { const t = ((i % 6) + 0.5) / 6; return <path d="M-7 0H7L0 15Z" fill={[RED, MILK, BLUE, PINK][i % 4]} transform={`translate(${-116 + Math.floor(i / 6) * 116 + t * 116} ${-153 + 40 * t * (1 - t)})`} />; })}
    </g>
    {[-70, -30, 30, 70].map((x) => <g transform={`translate(${x} -12)`}><circle r="14" fill={IRON} /><g class="roda-trem"><path d="M-10 0H10M0-10V10" stroke={STONE} stroke-width="3" /></g><circle r="4" fill={YELLOW} /></g>)}
  </g>
);

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** A couple under the heart of Viana, the tram with children, or the cockerel of Barcelos. */
export function portugalProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><g transform="translate(0 206)"><g class="hati-viana"><g transform="scale(1.12)"><Viana /></g></g></g><At x={-45} y={488} s={1.2}><Groom /></At><At x={46} y={488} s={1.2}><Bride /></At></>;
  if (!occasion || MERRY.includes(occasion)) return <><path d="M-2100 494H2100M-2100 482H2100" stroke="#8793a5" stroke-width="4" /><At x={0} y={492} s={1.24}><Tram /></At></>;
  return <><At x={-44} y={492} s={1.14}><Barcelos /></At><At x={118} y={490} s={1.14}><MinhoGirl /></At></>;
}

const tileRow = (count: number, scale: number, y: number) => range(count).map((i) => <At x={(i - (count - 1) / 2) * 40 * scale} y={y} s={scale}><Azulejo /></At>);

/** A tiled beam with bougainvillea hanging from it. */
export const portugalValance = (
  <svg viewBox="-1200 0 2400 104" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="30" fill={MILK} />{tileRow(87, 0.7, 14)}<path d="M-1200 30H1200" stroke={YELLOW} stroke-width="5" />
    {range(30).map((i) => <g transform={`translate(${(i - 15) * 80 + 40} 34)`}><g class={`juntai step-${(i * 3) % 8}`}><path d={`M0-4Q${i % 2 ? 8 : -8} 20 0 ${i % 3 ? 30 : 48}`} fill="none" stroke={DARK_LEAF} stroke-width="3" /><At x={0} y={2} s={0.62}><Bougainvillea /></At><At x={i % 2 ? 5 : -5} y={22} s={0.46}><Bougainvillea /></At>{i % 3 === 0 && <At x={0} y={42} s={0.36}><Bougainvillea /></At>}</g></g>)}
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <g fill="none" stroke={BLUE} stroke-width="3" stroke-linecap="round"><path class="sulur-lisboa" pathLength="1" d="M30 32C46 6 72 14 68 30C65 42 50 38 54 29" /><path class="sulur-lisboa" pathLength="1" d="M66 36C80 54 104 46 100 30C97 19 84 23 88 32M99 26C106 16 118 20 124 32" /></g>
      <At x={76} y={14} r={40} s={0.34}><Leaf fill={MID} /></At><At x={80} y={48} r={150} s={0.34}><Leaf fill={MID} /></At><circle cx="124" cy="36" r="3.4" fill={YELLOW} />
    </Both>
    <At x={0} y={32} s={0.4}><Viana still /></At>
  </svg>
);

const seal = (
  <svg viewBox="-70 -80 140 152">
    <g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M22 62C10 70-2 60 0 52C-18 36-58 18-58-14C-58-44-22-52 0-22C22-52 58-44 58-14C58 18 32 36 16 48" /><path d="M0-22C-8-42-30-50-25-66C-20-78-4-70 0-56C4-70 20-78 25-66C30-50 8-42 0-22" /><path d="M-12 14C-30 12-36-8-24-14C-14-18-8-6-16-2M12 14C30 12 36-8 24-14C14-18 8-6 16-2M0-2V34" stroke-width="4" /></g>
  </svg>
);

const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={YELLOW} />{tileRow(51, 1.18, 28)}
  </svg>
);

/** The houses along the river, where the boats lie in the evening. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="36" cy="66" r="34" fill={YELLOW} /><Ridge y={120} height={60} step={760} fill="#8fc0a5" /><At x={-116} y={118} s={0.7}><Hillside /></At><At x={70} y={118} s={0.62}><Hillside /></At>
    {([[-446, 3, 6, MILK, RED, true], [-384, 3, 5, "#fbe39a", BLUE, false], [-322, 2, 6, "#bfe0d4", RED, false], [-280, 3, 5, MILK, BLUE, true], [-218, 2, 4, "#f7c9b0", LEAF, false], [180, 2, 4, "#fbe39a", RED, false], [222, 3, 5, MILK, BLUE, true], [284, 2, 6, "#f7c9b0", LEAF, false], [326, 3, 5, "#bfe0d4", RED, false], [388, 3, 6, MILK, BLUE, true]] as const).map(([x, columns, rows, wall, shutter, tiled]) => <At x={x} y={146} s={0.5}><House columns={columns} rows={rows} wall={wall} shutter={shutter} tiled={tiled} /></At>)}
    <Ground y={144} fill={STONE} /><Ground y={152} fill={MID} /><path d={range(40).map((i) => `M${-1000 + i * 52} ${162 + (i % 3) * 9}q8-5 16 0t16 0`).join("")} fill="none" stroke={PALE} stroke-width="2.4" stroke-linecap="round" />
    <g transform="translate(-70 170) scale(.86)"><g class="rabelo"><Rabelo /></g></g><g transform="translate(104 164) scale(-.62 .62)"><g class="rabelo step-5"><Rabelo /></g></g>
  </svg>
);

const Corner = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <><At x={x} y={y} s={1.15 * s}><Bougainvillea step={2} /></At><At x={x + 34 * s} y={y + 14 * s} s={0.8 * s}><Bougainvillea step={4} /></At></>;

/** A tile panel cut along its painted scrolls; it lies over the photo. */
const panel = {
  name: "lisboa-panel",
  box: "0 0 300 400",
  over: (
    <>
      <path d="M14 392V118C14 84 44 88 58 66C74 40 104 52 122 28C132 14 142 10 150 10C158 10 168 14 178 28C196 52 226 40 242 66C256 88 286 84 286 118V392ZM56 352H244V130C244 112 228 108 216 96C202 82 188 90 176 76C166 64 156 60 150 60C144 60 134 64 124 76C112 90 98 82 84 96C72 108 56 112 56 130Z" fill={MILK} fill-rule="evenodd" />
      <path d={`${range(7).map((i) => `M14 ${120 + i * 40}H56M244 ${120 + i * 40}H286`).join("")}${range(6).map((i) => `M${50 + i * 40} 352V392`).join("")}`} stroke={PALE} stroke-width="1.6" />
      <path d="M14 392V118C14 84 44 88 58 66C74 40 104 52 122 28C132 14 142 10 150 10C158 10 168 14 178 28C196 52 226 40 242 66C256 88 286 84 286 118V392Z" fill="none" stroke={BLUE} stroke-width="7" /><path d="M56 352H244V130C244 112 228 108 216 96C202 82 188 90 176 76C166 64 156 60 150 60C144 60 134 64 124 76C112 90 98 82 84 96C72 108 56 112 56 130Z" fill="none" stroke={YELLOW} stroke-width="6" />
      <g transform="translate(150 0)"><Both><g fill="none" stroke={MID} stroke-width="4" stroke-linecap="round"><path d="M12 38C30 34 32 60 52 62C66 64 70 52 60 50M66 74C82 62 92 84 106 86C120 90 122 106 112 106C106 106 106 98 112 98" />{range(3).map((i) => <path d={`M115 ${138 + i * 70}C132 ${152 + i * 70} 98 ${172 + i * 70} 115 ${190 + i * 70}M115 ${152 + i * 70}C104 ${148 + i * 70} 104 ${160 + i * 70} 112 ${162 + i * 70}`} />)}</g>{range(3).map((i) => <circle cx="115" cy={134 + i * 70} r="6" fill={BLUE} />)}<path d="M20 372C36 360 52 384 70 372S96 364 104 374" fill="none" stroke={MID} stroke-width="4" stroke-linecap="round" /></Both><At x={0} y={37} s={0.3}><Viana still /></At><circle cy="372" r="8" fill={BLUE} /></g>
      <Corner x={34} y={362} />
    </>
  ),
};

/** A window with its shutters open and an iron balcony full of flowers. */
const windowFrame = {
  name: "lisboa-window",
  box: "0 0 300 380",
  over: (
    <>
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}><path d="M50 58L4 34V326L50 306Z" fill={LEAF} /><path d={range(17).map((i) => `M11 ${58 + i * 15.4}L43 ${74 + i * 13.4}`).join("")} stroke={DARK_LEAF} stroke-width="4" /><path d="M50 58L4 34V326L50 306Z" fill="none" stroke={DARK_LEAF} stroke-width="4" /></g>)}
      <path d="M46 330V92C46 6 254 6 254 92V330ZM66 316H234V96C234 32 66 32 66 96Z" fill={MILK} fill-rule="evenodd" /><path d="M46 330V92C46 6 254 6 254 92V330M66 316V96C66 32 234 32 234 96V316" fill="none" stroke={PALE} stroke-width="4" /><path d="M136 22H164L158 54H142Z" fill={YELLOW} />
      <path d={`M22 270H278M22 340H278${range(14).map((i) => `M${28 + i * 18.8} 270V340`).join("")}`} stroke={INK} stroke-width="5" stroke-linecap="round" /><path d={range(6).map((i) => `M${46 + i * 41} 306a10 10 0 1 1 .1 0`).join("")} fill="none" stroke={INK} stroke-width="3.5" /><path d="M10 340H290V358H10Z" fill={STONE} /><path d="M10 340H290" stroke={BLUE} stroke-width="5" />
      <At x={50} y={342} s={0.92}><Carnations step={1} tiled /></At><At x={250} y={342} s={0.92}><Carnations step={3} /></At><At x={110} y={278} s={0.7}><Bougainvillea step={2} /></At><At x={186} y={276} s={0.76}><Bougainvillea step={5} /></At>
    </>
  ),
};

/** A plate painted by hand, as they hang on kitchen walls. */
const plate = {
  name: "lisboa-plate",
  box: "-150 -150 300 300",
  art: (
    <>
      <circle r="147" fill={BLUE} /><circle r="141" fill={MILK} /><circle r="134" fill="none" stroke={YELLOW} stroke-width="4" />
      {range(12).map((i) => <g transform={`rotate(${i * 30})`}><path d="M0-129C9-122 12-112 0-102C-12-112-9-122 0-129Z" fill={BLUE} /><path d="M19-124C27-120 27-108 19-104M-19-124C-27-120-27-108-19-104" fill="none" stroke={MID} stroke-width="4" stroke-linecap="round" /><circle cy="-115" r="3.6" fill={YELLOW} /></g>)}<circle r="97" fill={BLUE} />
    </>
  ),
  over: <Corner x={76} y={102} s={0.92} />,
};

/** A border of twenty tiles. */
const tiles = {
  name: "lisboa-tiles",
  box: "0 0 300 300",
  art: (
    <>
      <rect width="300" height="300" fill={MILK} />{range(36).filter((i) => i < 6 || i > 29 || i % 6 === 0 || i % 6 === 5).map((i) => <At x={25 + (i % 6) * 50} y={25 + Math.floor(i / 6) * 50} s={1.25}><Azulejo /></At>)}<path d="M2 2H298V298H2Z" fill="none" stroke={BLUE} stroke-width="5" /><rect x="47" y="47" width="206" height="206" fill={YELLOW} />
    </>
  ),
  over: <Corner x={226} y={262} s={0.95} />,
};

/** The photo looks out of the long window of the tram. */
const tramFrame = {
  name: "lisboa-tram",
  box: "0 0 300 230",
  art: <path d="M12 34H288V196Q288 206 278 206H22Q12 206 12 196Z" fill={YELLOW} />,
  over: (
    <>
      <path d="M22 26Q26 8 48 8H252Q274 8 278 26Z" fill={MILK} stroke={PALE} stroke-width="2" /><path d="M4 24H296V38H4Z" fill={BRICK} /><path d="M27 45H273V165H27Z" fill="none" stroke={BRICK} stroke-width="7" /><path d="M12 171H288V179H12Z" fill={MILK} />
      <circle cx="150" cy="184" r="15" fill={MILK} stroke={BRICK} stroke-width="4" /><g transform="translate(150 229)"><path d="M-10-50C-10-57-2-57-2-51C-2-46-10-44-10-39H-1M7-49a4 4 0 1 1 .1 0a5 5 0 1 1-.1 0" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="274" cy="188" r="7" fill="#fff6d0" stroke={BRICK} stroke-width="3" /><circle cx="26" cy="188" r="7" fill="#fff6d0" stroke={BRICK} stroke-width="3" />
      <path d="M2 202H298V211H2Z" fill={IRON} />{[62, 104, 196, 238].map((x) => <><circle cx={x} cy="214" r="13" fill={IRON} /><circle cx={x} cy="214" r="5" fill={YELLOW} /></>)}
      <path d="M8 38Q79 62 150 38Q221 62 292 38" fill="none" stroke={INK} stroke-width="2" />{range(14).map((i) => { const t = ((i % 7) + 0.5) / 7; return <path d="M-8 0H8L0 17Z" fill={[RED, MILK, BLUE, PINK][i % 4]} transform={`translate(${8 + Math.floor(i / 7) * 142 + t * 142} ${39 + 48 * t * (1 - t)})`} />; })}
    </>
  ),
};

/** Inside of the Portuguese theme, as src/views/scenes/body.tsx asks of every theme. */
export const PORTUGAL_BODY = { heading, seal, band, ending, frames: { arch: panel, portrait: windowFrame, circle: plate, polaroid: tiles, wide: tramFrame } };
