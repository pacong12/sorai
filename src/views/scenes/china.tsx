import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, type Sheet } from "./kit";

const RED = "#c8202b";
const LACQUER = "#a3121c";
const WINE = "#7a0c14";
const DARK = "#4d070c";
const FLAME = "#ff5a45";
const GOLD = "#f2c14e";
const AMBER = "#c98a1c";
const PALE = "#fbdc8a";
const CREAM = "#fff3dd";
const JADE = "#1f8a6b";
const TEAL = "#2a6f86";
const INK = "#2a1416";
const SKIN = "#f5cfa8";
const PINK = "#ff8fa3";

type Tones = { petal?: string; inner?: string };

/** Peony, the flower of good fortune: ruffled petals around a gold heart. Radius about 31. */
export function Peony({ petal = "#e4506c", inner = RED }: Tones) {
  return (
    <>
      {range(8).map((i) => <path d="M0 0C-17-8-17-26-8-30Q-4-34 0-30Q4-34 8-30C17-26 17-8 0 0Z" fill={petal} stroke={inner} stroke-width=".8" transform={`rotate(${i * 45})`} />)}
      {range(6).map((i) => <path d="M0 0C-11-5-11-18-5-20Q0-23 5-20C11-18 11-5 0 0Z" fill={inner} transform={`rotate(${i * 60 + 20})`} />)}
      {range(5).map((i) => <circle cy="-7" r="4.5" fill={petal} transform={`rotate(${i * 72})`} />)}
      <circle r="5" fill={GOLD} />
    </>
  );
}
const LIGHT: Tones = { petal: "#fde8dd", inner: "#ffa9b6" };
const ROSY: Tones = { petal: PINK, inner: "#e4506c" };

const Mudan = ({ x, y, s = 1, step = 0, tones = {}, leaves = false }: { x: number; y: number; s?: number; step?: number; tones?: Tones; leaves?: boolean }) => (
  <At x={x} y={y}>
    {leaves && <>{([[-112, JADE], [108, "#2b9b78"], [-70, "#2b9b78"], [72, JADE]] as const).map(([r, fill]) => <At x={0} y={6} r={r} s={1.05 * s}><Leaf fill={fill} /></At>)}</>}
    <g class={`mudan step-${step % 8}`}><g transform={`scale(${s})`}><Peony {...tones} /></g></g>
  </At>
);

/** Xiangyun, the lucky cloud with curled heads. About 190 wide. */
const Cloud = ({ fill, line }: { fill: string; line: string }) => (
  <>
    <path d="M-92 30C-112 30-112 2-88 2C-92-22-58-32-46-12C-42-44 2-46 8-18C22-38 58-30 54-4C76-12 100 4 90 22Q88 30 78 30Z" fill={fill} />
    <path d="M-84 20C-96 14-86 4-78 11M-48 22C-70 14-58-12-40-4C-28 4-38 16-44 8M-2 22C-20 6 2-26 20-10C30 2 14 14 8 4M52 22C42 8 62-4 70 6C74 14 64 18 62 11" fill="none" stroke={line} stroke-width="4" stroke-linecap="round" />
  </>
);

/** Half of the joined 囍, built from bars so no font is needed. */
const HAPPINESS = ["M0 0H44V8H0Z", "M18-14H27V22H18Z", "M4 16H42V24H4Z", "M6 32H40V56H6ZM14 39V49H32V39Z", "M12 60H20L23 70H15ZM30 60H38L33 70H25Z", "M0 72H46V80H0Z", "M6 88H40V114H6ZM14 95V107H32V95Z"];

/** Papercut: both halves come from one folded sheet, so they open away from the fold. */
const Papercut = ({ children }: { children: Child }) => <><g class="papercut">{children}</g><g transform="scale(-1 1)"><g class="papercut">{children}</g></g></>;

const HappinessCut = () => <At x={0} y={-66} s={1.34}><Papercut>{HAPPINESS.map((d) => <path d={d} transform="translate(2 0)" fill={RED} fill-rule="evenodd" />)}</Papercut></At>;

/** A peony between leaves and scrolls, for occasions that are not a couple's. */
const FlowerCut = () => (
  <Papercut>
    <g fill={RED}>
      <path d="M0-58C24-62 42-46 38-26C58-20 58 6 38 14C36 34 18 40 0 38V26C14 26 26 20 24 6C38 2 38-14 26-18C28-34 16-44 0-42Z" />
      <path d="M0-34C14-34 18-22 12-14C22-8 18 8 8 8Q4 16 0 16V6C8 4 10-4 2-8C10-14 8-24 0-24Z" />
      <path d="M8 44C30 40 58 46 74 24C92 30 86 58 62 62C44 64 28 56 8 58ZM46 50Q62 50 72 38Q74 50 60 55Z" fill-rule="evenodd" />
      <path d="M44-40C54-62 78-66 92-50C84-34 62-28 44-40ZM58-44Q72-40 80-49Q70-55 58-44Z" fill-rule="evenodd" />
      <path d="M62-14C84-22 100-6 94 14C78 14 64 4 62-14ZM72-8Q76 4 87 6Q86-6 72-8Z" fill-rule="evenodd" />
      <path d="M0 60C10 66 14 78 0 92Z" /><path d="M0-66C10-74 10-86 0-96Z" />
    </g>
  </Papercut>
);

