import type { Child } from "hono/jsx";
import { At, Both, Flower, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const TILE = "#34445c";
const NIGHT = "#232f42";
const RED = "#b8442f";
const SCARLET = "#c8283a";
const JADE = "#1f7a6d";
const GREEN = "#2c6b5a";
const BLUE = "#2f6fa8";
const NAVY = "#27406b";
const YELLOW = "#f3c34b";
const GOLD = "#d99a2b";
const PINK = "#f6d3e2";
const ROSE = "#c8315f";
const HANJI = "#fbf5e6";
const WHITE = "#fffdf7";
const WOOD = "#8a5a3a";
const INK = "#1d2b3c";
const SKIN = "#f7d3b2";

/** The five colours of a saekdong sleeve, with white between them. */
const SAEKDONG = [SCARLET, YELLOW, BLUE, WHITE, "#2f9a78", "#ee8fb0"];

/** Rose of Sharon: five wide petals, a red eye and a long yellow stamen. Radius about 22. */
export const Mugunghwa = ({ petal = PINK }: { petal?: string | undefined }) => (
  <>
    <Flower petal={petal} heart={ROSE} edge="#e39ab8" />
    <path d="M0 0L8-8" stroke={YELLOW} stroke-width="3.2" stroke-linecap="round" />
  </>
);

const Bloom = ({ x, y, s = 1, step = 0, petal, leaves = false }: { x: number; y: number; s?: number; step?: number; petal?: string | undefined; leaves?: boolean }) => (
  <At x={x} y={y}>
    {leaves && <>{([[-105, GREEN], [100, "#3d8a72"], [-60, "#3d8a72"], [62, GREEN]] as const).map(([r, fill]) => <At x={0} y={3} r={r} s={0.8 * s}><Leaf fill={fill} /></At>)}</>}
    <g class={`mugung step-${step % 8}`}><g transform={`rotate(${step * 25}) scale(${s})`}><Mugunghwa petal={petal} /></g></g>
  </At>
);

/** A tiled roof with lifted eaves; `half` is half the width of the hall under it, `y` the edge of the eaves. */
function Roof({ half, y, rows = 13 }: { half: number; y: number; rows?: number }) {
  return (
    <>
      <path d={`M${-half - 34} ${y - 14}C${-half * 0.7} ${y + 6} ${half * 0.7} ${y + 6} ${half + 34} ${y - 14}C${half * 0.86} ${y - 34} ${half * 0.7} ${y - 60} ${half * 0.62} ${y - 82}C${half * 0.3} ${y - 72} ${-half * 0.3} ${y - 72} ${-half * 0.62} ${y - 82}C${-half * 0.7} ${y - 60} ${-half * 0.86} ${y - 34} ${-half - 34} ${y - 14}Z`} fill={TILE} />
      <path d={range(rows).map((i) => { const t = (i - (rows - 1) / 2) / ((rows - 1) / 2); return `M${t * half * 0.58} ${y - 74}L${t * half * 0.98} ${y - 4}`; }).join("")} stroke="#5d6f86" stroke-width="3" />
      {range(rows).map((i) => { const t = (i - (rows - 1) / 2) / ((rows - 1) / 2); return <circle cx={t * half * 1.02} cy={y - 3 - t * t * 5} r="4.5" fill="#8fa0b5" />; })}
      <path d={`M${-half * 0.66} ${y - 90}C${-half * 0.3} ${y - 74} ${half * 0.3} ${y - 74} ${half * 0.66} ${y - 90}L${half * 0.62} ${y - 76}C${half * 0.3} ${y - 64} ${-half * 0.3} ${y - 64} ${-half * 0.62} ${y - 76}Z`} fill={NIGHT} />
    </>
  );
}

/** Cheongsachorong, the red and blue silk lantern of a feast; hangs from 0,0 and is 62 high. */
const SilkLantern = ({ step = 0 }: { step?: number }) => (
  <g class={`sacho step-${step}`}>
    <path d="M0 0V8" stroke={GOLD} stroke-width="2" /><circle cy="26" r="26" fill="#ffd98a" opacity=".28" class={`sinar step-${step}`} />
    <path d="M-12 10H12V27H-12Z" fill={SCARLET} /><path d="M-12 27H12V42H-12Z" fill={BLUE} /><path d="M-5 11V41M5 11V41" stroke="#ffffff" stroke-width="1.2" opacity=".45" />
    <path d="M-14 7H14V11H-14ZM-14 41H14V45H-14Z" fill={GOLD} /><path d="M0 45V50M-3 50H3L4 64H-4Z" fill={YELLOW} stroke={YELLOW} />
  </g>
);

const Pine = () => (
  <>
    <path d="M-8 0C0-60-26-90 6-150L16-146C-6-90 18-60 12 0Z" fill="#7a4a34" />
    {([[8, -160, 1.2], [-34, -120, 0.9], [40, -108, 1], [0, -84, 0.8]] as const).map(([x, y, s]) => <At x={x} y={y} s={s}><path d="M-54 12C-58-8-34-16-24-8C-18-28 18-28 24-8C36-16 58-8 54 12Z" fill={GREEN} /><path d="M-40 4Q-28-6-16 4M-10-4Q0-14 12-4M18 4Q30-6 42 4" fill="none" stroke="#4b907b" stroke-width="3" stroke-linecap="round" /></At>)}
  </>
);

/** A persimmon tree in autumn: no leaves left, only fruit. Foot at 0,0 and 170 high. */
const Persimmon = () => (
  <>
    <path d="M0 0C4-40-8-70 0-104M-2-70C-24-86-40-88-52-112M0-88C18-104 34-104 48-130M0-100C-4-126-16-134-18-158M2-100C10-124 14-136 12-164M-34-92L-60-92M30-108L62-106" fill="none" stroke="#5b3d31" stroke-width="6" stroke-linecap="round" />
    {([[-52, -104], [-62, -86], [-30, -84], [48, -122], [62, -98], [28, -96], [-18, -150], [12, -156], [-34, -118], [30, -134], [-4, -122]] as const).map(([x, y]) => <At x={x} y={y}><circle r="9" fill="#f08a2c" /><path d="M-5-7L0-4L5-7L0-10Z" fill={GREEN} /></At>)}
  </>
);

/** The garden wall of river stones under its own little roof, from the hall to the far ends of wide screens. */
const Wall = () => (
  <Both>
    <rect x="214" y="384" width="1900" height="74" fill="#e4d6bd" />
    <path d={range(47).map((i) => `M${226 + i * 40} 402h20M${246 + i * 40} 418h20M${226 + i * 40} 434h20`).join("")} stroke="#b3a48c" stroke-width="9" stroke-linecap="round" />
    <path d="M206 370H2114V388H206Z" fill={TILE} /><path d={range(96).map((i) => `M${214 + i * 20} 371V387`).join("")} stroke="#5d6f86" stroke-width="3" /><path d="M206 364H2114V372H206Z" fill={NIGHT} />
  </Both>
);

/** Korea: a hall with a painted beam between mountains; the folding screen in it comes with the people (see koreaProps). */
export const korea: Sheet[] = [
  { depth: 1, art: <><Ridge y={300} height={150} step={620} fill="#a9c6dc" /><Ridge y={360} height={110} step={430} fill="#86abc6" /></> },
  {
    depth: 2,
    art: (
      <Both>
        {range(3).map((i) => <At x={500 + i * 620} y={398}><rect x="-120" y="-112" width="240" height="112" fill={HANJI} /><path d="M-116-110V0M116-110V0M-40-110V0M40-110V0" stroke={RED} stroke-width="11" /><rect x="-130" y="-118" width="260" height="12" fill={JADE} /><Roof half={150} y={-112} /></At>)}
        {range(6).map((i) => <At x={300 + i * 310} y={400} s={i % 2 ? 1.05 : 0.95}>{i % 2 ? <Pine /> : <Persimmon />}</At>)}
        <Wall />
      </Both>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <rect x="-206" y="150" width="412" height="288" fill="#e9dcc3" />
        <path d={range(9).map((i) => `M${-184 + i * 46} 172V436`).join("")} stroke="#d3c2a2" stroke-width="3" />
        <Both><rect x="190" y="156" width="18" height="284" fill={RED} /><rect x="186" y="428" width="26" height="14" fill="#c9c3b6" /></Both>
        <rect x="-222" y="146" width="444" height="22" fill={JADE} />
        {range(15).map((i) => <At x={(i - 7) * 29.5} y={157}><path d="M-12 0L0-8L12 0L0 8Z" fill={i % 2 ? SCARLET : YELLOW} stroke={WHITE} stroke-width="1.5" /><circle r="3" fill={i % 2 ? YELLOW : BLUE} /></At>)}
        <Roof half={232} y={146} rows={19} />
        <path d="M-226 438H226L238 458H-238Z" fill={WOOD} /><path d="M-230 446H230" stroke="#a87a55" stroke-width="3" />
      </>
    ),
  },
  {
    depth: 5,
    art: (
      <>
        <Ground y={452} fill="#74ac8c" /><Ridge y={476} height={16} step={180} fill="#4f8f75" />
        <Both>{range(19).map((i) => <Bloom x={206 + i * 100} y={476 - (i % 3) * 8} s={i % 2 ? 1.05 : 1.4} step={i} petal={i % 3 === 1 ? WHITE : undefined} leaves />)}</Both>
      </>
    ),
  },
];

const PANEL = 54;
const LEAN = 4.7;

/** One leaf of the sun, moon and five peaks painting. */
const Peaks = ({ at, side }: { at: number; side: number }) => {
  const top = [58, 84, 74][at] ?? 80;
  return (
    <>
      <rect x="7" y="20" width="40" height="178" fill="#23507d" />
      {at === 1 && <circle cx="27" cy="46" r="11" fill={side > 0 ? "#e2402f" : WHITE} />}
      <path d={`M7 160L${20 - at * 2} ${top + 26}L27 ${top}L${35 + at * 2} ${top + 30}L47 160Z`} fill="#2f9a78" /><path d={`M27 ${top}L20 ${top + 40}L27 ${top + 60}L24 160M27 ${top + 8}L36 ${top + 48}L33 160`} fill="none" stroke={YELLOW} stroke-width="1.6" />
      {at === 0 && <path d="M27 112V160" stroke={WHITE} stroke-width="5" />}
      {at === 2 && <><path d="M31 166C28 144 36 134 30 116" fill="none" stroke={RED} stroke-width="5" /><path d="M14 122Q30 100 46 122ZM16 142Q28 126 42 142Z" fill={GREEN} /></>}
      {range(4).map((row) => <path d={`M7 ${168 + row * 9}q5-9 10 0t10 0t10 0t10 0V198H7Z`} fill={row % 2 ? "#cfe6f2" : BLUE} stroke={WHITE} stroke-width="1" />)}
    </>
  );
};

/** One leaf of a peony screen, the painting behind a bride and groom. */
const Peonies = ({ at }: { at: number }) => (
  <>
    <rect x="7" y="20" width="40" height="178" fill="#fdf1d8" /><path d={`M26 198C${at % 2 ? 12 : 40} 150 ${at % 2 ? 42 : 12} 110 27 50`} fill="none" stroke={GREEN} stroke-width="3" />
    {([[27, 48, 0.72], [18, 92, 0.6], [35, 128, 0.68]] as const).map(([x, y, s], i) => <At x={at % 2 ? 54 - x : x} y={y}><At x={0} y={6} r={120} s={0.42}><Leaf fill={GREEN} /></At><At x={0} y={6} r={-120} s={0.42}><Leaf fill="#3d8a72" /></At><g transform={`scale(${s})`}><Flower petals={8} petal={(i + at) % 2 ? "#e4506c" : "#f79ab4"} heart={(i + at) % 2 ? "#f79ab4" : ROSE} edge={ROSE} /></g></At>)}
    <path d="M7 198V176Q14 164 20 176Q26 158 34 174Q42 168 47 180V198Z" fill="#5c8fb4" />
  </>
);

/** Three leaves of the folding screen. Each leaf carries the next, so they open like the real one. */
function Leaves({ at = 0, side, couple }: { at?: number; side: number; couple: boolean }) {
  const down = at % 2 === 0;
  return (
    <g class="daun-sekat">
      <g transform={`skewY(${down ? 5 : -5})`}>
        <rect width={PANEL} height="244" fill={NIGHT} /><rect x="3" y="3" width={PANEL - 6} height="238" fill={couple ? (down ? SCARLET : "#a81f31") : down ? JADE : "#19675c"} />
        {couple ? <Peonies at={at} /> : <Peaks at={at} side={side} />}
        <rect x="7" y="204" width="40" height="30" fill={couple ? YELLOW : HANJI} /><path d="M27 208L38 219L27 230L16 219ZM11 208L16 213M43 208L38 213M11 230L16 225M43 230L38 225" fill="none" stroke={couple ? SCARLET : JADE} stroke-width="2.5" />
      </g>
      {at < 2 && <g transform={`translate(${PANEL} ${down ? LEAN : -LEAN})`}><Leaves at={at + 1} side={side} couple={couple} /></g>}
    </g>
  );
}

const Screen = ({ couple }: { couple: boolean }) => (
  <g transform="translate(0 194)"><Leaves side={1} couple={couple} /><g transform="scale(-1 1)"><Leaves side={-1} couple={couple} /></g></g>
);

/** A magpie, who brings good news; feet at 0,0, looking to the right. */
const Magpie = () => (
  <>
    <path d="M-14-12L-52-2L-46-9L-16-18Z" fill={NAVY} /><path d="M-4 0V-8M4 0V-8" stroke={INK} stroke-width="2" />
    <path d="M-20-14C-14-32 10-34 18-24C16-10 2-4-8-6Q-16-8-20-14Z" fill={INK} /><path d="M-10-7Q4-4 13-14Q2-18-10-7Z" fill={WHITE} /><circle cx="18" cy="-29" r="9" fill={INK} /><path d="M25-32L37-28L25-26Z" fill="#59636f" /><circle cx="20" cy="-31" r="2" fill={WHITE} />
    <path class="kepak" d="M4-24C-12-42-34-38-40-26C-26-22-10-14 2-16Z" fill={NAVY} stroke={WHITE} stroke-width="1.5" />
  </>
);

const Face = ({ blush = "#f29a8f", dots = false }: { blush?: string; dots?: boolean }) => (
  <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" /><path d="M-3 4Q0 7 3 4" fill="none" stroke={SCARLET} stroke-width="1.8" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r={dots ? 2 : 2.3} fill={blush} /><circle cx="8.5" cy="2.5" r={dots ? 2 : 2.3} fill={blush} />{dots && <circle cy="-9" r="1.6" fill={blush} />}</>
);

/** In the robe of an official, as grooms may wear for a day; feet at 0,0 and 150 high. */
const Groom = () => (
  <>
    <path d="M-15-5H-2V2H-18ZM2-5H15L18 2H2Z" fill={INK} /><path d="M-20-106Q0-114 20-106L28-5Q0 0-28-5Z" fill={NAVY} /><path d="M12-100L20-6" stroke="#1b2f52" stroke-width="3" />
    <path d="M-20-106C-40-92-46-66-42-46L-8-50V-72ZM20-106C40-92 46-66 42-46L8-50V-72Z" fill="#31507f" /><path d="M-42-46L-8-50V-56L-42-53ZM42-46L8-50V-56L42-53Z" fill={WHITE} />
    <rect x="-11" y="-98" width="22" height="22" fill={GOLD} /><path d="M-7-80Q0-96 7-86M-7-88L0-84L7-92" fill="none" stroke={WHITE} stroke-width="2.4" stroke-linecap="round" /><rect x="-26" y="-70" width="52" height="7" rx="3" fill={SCARLET} stroke={YELLOW} stroke-width="1.5" />
    <path d="M-8-108L0-100L8-108" fill="none" stroke={WHITE} stroke-width="4" /><rect x="-5" y="-116" width="10" height="9" fill="#e3b58f" /><circle cy="-125" r="14" fill={SKIN} />
    <path d="M-15-128Q0-134 15-128V-138H-15Z" fill={INK} /><path d="M-11-137Q-11-154 0-154T11-137Z" fill={INK} /><path d="M-14-134C-24-142-38-140-40-132C-34-126-22-128-14-130ZM14-134C24-142 38-140 40-132C34-126 22-128 14-130Z" fill={INK} opacity=".88" /><g transform="translate(0 -121)"><Face /></g>
  </>
);

/** In a green wedding robe with striped sleeves and the small jokduri crown. */
const Bride = () => (
  <>
    <path d="M-20-80H20L42-4Q0 4-42-4Z" fill={SCARLET} /><path d="M-42-4Q0 4 42-4L40-13Q0-5-40-13Z" fill={YELLOW} />
    <path d="M-19-106Q0-114 19-106L30-26Q0-18-30-26Z" fill="#1f8a5a" /><path d="M-30-26Q0-18 30-26" fill="none" stroke={YELLOW} stroke-width="4" />{([[-12, -40], [12, -40], [0, -34]] as const).map(([x, y]) => <circle cx={x} cy={y} r="4" fill={YELLOW} />)}
    <Both><path d="M19-106C34-98 44-80 44-58L22-52L8-70Z" fill="#1f8a5a" />{SAEKDONG.slice(0, 5).map((tone, i) => <path d={`M${44 - i * 7} ${-60 + i * 1.6}L${37 - i * 7} ${-58.4 + i * 1.6}L${35 - i * 6.4} ${-76 + i}L${41 - i * 6.4} ${-78 + i}Z`} fill={tone} />)}<path d="M44-60L7-52L7-40L44-46Z" fill={WHITE} stroke="#dcd6c8" /></Both>
    <path d="M-8-109L2-94L9-109" fill="none" stroke={WHITE} stroke-width="4.5" /><path d="M0-94L-4-62M2-94L8-66" stroke={SCARLET} stroke-width="4.5" />
    <rect x="-5" y="-116" width="10" height="9" fill="#e3b58f" /><path d="M-16-124C-18-146 18-146 16-124Q14-112 9-112H-9Q-14-112-16-124Z" fill={INK} /><circle cy="-123" r="12.5" fill={SKIN} /><path d="M-12-127Q0-146 12-127Q0-136-12-127Z" fill={INK} />
    <path d="M-26-114H26" stroke={GOLD} stroke-width="4" stroke-linecap="round" /><circle cx="-28" cy="-114" r="4" fill={SCARLET} /><circle cx="28" cy="-114" r="4" fill={SCARLET} /><path d="M-22-112L-24-76M22-112L24-76" stroke={SCARLET} stroke-width="5" /><circle cy="-123" r="12.5" fill={SKIN} /><path d="M-12.5-125Q-8-136 0-136T12.5-125Q6-131 0-131T-12.5-125Z" fill={INK} />
    <path d="M-10-138L-8-150H8L10-138Z" fill={INK} /><path d="M-8-144H8" stroke={YELLOW} stroke-width="3" stroke-dasharray="3 2" /><circle cy="-152" r="3.5" fill={SCARLET} /><g transform="translate(0 -120)"><Face blush={SCARLET} dots /></g>
  </>
);

/** A wooden wedding goose in its wrapping cloth, looking to the right. */
const Goose = ({ cloth }: { cloth: string }) => <><path d="M-20-6C-22-18-8-20 0-16C8-14 8-26 14-30C22-32 26-24 22-18C20-6 12 0 0 0H-12Q-18 0-20-6Z" fill="#c98f5a" /><path d="M24-27L33-24L24-21Z" fill={YELLOW} /><circle cx="18" cy="-25" r="1.8" fill={INK} /><path d="M-16-4C-14-16 4-18 8-8Q0 0-10 0Z" fill={cloth} /><path d="M-12-6Q-4-12 4-7" fill="none" stroke={YELLOW} stroke-width="2" /></>;

/** A player of a farmers' band: white clothes, dark vest and three sashes; feet at 0,0, 135 high. */
function Player({ children, hat }: { children?: Child; hat?: Child }) {
  return (
    <>
      <path d="M-14-46L-17-6M14-46L17-6" stroke={WHITE} stroke-width="18" stroke-linecap="round" /><path d="M-17-10L-17-4M17-10L17-4" stroke={BLUE} stroke-width="17" /><path d="M-26 0H-12M12 0H26" stroke={INK} stroke-width="7" stroke-linecap="round" />
      <path d="M-19-92Q0-100 19-92L22-38Q0-32-22-38Z" fill={WHITE} /><path d="M-16-93L-4-95L-5-44L-20-44ZM16-93L4-95L5-44L20-44Z" fill={NAVY} /><path d="M-16-92L18-50" stroke={SCARLET} stroke-width="6" /><path d="M16-92L-18-50" stroke={YELLOW} stroke-width="6" /><path d="M-21-48Q0-42 21-48" fill="none" stroke={BLUE} stroke-width="8" /><path d="M-15-46L-22-18M15-46L22-18" stroke={SCARLET} stroke-width="5" />
      {children}
      <rect x="-5" y="-101" width="10" height="9" fill="#e3b58f" /><circle cy="-110" r="14" fill={SKIN} /><path d="M-14-112Q0-124 14-112Q14-126 0-126T-14-112Z" fill={INK} /><path d="M-14-113Q0-122 14-113" fill="none" stroke={WHITE} stroke-width="5" /><g transform="translate(0 -106)"><Face /></g>{hat}
    </>
  );
}

/** Janggu, the hourglass drum, across the player's waist. */
const Drummer = () => (
  <Player hat={<><circle cx="-9" cy="-124" r="7" fill={SCARLET} /><circle cx="3" cy="-129" r="8" fill={YELLOW} /><circle cx="12" cy="-122" r="6" fill="#ee8fb0" /></>}>
    <path d="M-40-66C-20-62-10-54 0-54S20-62 40-66V-26C20-30 10-38 0-38S-20-30-40-26Z" fill={SCARLET} /><path d="M-38-62L-6-52L-38-46L-6-42L-38-30M38-62L6-52L38-46L6-42L38-30" fill="none" stroke={WHITE} stroke-width="1.8" /><ellipse cx="-40" cy="-46" rx="7" ry="22" fill={HANJI} stroke={WOOD} stroke-width="3" /><ellipse cx="40" cy="-46" rx="7" ry="22" fill={HANJI} stroke={WOOD} stroke-width="3" />
    <g transform="translate(-17 -84)"><g class="tabuh"><path d="M0 0L-22 20" stroke={WHITE} stroke-width="11" stroke-linecap="round" /><path d="M-22 20L-38 36" stroke={GOLD} stroke-width="4" stroke-linecap="round" /><circle cx="-23" cy="21" r="5" fill={SKIN} /></g></g><g transform="translate(17 -84) scale(-1 1)"><g class="tabuh tabuh-balas"><path d="M0 0L-22 20" stroke={WHITE} stroke-width="11" stroke-linecap="round" /><path d="M-22 20L-38 36" stroke={GOLD} stroke-width="4" stroke-linecap="round" /><circle cx="-23" cy="21" r="5" fill={SKIN} /></g></g>
  </Player>
);

/** Kkwaenggwari, the small brass gong that leads the band. */
const Gong = () => (
  <Player hat={<><path d="M-20-120H20L12-126H-12Z" fill={INK} /><path d="M-10-126Q0-140 10-126Z" fill={INK} /><circle cy="-136" r="5" fill={SCARLET} /></>}>
    <path d="M17-84L34-66" stroke={WHITE} stroke-width="11" stroke-linecap="round" /><circle cx="42" cy="-62" r="17" fill={YELLOW} stroke={GOLD} stroke-width="4" /><circle cx="42" cy="-62" r="7" fill={GOLD} /><path d="M42-79V-90" stroke={SCARLET} stroke-width="3" />
    <g transform="translate(-17 -84)"><g class="tabuh tabuh-gong"><path d="M0 0L14 16L32 14" fill="none" stroke={WHITE} stroke-width="11" stroke-linecap="round" stroke-linejoin="round" /><path d="M34 14L52 20" stroke={WOOD} stroke-width="4" /><circle cx="53" cy="20" r="4" fill={SCARLET} /></g></g>
  </Player>
);

/** The sangmo dancer keeps a long paper ribbon turning with nothing but the head. */
const RibbonDancer = () => (
  <g class="jingkat">
    <Player hat={<><path d="M-21-119H21L13-125H-13Z" fill={INK} /><path d="M-11-125Q0-140 11-125Z" fill={INK} /><path d="M0-134V-146" stroke={GOLD} stroke-width="3" /></>}>
      <path d="M-18-84L-48-98M18-84L48-98" stroke={WHITE} stroke-width="12" stroke-linecap="round" /><path d="M-46-97L-58-103M46-97L58-103" stroke={BLUE} stroke-width="11" /><circle cx="-62" cy="-105" r="5.5" fill={SKIN} /><circle cx="62" cy="-105" r="5.5" fill={SKIN} />
    </Player>
    <g transform="translate(0 -146) scale(1 .4)"><g class="sangmo"><path d="M0 0C34-34 74-26 88 6A90 90 0 1 1-56-70" fill="none" stroke={WHITE} stroke-width="11" stroke-linecap="round" /><path d="M0 0C34-34 74-26 88 6A90 90 0 1 1-56-70" fill="none" stroke="#ee8fb0" stroke-width="3" stroke-linecap="round" /></g></g>
  </g>
);

/** A girl in hanbok with a braid; feet at 0,0 and 122 high. */
const Girl = ({ skirt, top, bow }: { skirt: string; top: string; bow: string }) => (
  <>
    <path d="M-12-3H-3M3-3H12" stroke={WHITE} stroke-width="8" stroke-linecap="round" /><path d="M-12-74H12C24-56 36-30 38-12Q0 2-38-12C-36-30-24-56-12-74Z" fill={skirt} /><path d="M-6-70L-16-8M0-70V-5M6-70L16-8" stroke="#000" stroke-width="1.6" opacity=".14" /><path d="M-38-12Q0 2 38-12L36-20Q0-6-36-20Z" fill={WHITE} opacity=".55" />
    <path d="M-16-92Q0-99 16-92L15-68H-15Z" fill={top} /><path d="M-15-90C-34-88-46-94-54-104L-44-112C-36-102-26-102-14-104ZM15-90C34-88 46-94 54-104L44-112C36-102 26-102 14-104Z" fill={top} /><path d="M-54-104L-44-112L-48-116L-58-108ZM54-104L44-112L48-116L58-108Z" fill={bow} /><circle cx="-55" cy="-114" r="5" fill={SKIN} /><circle cx="55" cy="-114" r="5" fill={SKIN} />
    <path d="M-7-95L2-80L8-95" fill="none" stroke={WHITE} stroke-width="4" /><path d="M2-80L-4-46M3-80L10-54" stroke={bow} stroke-width="5" stroke-linecap="round" />
    <path d="M12-104C24-96 18-82 24-72" fill="none" stroke={INK} stroke-width="7" stroke-linecap="round" /><path d="M20-74L30-74L28-58L18-60Z" fill={bow} /><rect x="-5" y="-102" width="10" height="8" fill="#e3b58f" /><circle cy="-110" r="14.5" fill={SKIN} /><path d="M-15-108C-18-132 18-132 15-108Q12-120 0-124Q-12-120-15-108Z" fill={INK} /><circle cx="-10" cy="-121" r="3.4" fill={bow} /><g transform="translate(0 -107)"><Face /></g>
  </>
);

/** Neolttwigi, the standing seesaw: one lands, the other flies up. */
const Seesaw = () => (
  <>
    <ellipse cy="488" rx="26" ry="15" fill="#d8b25e" /><path d="M-22 482Q0 474 22 482M-25 489H25" fill="none" stroke="#b08a3a" stroke-width="3" />
    <g transform="translate(0 470)"><g class="papan"><rect x="-150" y="-6" width="300" height="12" rx="4" fill={WOOD} /><path d="M-144-3H144" stroke="#b98a62" stroke-width="3" /></g></g>
    <At x={-112} y={464}><g class="lompat"><Girl skirt={SCARLET} top={YELLOW} bow={JADE} /></g></At><g transform="translate(112 464) scale(-1 1)"><g class="lompat lompat-balas"><Girl skirt={BLUE} top={PINK} bow={ROSE} /></g></g>
  </>
);

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** The folding screen with a couple at their wedding table, a farmers' band, or two girls on a seesaw before it. */
export function koreaProps(occasion: string): Child {
  const couple = COUPLES.includes(occasion);
  return (
    <>
      <Both><At x={176} y={168}><SilkLantern step={2} /></At></Both>
      <Screen couple={couple} />
      <At x={-96} y={71} s={0.8}><g class="murai"><Magpie /></g></At><g transform="translate(96 71) scale(-.8 .8)"><g class="murai murai-dua"><Magpie /></g></g>
      {couple ? (
        <>
          <At x={-88} y={488} s={1.06}><g class="hormat"><Groom /></g></At><g transform="translate(88 488) scale(-1.06 1.06)"><g class="hormat"><Bride /></g></g>
          <path d="M-36 452H36V461H-36Z" fill={SCARLET} /><path d="M-30 461L-34 488M30 461L34 488M-32 472H32" stroke="#8f1d2b" stroke-width="6" /><At x={-17} y={453} s={1}><Goose cloth={SCARLET} /></At><g transform="translate(17 453) scale(-1 1)"><Goose cloth={BLUE} /></g>
        </>
      ) : !occasion || MERRY.includes(occasion) ? (
        <><At x={-122} y={488} s={0.96}><Drummer /></At><g transform="translate(122 488) scale(-.96 .96)"><Gong /></g><At x={0} y={490} s={1.06}><RibbonDancer /></At></>
      ) : (
        <Seesaw />
      )}
    </>
  );
}

const PATCHES = ["#f6d3e2", "#fbe7b0", "#bfe0d4", "#e58fa9", "#a9c9e6", "#fff8e8", "#8fc4b3", "#f3c98a"];
const patch = (n: number) => PATCHES[(n * 5 + (n % 3) * 2) % PATCHES.length] ?? PINK;

/** Jogakbo: a wrapping cloth pieced from scraps, hung like a curtain. */
export const koreaValance = (
  <svg viewBox="-1200 0 2400 96" preserveAspectRatio="xMidYMin slice">
    {range(31).map((i) => {
      const x = (i - 15) * 80 - 40;
      const cut = 24 + ((i * 7) % 4) * 6;
      return (
        <g stroke={WHITE} stroke-width="2.5" stroke-linejoin="round">
          <path d={`M${x} 0H${x + cut}V30H${x}Z`} fill={patch(i * 4)} /><path d={`M${x + cut} 0H${x + 80}V22H${x + cut}Z`} fill={patch(i * 4 + 1)} />
          <path d={`M${x} 30H${x + cut}V54H${x}Z`} fill={patch(i * 4 + 2)} /><path d={`M${x + cut} 22H${x + 80}V54H${x + cut}Z`} fill={patch(i * 4 + 3)} /><path d={`M${x} 54H${x + 80}L${x + 40} 76Z`} fill={patch(i * 4 + 5)} />
        </g>
      );
    })}
    {range(16).map((i) => <At x={(i - 7.5) * 160 + 40} y={74}><g class={`jumbai step-${(i * 3) % 8}`}><path d="M0 0V4" stroke={GOLD} stroke-width="2" /><circle cy="6" r="4" fill={i % 2 ? JADE : SCARLET} /><path d="M-3 10H3L4 24H-4Z" fill={i % 2 ? JADE : SCARLET} /></g></At>)}
  </svg>
);

/** Maedeup: cords knotted on both sides of a rose of Sharon, with tassels. */
const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both>
      <g fill="none" stroke={ROSE} stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
        <path class="simpul" pathLength="1" d="M20 28H44L58 14L72 28L58 42L44 28M58 14Q58 2 66 6T58 14M58 42Q58 54 66 50T58 42M72 28H104" />
        <path class="simpul" pathLength="1" d="M51 21L65 35M65 21L51 35" stroke={GOLD} stroke-width="2.4" />
      </g>
      <circle cx="108" cy="28" r="4.5" fill={GOLD} /><g class="jumbai"><path d="M105 33H111L113 54H103Z" fill={ROSE} /><path d="M105 38H111" stroke={YELLOW} stroke-width="2.5" /></g>
    </Both>
    <Bloom x={0} y={28} s={1.15} />
  </svg>
);