/** A paper lantern hanging from 0,0; about 40 wide and 78 high. It is dark until its candle is lit. */
const Lampion = ({ step = 0, s = 1 }: { step?: number; s?: number }) => (
  <g transform={`scale(${s})`}>
    <g class={`ayun step-${step % 8}`}>
      <path d="M0 0V10" stroke={AMBER} stroke-width="2" /><circle cy="30" r="38" fill="#ffb347" opacity=".2" class={`cahaya step-${step % 8}`} />
      <path d="M-10 12H10C24 14 27 24 27 31S24 48 10 50H-10C-24 48-27 38-27 31S-24 14-10 12Z" fill="#e23a2e" />
      <path d="M-10 12H10C24 14 27 24 27 31S24 48 10 50H-10C-24 48-27 38-27 31S-24 14-10 12Z" fill="#ff8a3c" class={`cahaya step-${step % 8}`} />
      <path d="M-5 12C-14 20-14 42-5 50M5 12C14 20 14 42 5 50" fill="none" stroke={PALE} stroke-width="1.6" />
      <path d="M-11 9H11V14H-11ZM-11 48H11V53H-11Z" fill={GOLD} /><path d="M0 53V60M-4 60H4L6 78H-6Z" stroke={GOLD} stroke-width="2" fill={GOLD} />
    </g>
  </g>
);

/** A garden pavilion with upturned eaves; foot at 0,0, 200 wide and 210 high. */
const Pavilion = () => (
  <>
    <path d="M-88 0H88V-12H-88Z" fill={PALE} /><path d="M-78-12H78V-20H-78Z" fill={AMBER} />
    <rect x="-60" y="-104" width="120" height="84" fill={WINE} /><path d="M-34-26V-96H34V-26M-34-72H34M0-96V-26M-17-96V-72M17-96V-72" fill="none" stroke={GOLD} stroke-width="2.5" />
    <Both><rect x="56" y="-104" width="10" height="84" fill={FLAME} /><rect x="28" y="-104" width="8" height="84" fill={FLAME} /><path d="M66-40H78V-20M36-40H56" fill="none" stroke={GOLD} stroke-width="4" /></Both>
    <path d="M-72-112H72V-98H-72Z" fill={JADE} /><path d="M-68-105H68" stroke={GOLD} stroke-width="3" stroke-dasharray="7 6" />
    <path d="M-112-126C-84-120-62-136-50-158H50C62-136 84-120 112-126C104-110 86-106 72-108H-72C-86-106-104-110-112-126Z" fill={GOLD} /><path d="M-40-156Q-46-128-62-110M-16-156Q-18-130-24-110M16-156Q18-130 24-110M40-156Q46-128 62-110" fill="none" stroke={AMBER} stroke-width="3" />
    <path d="M-34-172H34V-156H-34Z" fill={LACQUER} /><path d="M-72-178C-48-174-24-188 0-212C24-188 48-174 72-178C64-164 50-164 40-166H-40C-50-164-64-164-72-178Z" fill={GOLD} /><path d="M0-208V-168M-8-200Q-14-180-26-168M8-200Q14-180 26-168" fill="none" stroke={AMBER} stroke-width="3" />
    <circle cy="-216" r="7" fill={FLAME} />
  </>
);

/** Steep hills like those along the Li river. */
const Peaks = ({ fill, line }: { fill: string; line: string }) => (
  <Both>
    <path d="M150 460C168 380 176 300 208 288C232 280 240 350 256 372C268 300 290 236 320 238C352 240 360 330 376 368C392 330 410 308 430 314C462 322 470 400 500 420C520 330 546 260 584 262C622 264 632 360 652 392C672 330 700 292 732 300C770 310 780 400 806 424C830 350 860 290 900 296C948 302 960 400 1000 420C1040 380 1100 300 1150 320Q1190 336 1240 460Z" fill={fill} />
    <path d="M208 288C196 330 196 380 190 440M320 238C300 300 306 380 298 440M584 262C560 330 566 390 556 440M900 296C876 350 880 400 870 440" fill="none" stroke={line} stroke-width="2.5" stroke-linecap="round" opacity=".7" />
  </Both>
);

/** Lanterns strung between the pavilions, lit one after the other. */
const LanternRow = () => (
  <Both>
    {range(8).map((i) => {
      const from = 176 + i * 236;
      return <><path d={`M${from} 116Q${from + 118} 190 ${from + 236} 116`} fill="none" stroke={AMBER} stroke-width="2.5" />{[0, 1, 2, 3].map((n) => { const t = (n + 0.5) / 4; return <At x={from + 236 * t} y={116 + 148 * t * (1 - t)}><Lampion step={i * 2 + n * 2} s={0.78} /></At>; })}</>;
    })}
  </Both>
);

/** China: the full moon rises behind steep hills, lanterns are lit in turn and a papercut unfolds on the moon. */
const chinaWith = (cut: Child): Sheet[] => [
  { depth: 0, art: <g class="purnama"><circle cy="206" r="176" fill="#d43a35" /><circle cy="206" r="150" fill={GOLD} /><circle cy="206" r="138" fill={PALE} /></g> },
  { depth: 1, art: <><g transform="translate(0 200)">{cut}</g><Peaks fill="#99101a" line="#d8574b" /></> },
  { depth: 2, art: <><LanternRow /><Both>{range(6).map((i) => <At x={294 + i * 300} y={446} s={1.05}><Pavilion /></At>)}</Both></> },
  {
    depth: 3,
    art: (
      <>
        <Ground y={440} fill={WINE} />
        <Both>{([[176, 424, 0.92, 1], [420, 428, 1.15, 4], [640, 424, 1, 2], [880, 428, 1.2, 6], [1120, 424, 1, 3], [1390, 428, 1.15, 5], [1650, 424, 1, 0], [1910, 428, 1.15, 2]] as const).map(([x, y, s, step]) => <At x={x} y={y} s={s}><g class={`xiangyun step-${step}`}><Cloud fill={GOLD} line={RED} /></g></At>)}</Both>
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <>
        <Ground y={458} fill={LACQUER} /><path d="M-2100 460H2100" stroke={GOLD} stroke-width="4" />
        <path d={range(86).map((i) => `M${-2064 + i * 48} 484V468H${-2032 + i * 48}V480H${-2052 + i * 48}V474`).join("")} fill="none" stroke={GOLD} stroke-width="2.5" opacity=".8" />
      </>
    ),
  },
  { depth: 5, art: <Both>{range(18).map((i) => <Mudan x={196 + i * 100} y={478 - (i % 3) * 7} s={i % 2 ? 0.86 : 1.12} step={i} tones={[ROSY, LIGHT, {}][i % 3] ?? {}} leaves />)}</Both> },
];
export const china = chinaWith(<FlowerCut />);
export const chinaSign = chinaWith(<HappinessCut />);

/** A dragon's head looking to the right, about 80 wide, its neck at 0,0. */
const DragonHead = () => (
  <>
    <path d="M-22-14C-42-22-52-12-62-22C-56-2-44 6-30 8C-44 14-48 22-58 22C-42 34-24 28-14 20Z" fill={FLAME} />
    <path d="M-8-20C-14-40-30-44-40-56C-20-58-4-46 4-26ZM8-22C8-42-4-54-8-66C10-60 20-44 20-24Z" fill={PALE} stroke={AMBER} stroke-width="1.5" />
    <path d="M-20-16C-8-30 14-28 24-18C34-22 52-20 58-8C60 2 50 6 40 4L18 8C24 14 40 14 48 10C46 24 24 28 6 24C-14 22-26 6-20-16Z" fill={GOLD} stroke={AMBER} stroke-width="1.5" />
    <path d="M18 8L22 13L27 7L32 12L37 6L42 10L45 5Q30 3 18 8Z" fill="#ffffff" /><circle cx="50" cy="-10" r="3" fill={AMBER} />
    <ellipse cx="14" cy="-13" rx="8" ry="7" fill="#ffffff" /><circle cx="16" cy="-12" r="4" fill={INK} /><path d="M2-20Q14-28 26-18" fill="none" stroke={RED} stroke-width="4" stroke-linecap="round" />
    <path d="M52-4C70-2 74 10 66 20M44 6C56 16 54 28 44 32" fill="none" stroke={FLAME} stroke-width="3" stroke-linecap="round" />
  </>
);

/** The dragon of a wedding, winding down beside the moon; head at 0,0 and 250 high. */
const Dragon = () => {
  const body = "M-6 2C-60 30-54 74-10 88C34 102 34 142-8 156C-46 168-44 204-14 216Q6 224 2 246";
  return (
    <g class="naga">
      <path d={body} fill="none" stroke={FLAME} stroke-width="40" stroke-dasharray="5 9" /><path d={body} fill="none" stroke={GOLD} stroke-width="28" stroke-linecap="round" />
      <path d={body} fill="none" stroke={AMBER} stroke-width="22" stroke-dasharray="2 8" /><path d={body} fill="none" stroke={PALE} stroke-width="6" />
      {([[-46, 62, -150], [26, 112, 20], [-36, 178, -160]] as const).map(([x, y, r]) => <At x={x} y={y} r={r}><path d="M0 0L20-4M18-4L30-13M18-4L33-3M18-4L29 6" stroke={GOLD} stroke-width="5" stroke-linecap="round" /></At>)}
      <path d="M2 240C-14 262-6 276-16 288C4 284 8 270 6 262C12 274 22 276 30 274C20 264 14 252 8 240Z" fill={FLAME} />
      <DragonHead />
    </g>
  );
};

/** Its partner, the phoenix, looking to the right; about the same size. */
const Phoenix = () => (
  <g class="fenghuang">
    {([["M-8 60C-50 110-10 160-40 214C-46 232-36 244-28 248", FLAME, -28, 244], ["M0 62C-20 120 30 160 2 226C-2 240 4 250 10 254", GOLD, 9, 250], ["M8 58C24 100 64 130 40 190C34 206 42 216 50 218", JADE, 47, 214]] as const).map(([d, tone, x, y]) => (
      <><path d={d} fill="none" stroke={tone} stroke-width="9" stroke-linecap="round" /><path d={d} fill="none" stroke={CREAM} stroke-width="17" stroke-dasharray="2 9" opacity=".75" /><At x={x} y={y}><ellipse rx="13" ry="17" fill={tone} /><ellipse rx="8" ry="11" fill={PALE} /><circle r="5" fill={TEAL} /></At></>
    ))}
    <g class="sayap"><path d="M-4 40C-40 30-68 0-74-34C-62-26-56-24-48-24C-52-34-50-42-48-50C-36-34-26-28-18-26C-20-34-18-40-14-46C-4-22 12 8 10 34Z" fill={FLAME} stroke={LACQUER} stroke-width="1.5" /><path d="M-6 32C-28 22-46 4-56-14M0 24C-14 10-24-8-32-24" fill="none" stroke={PALE} stroke-width="4" stroke-linecap="round" /></g>
    <path d="M-14 62C-22 34 0 24 8 2C10-14 24-20 34-12C38-4 32 2 28 6C34 30 26 62 2 72Z" fill={GOLD} stroke={AMBER} stroke-width="1.5" /><path d={range(4).map((i) => `M${-6 + i * 3} ${56 - i * 11}q10 5 18-1`).join("")} fill="none" stroke={RED} stroke-width="2.5" stroke-linecap="round" />
    <path d="M34-10L52-4L33 0Z" fill={FLAME} /><circle cx="25" cy="-7" r="3" fill={INK} /><path d="M18-16C12-28 16-36 10-44M22-17C20-30 28-36 26-46M26-16C30-26 38-28 42-36" fill="none" stroke={RED} stroke-width="3" stroke-linecap="round" />{[[10, -45], [26, -47], [43, -37]].map(([x, y]) => <circle cx={x} cy={y} r="4" fill={PALE} />)}
  </g>
);