/** A rose of Sharon pressed into wax. */
const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      {range(5).map((i) => <path d="M0-5C-13-9-12-21-4-20Q0-17 4-20C12-21 13-9 0-5M0-8V-14" transform={`rotate(${i * 72})`} />)}<circle r="3.6" /><path d="M2-2L7-8" />
    </g>
  </svg>
);

/** The stripes of a festive sleeve. */
const band = (
  <svg viewBox="-1200 0 2400 48" preserveAspectRatio="xMidYMid slice" class="h-12 w-full">
    {range(100).map((i) => <rect x={-1200 + i * 24} width="24.5" height="48" fill={SAEKDONG[i % SAEKDONG.length]} />)}
    <path d="M-1200 2.5H1200M-1200 45.5H1200" stroke={GOLD} stroke-width="5" />
  </svg>
);

const Jar = ({ x, s = 1, tone = "#7a4a34" }: { x: number; s?: number; tone?: string }) => <At x={x} y={166} s={s}><path d="M-15 0C-32-18-30-44-15-52H15C30-44 32-18 15 0Z" fill={tone} /><path d="M-22-34Q0-26 22-34" fill="none" stroke="#a87a55" stroke-width="3" /><path d="M-19-52H19L15-60H-15Z" fill="#5b3324" /><circle cy="-62" r="4" fill="#5b3324" /></At>;