const Smile = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" /><path d="M-3 4Q0 7 3 4" fill="none" stroke={RED} stroke-width="1.8" stroke-linecap="round" /><circle cx="-8.5" cy="2.5" r="2.3" fill="#f29a8f" opacity=".7" /><circle cx="8.5" cy="2.5" r="2.3" fill="#f29a8f" opacity=".7" /></>;

/** In a red robe with a silk rosette; feet at 0,0 and 150 high. */
const Groom = () => (
  <>
    <path d="M-14-4H-2V2H-16ZM2-4H14L16 2H2Z" fill={INK} /><path d="M-19-106Q0-114 19-106L25-4Q0 2-25-4Z" fill={RED} /><path d="M-25-4Q0 2 25-4L24-14Q0-8-24-14Z" fill={GOLD} />
    <path d="M-19-106L-38-66L-28-56L-15-70ZM19-106L38-66L28-56L15-70Z" fill={LACQUER} /><path d="M-32-60L-14-62M32-60L14-62" stroke={GOLD} stroke-width="5" stroke-linecap="round" /><path d="M-12-61H12" stroke={SKIN} stroke-width="10" stroke-linecap="round" />
    <path d="M-17-104L15-62M0-26V-8" stroke={FLAME} stroke-width="8" /><circle cy="-84" r="11" fill={FLAME} /><circle cy="-84" r="6" fill={PALE} />
    <circle cy="-34" r="11" fill="none" stroke={GOLD} stroke-width="2.5" /><circle cy="-34" r="5" fill={GOLD} />
    <g class="angguk"><rect x="-5" y="-116" width="10" height="10" fill="#dfb48b" /><circle cy="-126" r="14" fill={SKIN} /><path d="M-15-128C-16-146 16-146 15-128Q0-134-15-128Z" fill={INK} /><path d="M-22-130H22L18-135H-18Z" fill={INK} /><circle cy="-143" r="4" fill={GOLD} /><g transform="translate(0 -122)"><Smile /></g></g>
  </>
);

/** In an embroidered jacket and skirt, with the phoenix crown. */
const Bride = () => (
  <>
    <path d="M-20-62H20L36-3Q0 6-36-3Z" fill={RED} /><path d="M-36-3Q0 6 36-3L33-13Q0-5-33-13Z" fill={GOLD} /><path d="M-10-60L-13-14H13L10-60Z" fill={LACQUER} /><At x={0} y={-34} s={0.34}><Peony petal={GOLD} inner={AMBER} /></At>
    <path d="M-17-104Q0-111 17-104L23-54Q0-48-23-54Z" fill={FLAME} /><path d="M-23-54Q0-48 23-54" fill="none" stroke={GOLD} stroke-width="5" /><path d="M-17-104L-38-68L-30-54L-14-70ZM17-104L38-68L30-54L14-70Z" fill={FLAME} /><path d="M-35-60L-26-68M35-60L26-68" stroke={GOLD} stroke-width="5" />
    <path d="M-22-60H22" stroke={SKIN} stroke-width="9" stroke-linecap="round" /><path d="M-15-103Q0-86 15-103" fill="none" stroke={GOLD} stroke-width="6" stroke-dasharray="4 2" /><At x={-12} y={-80} s={0.24}><Peony petal={GOLD} inner={RED} /></At><At x={12} y={-80} s={0.24}><Peony petal={GOLD} inner={RED} /></At>
    <g class="angguk"><rect x="-5" y="-114" width="10" height="9" fill="#dfb48b" /><path d="M-16-122C-18-146 18-146 16-122Q14-108 10-110H-10Q-14-108-16-122Z" fill={INK} /><circle cy="-122" r="12.5" fill={SKIN} />
      <path d="M-20-130Q0-140 20-130L16-144L9-138L0-152L-9-138L-16-144Z" fill={GOLD} stroke={AMBER} stroke-width="1.2" /><circle cy="-139" r="4" fill={RED} /><circle cx="-11" cy="-136" r="2.5" fill={JADE} /><circle cx="11" cy="-136" r="2.5" fill={JADE} /><path d="M-19-130V-108M19-130V-108" stroke={GOLD} stroke-width="3" stroke-dasharray="3 2" /><g transform="translate(0 -119)"><Smile /></g></g>
  </>
);

const LIONG = 13;

/** Liong: a dragon of cloth carried on poles. Its links rise and fall one after the other, so a wave runs along it. */
const DragonDance = () => (
  <>
    {range(5).map((i) => {
      const x = -164 + i * 68;
      return (
        <At x={x} y={488}>
          <path d="M-9-40L-15-3M7-40L16-3" stroke={GOLD} stroke-width="12" stroke-linecap="round" /><path d="M-21 0H-9M11 0H23" stroke={INK} stroke-width="6" stroke-linecap="round" />
          <path d="M-14-76Q0-82 14-76L15-38H-15Z" fill={JADE} /><path d="M-15-44H15" stroke={RED} stroke-width="7" />
          <g class={`tongkat step-${i}`}><path d="M10-70L14-122" stroke={AMBER} stroke-width="5" /><path d="M-8-70L12-90M10-70L15-98" stroke="#2b9b78" stroke-width="9" stroke-linecap="round" /><circle cx="13" cy="-92" r="5" fill={SKIN} /></g>
          <circle cy="-88" r="12" fill={SKIN} /><path d="M-13-90Q0-104 13-90Z" fill={INK} /><path d="M-13-91H13" stroke={RED} stroke-width="5" /><g transform="translate(1 -83) scale(.85)"><Smile /></g>
        </At>
      );
    })}
    <g class="liong">
      {range(LIONG).map((i) => {
        const at = LIONG - i;
        const size = 25 - at * 0.95;
        return <g transform={`translate(${140 - at * 25} ${356 + Math.sin(at * 0.9) * 13})`}><g><path d={`M-12 ${-size + 2}L-3 ${-size - 13}L8 ${-size + 2}Z`} fill={FLAME} /><circle r={size} fill={i % 2 ? GOLD : "#f7a93a"} stroke={AMBER} stroke-width="2" /><path d={`M${-size * 0.6} ${size * 0.1}q${size * 0.3} ${size * 0.5} ${size * 0.6} 0t${size * 0.6} 0`} fill="none" stroke={RED} stroke-width="3" /></g></g>;
      })}
      <g transform="translate(142 348) scale(1.12)"><g><DragonHead /></g></g>
    </g>
    <g transform="translate(206 282)"><g class="mutiara"><circle r="20" fill={PALE} opacity=".4" /><path d="M0-17Q9-6 17 0Q6 9 0 17Q-9 6-17 0Q-6-9 0-17Z" fill={FLAME} /><circle r="9" fill={CREAM} stroke={GOLD} stroke-width="3" /></g></g>
  </>
);

/** Barongsai, the lion of new year; feet at 0,0 and 200 high. */
const LionDance = () => (
  <g class="barongsai">
    <Both><path d="M30-54L38-8" stroke={GOLD} stroke-width="30" stroke-linecap="round" /><path d="M30-46L38-10" stroke={CREAM} stroke-width="32" stroke-dasharray="5 9" /><path d="M24 0H56" stroke={RED} stroke-width="12" stroke-linecap="round" /></Both>
    <path d="M-62-100C-76-60-66-38-40-32H40C66-38 76-60 62-100Z" fill={LACQUER} /><path d="M-62-46Q-46-28-31-42T0-42T31-42T62-46" fill="none" stroke={CREAM} stroke-width="12" stroke-linecap="round" /><path d="M-58-66H58" stroke={GOLD} stroke-width="7" stroke-dasharray="10 6" />
    <g class="kepala-singa">
      <Both><g transform="translate(66 -150)"><g class="telinga"><path d="M-8 6C2-14 26-20 34-8C30 10 10 18-6 14Z" fill={FLAME} stroke={CREAM} stroke-width="4" /><path d="M4 4Q16-6 25-4" stroke={GOLD} stroke-width="4" fill="none" /></g></g></Both>
      <path d="M-76-112C-84-172-46-204 0-204S84-172 76-112Q70-92 48-90H-48Q-70-92-76-112Z" fill={RED} /><path d="M-76-112C-84-172-46-204 0-204S84-172 76-112" fill="none" stroke={CREAM} stroke-width="11" stroke-dasharray="4 5" />
      <path d="M-10-200C-12-220 0-226 0-236C6-226 14-216 10-200Z" fill={GOLD} /><circle cy="-180" r="12" fill={GOLD} /><circle cy="-180" r="8" fill="#e8fbff" />
      <Both><path d="M10-164C26-176 52-172 62-154C46-158 28-154 12-150Z" fill={GOLD} /><ellipse cx="36" cy="-138" rx="19" ry="17" fill="#ffffff" stroke={GOLD} stroke-width="4" /><circle cx="33" cy="-136" r="9" fill={INK} /><circle cx="36" cy="-140" r="3" fill="#ffffff" /><g class="kelopak" visibility="hidden"><ellipse cx="36" cy="-138" rx="20" ry="18" fill={FLAME} /></g><path d="M52-114q10-8 16 0t-4 12" fill="none" stroke={GOLD} stroke-width="5" stroke-linecap="round" /></Both>
      <path d="M-18-118C-18-132 18-132 18-118C16-108-16-108-18-118Z" fill={JADE} stroke={GOLD} stroke-width="3" />
      <path d="M-50-102Q0-116 50-102L46-84H-46Z" fill={DARK} /><path d="M-44-104H44" stroke="#ffffff" stroke-width="8" stroke-dasharray="7 3" />
      <g class="rahang"><path d="M-50-88Q0-100 50-88C48-62 26-52 0-52S-48-62-50-88Z" fill={RED} /><path d="M-38-84Q0-92 38-84Q30-68 0-68T-38-84Z" fill="#ff9db0" /><path d="M-46-66Q-34-46-22-58T0-54T22-58T46-66" fill="none" stroke={CREAM} stroke-width="11" stroke-linecap="round" /></g>
      <circle cx="-62" cy="-192" r="8" fill={PALE} /><circle cx="62" cy="-192" r="8" fill={PALE} />
    </g>
  </g>
);