/** The yard behind the house: jars of sauce by the wall and fruit left on the tree for the magpies. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <Ridge y={120} height={70} step={520} fill="#cfe1ee" /><Ridge y={142} height={48} step={380} fill="#a9c6dc" />
    <Both><At x={330} y={68} s={0.6}><path d="M-124-8H124V20H-124Z" fill={HANJI} /><path d="M-116-8V20M-40-8V20M40-8V20M116-8V20" stroke={RED} stroke-width="11" /><Roof half={150} y={0} /></At></Both>
    <g transform="translate(0 -300)"><Wall /></g><rect x="-216" y="84" width="432" height="74" fill="#e4d6bd" /><path d={range(11).map((i) => `M${-206 + i * 40} 102h20M${-190 + i * 40} 118h20M${-206 + i * 40} 134h20`).join("")} stroke="#b3a48c" stroke-width="9" stroke-linecap="round" /><path d="M-216 70H216V88H-216Z" fill={TILE} /><path d={range(22).map((i) => `M${-210 + i * 20} 71V87`).join("")} stroke="#5d6f86" stroke-width="3" /><path d="M-216 64H216V72H-216Z" fill={NIGHT} />
    <Ground y={150} fill="#74ac8c" /><At x={-128} y={164} s={0.94}><Persimmon /></At><At x={104} y={64} s={0.72}><g class="murai"><Magpie /></g></At><g transform="translate(190 64) scale(-.72 .72)"><g class="murai murai-dua"><Magpie /></g></g>
    <Jar x={-54} s={0.9} /><Jar x={62} s={0.86} tone="#8a5a3a" /><Jar x={4} s={1.18} /><Jar x={112} s={0.62} /><Jar x={-20} s={0.5} tone="#8a5a3a" />
    <Ridge y={176} height={12} step={160} fill="#4f8f75" /><Both>{range(4).map((i) => <Bloom x={196 + i * 64} y={172 - (i % 2) * 6} s={i % 2 ? 0.7 : 0.9} step={i} petal={i % 2 ? WHITE : undefined} leaves />)}</Both>
  </svg>
);

const Corner = ({ x, y }: { x: number; y: number }) => <><Bloom x={x} y={y} s={1.7} step={2} leaves /><Bloom x={x + 40} y={y + 14} s={1.05} step={3} petal={WHITE} /></>;

/** An arched garden gate of cut stone under a tiled roof. */
const gate = {
  name: "korea-gate",
  box: "0 0 300 400",
  art: (
    <>
      <rect x="24" y="76" width="252" height="316" fill="#e4d6bd" /><path d="M24 116H70M24 156H50M24 196H46M24 236H46M24 276H46M24 316H46M24 356H46M276 116H230M276 156H250M276 196H254M276 236H254M276 276H254M276 316H254M276 356H254" stroke="#b3a48c" stroke-width="3" />
      <path d="M46 392V214A104 104 0 0 1 254 214V392Z" fill={RED} /><path d="M52 392V214A98 98 0 0 1 248 214V392Z" fill={YELLOW} /><path d="M12 384H288V398H12Z" fill="#c9c3b6" />
    </>
  ),
  over: (
    <>
      <rect x="18" y="80" width="264" height="14" fill={JADE} />{range(9).map((i) => <path d={`M${34 + i * 29} 81L${43 + i * 29} 87L${34 + i * 29} 93L${25 + i * 29} 87Z`} fill={i % 2 ? SCARLET : YELLOW} />)}
      <g transform="translate(150 0)"><Roof half={122} y={86} /></g><At x={36} y={94}><SilkLantern step={1} /></At><At x={264} y={94}><SilkLantern step={3} /></At>
      <Corner x={40} y={366} /><g transform="translate(300 0) scale(-1 1)"><Corner x={40} y={366} /></g>
    </>
  ),
};