/** Strings of firecrackers hanging from 0,0. */
const Firecrackers = () => (
  <g class="petasan">
    <path d="M0 0V196" stroke={AMBER} stroke-width="4" /><path d="M-16-6H16L11 10H-11Z" fill={GOLD} />
    {range(11).map((i) => <Both><g transform={`translate(4 ${18 + i * 16}) rotate(${-58 + (i % 2) * 10})`}><rect x="-5" y="0" width="10" height="24" rx="2" fill={i % 2 ? FLAME : "#e23a2e"} /><path d="M-5 4H5M-5 20H5" stroke={GOLD} stroke-width="3" /></g></Both>)}
    <g transform="translate(0 208)"><g class="percik">{range(10).map((i) => <path d="M0-10V-26" stroke={i % 2 ? PALE : "#ffffff"} stroke-width="4" stroke-linecap="round" transform={`rotate(${i * 36})`} />)}<circle r="8" fill={PALE} /></g></g>
  </g>
);

/** A child in hanfu with a lantern on a stick, looking to the right; feet at 0,0 and 130 high. */
const LanternChild = ({ look }: { look: "boy" | "girl" }) => {
  const [robe, skirt, sash] = look === "girl" ? ["#ffd9df", JADE, FLAME] : [TEAL, "#f7e3bd", GOLD];
  return (
    <>
      <path d="M-10-3H-1M3-3H12" stroke={INK} stroke-width="6" stroke-linecap="round" /><path d="M-16-62H16L25-5Q0 1-25-5Z" fill={skirt} /><path d="M-8-60L-12-4M4-60L6-2M12-60L18-5" stroke="#000" stroke-width="1.5" opacity=".15" />
      <path d="M-17-92Q0-99 17-92L18-58H-18Z" fill={robe} /><path d="M-9-95L4-72L10-95" fill="none" stroke={CREAM} stroke-width="5" /><path d="M-18-62H18" stroke={sash} stroke-width="8" /><path d="M4-60L8-28" stroke={sash} stroke-width="5" stroke-linecap="round" />
      <path d="M-15-90L-29-58L-17-52L-8-70Z" fill={robe} /><circle cx="-22" cy="-52" r="5" fill={SKIN} />
      <g class="galah"><path d="M30-76L66-122" stroke={AMBER} stroke-width="4" stroke-linecap="round" /><g transform="translate(66 -122)"><Lampion step={2} s={0.9} /></g><path d="M12-88L34-74" stroke={robe} stroke-width="14" stroke-linecap="round" /><circle cx="36" cy="-76" r="5.5" fill={SKIN} /></g>
      <g class="angguk"><circle cy="-108" r="15" fill={SKIN} /><path d="M-16-106C-18-130 18-130 16-106C12-116 4-118-2-118S-13-114-16-106Z" fill={INK} />{look === "girl" ? <Both><circle cx="13" cy="-122" r="7.5" fill={INK} /><circle cx="15" cy="-115" r="3" fill={FLAME} /></Both> : <><circle cy="-128" r="8" fill={INK} /><path d="M-7-122H7" stroke={GOLD} stroke-width="4" /></>}<g transform="translate(2 -105)"><Smile /></g></g>
    </>
  );
};

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** A couple with dragon and phoenix, the lion of new year, a dragon dance, or children with lanterns. */
export function chinaProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <At x={-166} y={150} s={0.98}><Dragon /></At><g transform="translate(166 148) scale(-.98 .98)"><Phoenix /></g>
        <At x={-36} y={488} s={0.98}><Groom /></At><At x={38} y={488} s={0.98}><Bride /></At>
      </>
    );
  }
  if (occasion === "lunar_new_year") return <><Both><At x={172} y={196} s={0.94}><Firecrackers /></At></Both><At x={0} y={490} s={0.92}><LionDance /></At></>;
  if (!occasion || MERRY.includes(occasion)) return <DragonDance />;
  return <><At x={-112} y={488} s={1.12}><LanternChild look="girl" /></At><g transform="translate(112 488) scale(-1.12 1.12)"><LanternChild look="boy" /></g></>;
}

/** The painted eaves of a palace, seen from under them. */
export const chinaValance = (
  <svg viewBox="-1200 0 2400 84" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="22" fill={JADE} />{range(51).map((i) => <At x={(i - 25) * 48} y={11}><path d="M-18 0L-9-8H9L18 0L9 8H-9Z" fill={i % 2 ? TEAL : RED} stroke={GOLD} stroke-width="2" /><circle r="3" fill={PALE} /></At>)}
    <path d="M-1200 1H1200M-1200 23H1200" stroke={GOLD} stroke-width="3" />
    {range(101).map((i) => <circle cx={(i - 50) * 24} cy="31" r="10" fill={i % 2 ? GOLD : AMBER} stroke={WINE} stroke-width="1.5" />)}
    {range(21).map((i) => <At x={(i - 10) * 120 + 60} y={36}><g class={`rumbai step-${(i * 3) % 8}`}><path d="M0 0V8" stroke={GOLD} stroke-width="2" /><path d="M-8 8H8L10 14L0 20L-10 14Z" fill={FLAME} stroke={GOLD} stroke-width="1.5" /><path d="M-5 20H5L7 42H-7Z" fill={GOLD} /></g></At>)}
  </svg>
);

/** Lucky clouds that curl out of a peony. */
const heading = (
  <svg viewBox="-130 0 260 56" class="h-14">
    <Both>
      <g fill="none" stroke={AMBER} stroke-width="3" stroke-linecap="round">
        <path class="ukir" pathLength="1" d="M24 42H112Q124 42 122 32C120 24 108 26 111 34" /><path class="ukir" pathLength="1" d="M34 42C26 22 46 10 58 20C68 30 54 40 49 31M62 28C68 10 90 12 90 26C90 36 78 38 77 29M92 28Q102 18 110 26" /><path class="ukir" pathLength="1" d="M40 49H98" stroke={RED} />
      </g>
      {[[116, 49], [106, 49]].map(([x, y]) => <circle cx={x} cy={y} r="2.5" fill={RED} />)}
    </Both>
    <Mudan x={0} y={30} s={0.84} />
  </svg>
);

/** The endless knot, tied in one cord. */
const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-12-3L0-15L12-3L0 9ZM-8-7L4 5M-4-11L8 1M8-7L-4 5M4-11L-8 1" /><path d="M-12-3q-7-1-6-6t7-1M12-3q7-1 6-6t-7-1M0-15q-4-6 0-7t0 7M0 9V13M-3 13H3V21M0 13V21M-3 13V21" />
    </g>
  </svg>
);

/** The meander that never breaks off. */
const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full">
    <rect x="-1200" width="2400" height="56" fill={GOLD} /><rect x="-1200" y="6" width="2400" height="44" fill={RED} />
    <g class="liku"><path d={range(48).map((i) => `M${-1250 + i * 54} 42V14H${-1206 + i * 54}V38H${-1236 + i * 54}V23H${-1220 + i * 54}V30M${-1206 + i * 54} 42H${-1196 + i * 54}`).join("")} fill="none" stroke={PALE} stroke-width="4.5" /></g>
  </svg>
);

/** The garden after dark, with lotus lamps on the water. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cy="92" r="78" fill={GOLD} /><circle cy="92" r="71" fill={PALE} />
    <g transform="translate(0 -60) scale(.48)"><Peaks fill="#d8574b" line={LACQUER} /></g>
    <Both><At x={196} y={160} s={0.62}><Pavilion /></At><At x={372} y={160} s={0.68}><Pavilion /></At><path d="M240 62Q282 92 326 62" fill="none" stroke={AMBER} stroke-width="2" />{[0, 1, 2].map((n) => <At x={256 + n * 27} y={71 + (n % 2) * 7}><Lampion step={n * 2} s={0.4} /></At>)}</Both>
    <Ground y={156} fill={LACQUER} /><path d="M-84 162Q0 92 84 162H56Q0 122-56 162Z" fill={CREAM} /><path d="M-78 150Q0 80 78 150" fill="none" stroke={GOLD} stroke-width="5" /><path d={range(7).map((i) => { const x = (i - 3) * 21; return `M${x} ${115 + (x * x) / 170}v13`; }).join("")} stroke={CREAM} stroke-width="5" />
    {([[-250, 176, 1], [-140, 182, 4], [-40, 178, 2], [58, 183, 6], [150, 176, 3], [268, 181, 5]] as const).map(([x, y, step]) => <At x={x} y={y}><g class={`teratai step-${step}`}><ellipse cy="2" rx="22" ry="4" fill={WINE} /><path d="M0-15Q6-8 0-2Q-6-8 0-15Z" fill="#ffe9a8" /><path d="M-18-6Q-10 4 0 1Q10 4 18-6Q8-8 4-2Q0-14-4-2Q-8-8-18-6Z" fill={PINK} /></g></At>)}
    <Both>{range(3).map((i) => <Mudan x={336 + i * 44} y={180 - (i % 2) * 6} s={i % 2 ? 0.5 : 0.66} step={i} tones={i % 2 ? LIGHT : ROSY} leaves />)}</Both>
  </svg>
);

const BARREL = "M96 52H204C268 62 286 128 286 184S268 306 204 316H96C32 306 14 240 14 184S32 62 96 52Z";

/** The photo is the light of a lantern. */
const lantern = {
  name: "china-lantern",
  box: "0 0 300 420",
  art: <><path d="M150 0V30" stroke={AMBER} stroke-width="5" /><path d={BARREL} fill={RED} /><path d="M60 80C24 140 24 230 60 290M240 80C276 140 276 230 240 290" fill="none" stroke={GOLD} stroke-width="4" /><ellipse cx="150" cy="184" rx="105" ry="119" fill={GOLD} /></>,
  over: (
    <>
      <path d="M90 30H210V54H90ZM90 314H210V338H90Z" fill={GOLD} /><path d="M100 42H200M100 326H200" stroke={RED} stroke-width="6" stroke-dasharray="10 7" />
      <g class="rumbai"><path d="M150 338V352" stroke={GOLD} stroke-width="5" /><circle cx="150" cy="358" r="9" fill={JADE} /><path d="M136 366H164L170 418H130Z" fill={FLAME} /><path d="M136 374H164" stroke={GOLD} stroke-width="5" /></g>
      <Mudan x={56} y={300} s={1.15} step={2} tones={ROSY} leaves /><Mudan x={98} y={322} s={0.74} step={3} tones={LIGHT} /><Mudan x={246} y={300} s={1.15} step={4} leaves /><Mudan x={206} y={322} s={0.74} step={5} tones={LIGHT} />
    </>
  ),
};