/** The middle leaf of a small folding screen. */
const screen = {
  name: "korea-screen",
  box: "0 0 300 380",
  art: (
    <>
      <path d="M50 14L4 34V372L50 356ZM250 14L296 34V372L250 356Z" fill={NIGHT} /><path d="M46 24L10 40V362L46 350ZM254 24L290 40V362L254 350Z" fill="#19675c" />{[62, 122, 182, 242, 302].map((y) => <><path d={`M28 ${y}L38 ${y + 18}L28 ${y + 36}L18 ${y + 22}Z`} fill={YELLOW} /><path d={`M272 ${y}L262 ${y + 18}L272 ${y + 36}L282 ${y + 22}Z`} fill={YELLOW} /></>)}
      <rect x="48" y="12" width="204" height="346" fill={NIGHT} /><rect x="52" y="16" width="196" height="338" fill={JADE} /><rect x="62" y="28" width="176" height="256" fill={YELLOW} />
      <rect x="62" y="296" width="176" height="48" fill={HANJI} /><path d={range(5).map((i) => `M${80 + i * 35} 302L${96 + i * 35} 320L${80 + i * 35} 338L${64 + i * 35} 320Z`).join("")} fill="none" stroke={SCARLET} stroke-width="3" />
    </>
  ),
  over: <Corner x={56} y={330} />,
};