/** Seen through the moon gate of a walled garden. */
const gate = {
  name: "china-gate",
  box: "0 0 300 370",
  art: <><rect x="14" y="52" width="272" height="308" fill={CREAM} /><path d="M14 330H286V360H14Z" fill="#d9c4a4" /><circle cx="150" cy="206" r="126" fill={LACQUER} /><circle cx="150" cy="206" r="116" fill={GOLD} /></>,
  over: (
    <>
      <path d="M-8 44C40 50 90 34 150 10C210 34 260 50 308 44C300 62 290 66 276 66H24C10 66 0 62-8 44Z" fill={JADE} />{range(12).map((i) => <circle cx={18 + i * 24} cy="66" r="10" fill={i % 2 ? "#2b9b78" : JADE} stroke={GOLD} stroke-width="2" />)}<circle cx="150" cy="12" r="9" fill={GOLD} />
      <At x={34} y={78}><Lampion step={1} s={0.8} /></At><At x={266} y={78}><Lampion step={3} s={0.8} /></At>
      <Mudan x={44} y={338} s={1.2} step={2} leaves /><Mudan x={88} y={352} s={0.8} step={3} tones={LIGHT} /><Mudan x={256} y={338} s={1.2} step={4} tones={ROSY} leaves /><Mudan x={214} y={352} s={0.8} step={5} tones={LIGHT} />
    </>
  ),
};

const BLUE = "#2f5fa8";

/** A plate of blue and white porcelain. */
const porcelain = {
  name: "china-porcelain",
  box: "-150 -150 300 300",
  art: (
    <>
      <circle r="146" fill="#ffffff" stroke={BLUE} stroke-width="4" /><circle r="137" fill="none" stroke={BLUE} stroke-width="2" /><circle r="104" fill={BLUE} /><circle r="99" fill="#ffffff" />
      {range(8).map((i) => <g transform={`rotate(${i * 45}) translate(0 -121)`}>{i % 2 ? <path d="M-24 4C-18-12-4-8-6 2C-8 8-16 6-13 0M24 4C18-12 4-8 6 2C8 8 16 6 13 0M0-10V8" fill="none" stroke={BLUE} stroke-width="3" stroke-linecap="round" /> : <g transform="scale(.44)"><Peony petal={BLUE} inner="#a9c4ea" /></g>}</g>)}
    </>
  ),
  over: <><Mudan x={92} y={96} s={1.05} step={2} leaves /><Mudan x={126} y={56} s={0.66} step={3} tones={LIGHT} /></>,
};

/** A carved wooden lattice. */
const lattice = {
  name: "china-lattice",
  box: "0 0 300 300",
  art: <><rect width="300" height="300" fill={LACQUER} /><rect x="9" y="9" width="282" height="282" fill="none" stroke={GOLD} stroke-width="4" />{[0, 90, 180, 270].map((r) => <g transform={`rotate(${r} 150 150)`}><path d="M20 62V20H62V48H36V34H48M76 20H224M76 34H224" fill="none" stroke={GOLD} stroke-width="5" />{range(5).map((i) => <path d={`M${90 + i * 30} 20V34`} stroke={GOLD} stroke-width="4" />)}</g>)}<rect x="42" y="42" width="216" height="216" fill={GOLD} /></>,
  over: <><Mudan x={260} y={256} s={1.25} step={2} tones={ROSY} leaves /><Mudan x={216} y={278} s={0.8} step={3} tones={LIGHT} /></>,
};

/** In a pavilion by the lake. */
const pavilion = {
  name: "china-pavilion",
  box: "0 0 300 240",
  art: (
    <>
      <rect x="28" y="84" width="244" height="130" fill={DARK} /><path d="M150-6C172 20 206 34 246 38C264 58 284 64 308 58C300 80 284 86 262 84H38C16 86 0 80-8 58C16 64 36 58 54 38C94 34 128 20 150-6Z" fill={GOLD} />
      {range(9).map((i) => <path d={`M${150 + (i - 4) * 12} ${22 + Math.abs(i - 4) * 3}Q${150 + (i - 4) * 18} 56 ${150 + (i - 4) * 28} 82`} fill="none" stroke={AMBER} stroke-width="3" />)}
      <rect x="22" y="84" width="256" height="12" fill={JADE} /><path d="M28 90H272" stroke={GOLD} stroke-width="3" stroke-dasharray="9 6" />
      {[24, 262].map((x) => <rect x={x} y="96" width="14" height="118" fill={RED} />)}<rect x="8" y="212" width="284" height="20" fill={PALE} /><path d="M8 214H292" stroke={AMBER} stroke-width="4" /><circle cx="150" cy="-8" r="8" fill={FLAME} />
    </>
  ),
  over: <><At x={52} y={96}><Lampion step={1} s={0.6} /></At><At x={248} y={96}><Lampion step={3} s={0.6} /></At><Mudan x={24} y={216} s={0.8} step={2} tones={ROSY} leaves /><Mudan x={276} y={216} s={0.8} step={4} leaves /></>,
};

/** Inside of the Chinese theme, as src/views/scenes/body.tsx asks of every theme. */
export const CHINA_BODY = { heading, seal, band, ending, frames: { arch: lantern, portrait: gate, circle: porcelain, polaroid: lattice, wide: pavilion } };