/** A moon jar, round and plain. */
const jar = {
  name: "korea-jar",
  box: "0 0 300 320",
  art: (
    <>
      <path d="M100 8H200L194 38C262 58 292 112 290 172C288 232 250 280 192 298L196 314H104L108 298C50 280 12 232 10 172C8 112 38 58 106 38Z" fill={WHITE} stroke="#b9cad8" stroke-width="3" /><path d="M106 38Q150 48 194 38M108 298Q150 306 192 298" fill="none" stroke="#b9cad8" stroke-width="3" />
      <path d="M272 120C284 180 262 240 214 272" fill="none" stroke="#dbe6ee" stroke-width="12" stroke-linecap="round" /><circle cx="150" cy="168" r="106" fill="none" stroke={BLUE} stroke-width="3" />
    </>
  ),
  over: <><path d="M288 286C262 296 236 286 214 296" fill="none" stroke="#5b3d31" stroke-width="5" stroke-linecap="round" /><Bloom x={252} y={266} s={1.7} step={2} leaves /><Bloom x={214} y={290} s={1.1} step={3} petal={WHITE} /></>,
};

/** A photo on a wrapping cloth pieced from scraps. */
const cloth = {
  name: "korea-cloth",
  box: "0 0 300 300",
  art: (
    <g stroke={WHITE} stroke-width="3" stroke-linejoin="round">
      {[0, 90, 180, 270].map((r, side) => <g transform={`rotate(${r} 150 150)`}><path d="M4 4H54V54H4Z" fill={patch(side + 6)} /><path d="M4 4L54 54H4Z" fill={patch(side + 11)} />{([[54, 62], [116, 44], [160, 86]] as const).map(([x, w], i) => <><path d={`M${x} 4H${x + w}V30H${x}Z`} fill={patch(side * 3 + i * 2 + 1)} /><path d={`M${x} 30H${x + w}V54H${x}Z`} fill={patch(side * 3 + i * 2 + 4)} /></>)}</g>)}
    </g>
  ),
  over: <><Bloom x={262} y={258} s={1.8} step={2} leaves /><Bloom x={222} y={278} s={1.1} step={3} petal={WHITE} /></>,
};

/** In the hall of a hanok. */
const hall = {
  name: "korea-hall",
  box: "0 0 300 230",
  art: <><rect x="26" y="86" width="248" height="124" fill={HANJI} /><rect x="42" y="104" width="216" height="98" fill={WOOD} /><path d="M6 206H294V224H6Z" fill="#c9c3b6" /><path d="M6 206H294" stroke={WOOD} stroke-width="6" /></>,
  over: (
    <>
      {[24, 262].map((x) => <rect x={x} y="96" width="14" height="110" fill={RED} />)}<rect x="16" y="90" width="268" height="13" fill={JADE} />{range(9).map((i) => <path d={`M${34 + i * 29} 91L${43 + i * 29} 96L${34 + i * 29} 102L${25 + i * 29} 96Z`} fill={i % 2 ? SCARLET : YELLOW} />)}
      <g transform="translate(150 0)"><Roof half={126} y={92} /></g><At x={52} y={102} s={0.8}><SilkLantern step={1} /></At><At x={248} y={102} s={0.8}><SilkLantern step={3} /></At><Bloom x={24} y={206} s={1.1} step={2} leaves /><Bloom x={276} y={206} s={1.1} step={4} petal={WHITE} leaves />
    </>
  ),
};

/** Inside of the Korean theme, as src/views/scenes/body.tsx asks of every theme. */
export const KOREA_BODY = { heading, seal, band, ending, frames: { arch: gate, portrait: screen, circle: jar, polaroid: cloth, wide: hall } };
