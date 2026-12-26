import type { Child } from "hono/jsx";
import { At, Both, Ground, range, type Sheet } from "./kit";

const INK = "#141a45";
const NIGHT = "#1d2052";
const DUSK = "#3b3f86";
const RIVER = "#1c2f6e";
const GOLD = "#ffd166";
const AMBER = "#e59a2e";
const PINK = "#ff8fab";
const ROSE = "#e2476f";
const CYAN = "#7ad7f0";
const TEAL = "#2a9d9a";
const VIOLET = "#a78bfa";
const CREAM = "#fff6df";
const WOOD = "#7c4a3a";
const DARK_WOOD = "#55302b";
const HAIR = "#2a1d2c";
const SKIN = "#eab48a";
const TAN = "#c98d62";
const LIGHTS = [GOLD, PINK, CYAN, VIOLET] as const;
const light = (i: number): string => LIGHTS[i % LIGHTS.length] ?? GOLD;
const round = (n: number) => n.toFixed(1);
/** A point on a circle; 0 degrees is straight up. */
const polar = (degrees: number, radius: number): [string, string] => [round(Math.sin((degrees * Math.PI) / 180) * radius), round(-Math.cos((degrees * Math.PI) / 180) * radius)];

/** A bulb with its glow; it twinkles. */
const Bulb = ({ x, y, i, r = 4 }: { x: number | string; y: number | string; i: number; r?: number }) => <g class={`lampu-malam step-${(i % 6) + 1}`}><circle cx={x} cy={y} r={r * 2.1} fill={light(i)} opacity=".25" /><circle cx={x} cy={y} r={r} fill={light(i)} /></g>;
/** One firework, 60 in radius around 0,0. */
const Burst = ({ fill, tip = CREAM, rays = 16 }: { fill: string; tip?: string; rays?: number }) => (
  <>{range(rays).map((i) => <g transform={`rotate(${(i * 360) / rays})`}><path d={i % 2 ? "M0-16V-38" : "M0-20V-50"} stroke={fill} stroke-width="3" stroke-linecap="round" /><circle cy={i % 2 ? -45 : -58} r={i % 2 ? 2.4 : 3.2} fill={i % 2 ? fill : tip} /></g>)}<circle r="4" fill={tip} /></>
);
/** A willow of golden rain, 60 in radius. */
const Willow = ({ fill = GOLD }: { fill?: string }) => <>{range(9).map((i) => { const x = (i - 4) * 14; return <><path d={`M0 0Q${x * 0.8} ${-44 + Math.abs(x) * 0.5} ${x} ${34 - Math.abs(x) * 0.3}`} fill="none" stroke={fill} stroke-width="2.6" stroke-linecap="round" stroke-dasharray="7 5" /><circle cx={x} cy={round(40 - Math.abs(x) * 0.3)} r="3" fill={CREAM} /></>; })}</>;
export const Star = ({ fill = GOLD }: { fill?: string }) => <path d="M0-20L5.6-7L19-6.2L8.6 2.6L12 16.4L0 9L-12 16.4L-8.6 2.6L-19-6.2L-5.6-7Z" fill={fill} />;

const Tower = ({ x, w, h, fill, seed }: { x: number; w: number; h: number; fill: string; seed: number }) => (
  <>
    <path d={seed % 3 === 0 ? `M${x} 440V${440 - h}L${x + w / 2} ${418 - h}L${x + w} ${440 - h}V440Z` : seed % 3 === 1 ? `M${x} 440V${440 - h}H${x + w}V440Z` : `M${x} 440V${440 - h}H${x + w * 0.2}V${426 - h}H${x + w * 0.8}V${440 - h}H${x + w}V440Z`} fill={fill} />
    <g class={`jendela-malam step-${(seed % 7) + 1}`}>{range(Math.floor(h / 26) - 1).map((r) => range(Math.floor(w / 18) - 1).map((c) => ((r * 7 + c * 5 + seed) % 3 === 0 ? <rect x={x + 12 + c * 18} y={454 - h + r * 26} width="8" height="12" fill={(r + c) % 2 ? "#ffd88a" : "#ffb7c9"} /> : null)))}</g>
  </>
);

const Cabin = ({ i }: { i: number }) => <><path d="M0 0V9" stroke={CREAM} stroke-width="2.5" /><path d="M-17 14Q0-1 17 14Z" fill={i % 2 ? CREAM : ROSE} /><path d="M-14 14V24M14 14V24" stroke={CREAM} stroke-width="2.4" /><path d="M-16 24H16L12 37Q0 42-12 37Z" fill={light(i)} /><circle cx="-5" cy="20" r="4" fill={SKIN} /><circle cx="5" cy="21" r="3.6" fill={TAN} /></>;
/** The Ferris wheel of the night market, 146 in radius around 0,0; its cabins stay upright while it turns. */
const Wheel = () => (
  <>
    <path d="M-7 0L-78 176H-62L0 18L62 176H78L7 0Z" fill={DUSK} /><path d="M-45 104H45M-28 62H28" stroke={DUSK} stroke-width="7" />
    <g class="bianglala">
      {range(12).map((i) => { const [x, y] = polar(i * 30, 140); return <path d={`M0 0L${x} ${y}`} stroke={i % 2 ? PINK : CYAN} stroke-width="2.4" opacity=".8" />; })}
      <circle r="140" fill="none" stroke={CREAM} stroke-width="5" /><circle r="124" fill="none" stroke={ROSE} stroke-width="3" /><circle r="66" fill="none" stroke={GOLD} stroke-width="3" />
      {range(24).map((i) => { const [x, y] = polar(i * 15 + 7.5, 132); return <Bulb x={x} y={y} i={i} r={3} />; })}
      {range(12).map((i) => { const [x, y] = polar(i * 30, 66); return <Bulb x={x} y={y} i={i + 1} r={2.6} />; })}
      {range(12).map((i) => { const [x, y] = polar(i * 30, 140); return <g transform={`translate(${x} ${y})`}><g class="kabin-malam"><Cabin i={i} /></g></g>; })}
    </g>
    <circle r="26" fill={ROSE} stroke={GOLD} stroke-width="4" /><At x={0} y={0} s={0.9}><Star /></At>
  </>
);

/** A market stall under a striped roof; stands on 0,0 and is 104 wide. */
const Stall = ({ seed }: { seed: number }) => {
  const colour = [ROSE, TEAL, "#7c5cd6"][seed % 3] ?? ROSE;
  return (
    <>
      <path d="M-44-70V0M44-70V0" stroke={WOOD} stroke-width="6" /><rect x="-41" y="-68" width="82" height="44" fill="#ffe3a3" /><rect x="-48" y="-28" width="96" height="28" fill={WOOD} /><path d="M-48-28H48" stroke={GOLD} stroke-width="4" />
      {seed % 3 === 0 && [-26, -8, 10, 28].map((x, i) => <><path d={`M${x} -28V-40`} stroke={WOOD} stroke-width="2" /><circle cx={x} cy="-46" r="9" fill={i % 2 ? PINK : CREAM} /></>)}
      {seed % 3 === 1 && [-28, 0, 28].map((x, i) => <><path d={`M${x} -62q6 6 0 12`} fill="none" stroke={INK} stroke-width="1.4" /><circle cx={x} cy="-46" r="8" fill={light(i)} /><path d={`M${x - 5} -30h10l3-10h-16z`} fill={ROSE} /></>)}
      {seed % 3 === 2 && [-24, 0, 24].map((x, i) => <><path d={`M${x - 11} -58L${x + 11} -36`} stroke={light(i)} stroke-width="5" stroke-linecap="round" /><path d={`M${x + 4} -34l12-3l-3-12z`} fill={light(i + 1)} /></>)}
      {range(6).map((i) => <path d={`M${-54 + i * 18} -72H${-36 + i * 18}V-64q-9 10-18 0Z`} fill={i % 2 ? CREAM : colour} />)}
      {range(6).map((i) => <path d={`M${round(-34 + i * 11.4)} -100H${round(-22.6 + i * 11.4)}L${-36 + i * 18} -71H${-54 + i * 18}Z`} fill={i % 2 ? CREAM : colour} />)}
      <path d="M0-100V-118" stroke={CREAM} stroke-width="2.5" /><path d="M0-118L18-111L0-104Z" fill={light(seed)} />
      {[-36, -12, 12, 36].map((x, i) => <Bulb x={x} y={-56} i={i + seed} r={2.6} />)}
    </>
  );
};
const Lamps = () => <><path d="M0 0V-104" stroke={INK} stroke-width="5" /><circle cy="-112" r="22" fill={GOLD} opacity=".2" /><circle cy="-112" r="10" fill={CREAM} /></>;

const BURSTS = [[-192, 112, 0.95, 1], [190, 100, 1.05, 0]] as const;

export const fireworks: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        {range(40).map((i) => <circle cx={-1900 + i * 97} cy={30 + ((i * 67) % 210)} r={1.2 + (i % 3) * 0.5} fill={CREAM} opacity=".7" />)}
        {BURSTS.map(([x, y, s, i]) => <g transform={`translate(${x} ${y})`}><g class={`letus-malam step-${i * 3 + 1}`}><g transform={`scale(${s})`}><Burst fill={light(i)} /></g></g></g>)}
        <Both>{range(8).map((i) => <g transform={`translate(${352 + i * 214} ${96 + (i % 3) * 38})`}><g class={`letus-malam step-${((i * 3) % 7) + 1}`}>{i % 3 === 1 ? <At x={0} y={0} s={1.25}><Willow /></At> : <At x={0} y={0} s={1 + (i % 2) * 0.3}><Burst fill={light(i + 1)} rays={i % 2 ? 20 : 16} /></At>}</g></g>)}</Both>
        {range(44).map((i) => <Tower x={-2060 + i * 94} w={86} h={104 + ((i * 53) % 96)} fill="#2a2d69" seed={i} />)}
      </>
    ),
  },
  { depth: 1, art: <Both>{range(16).map((i) => <Tower x={206 + i * 116} w={98} h={104 + ((i * 71) % 84)} fill={i % 2 ? DUSK : "#333777"} seed={i + 3} />)}</Both> },
  {
    depth: 2,
    art: (
      <>
        <rect x="-2400" y="432" width="4800" height="34" fill="#4b3f7d" /><path d="M-2400 434H2400" stroke={VIOLET} stroke-width="4" opacity=".6" />
        <g transform="translate(0 250)"><Wheel /></g>
        <Both>{range(13).map((i) => <><At x={222 + i * 138} y={444} s={0.96}><g class={`tenda-malam step-${(i % 6) + 1}`}><Stall seed={i} /></g></At><At x={291 + i * 138} y={446}><Lamps /></At><path d={`M${291 + (i - 1) * 138} 334Q${222 + i * 138} 366 ${291 + i * 138} 334`} fill="none" stroke={INK} stroke-width="2" /></>)}</Both>
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={458} fill={RIVER} />
        {range(64).map((i) => <rect class={`pantul-malam step-${(i % 6) + 1}`} x={-2010 + i * 63} y={472 + ((i * 29) % 44)} width={26 + (i % 3) * 14} height="4" rx="2" fill={light(i)} opacity=".6" />)}
        <Both>{range(9).map((i) => <g transform={`translate(${268 + i * 190} ${490 + (i % 2) * 14})`}><g class={`lampion-apung step-${(i % 5) + 1}`}><Lantern i={i} /></g></g>)}</Both>
      </>
    ),
  },
];

/** A paper lantern that floats on its own little raft. */
function Lantern({ i }: { i: number }) {
  return <><ellipse cy="4" rx="22" ry="5" fill={light(i)} opacity=".3" /><path d="M-15 0L-12-26H12L15 0Z" fill={i % 2 ? "#ffb199" : "#ffd88a"} /><path d="M-5 0L-4-26M5 0L4-26" stroke={AMBER} stroke-width="1.5" /><path d="M-4-4Q-6-14 0-18Q6-14 4-4Z" fill={CREAM} /><path d="M-19 0H19L15 6H-15Z" fill={WOOD} /></>;
}
/** Rises into the night, 44 high. */
const SkyLantern = () => <><path d="M-16-10C-19-32 19-32 16-10L10 12H-10Z" fill="#ffb25c" /><path d="M-6-25L-4 11M6-25L4 11" stroke={AMBER} stroke-width="1.6" /><ellipse cy="12" rx="10" ry="3.4" fill={CREAM} /></>;

const Face = ({ skin = SKIN }: { skin?: string }) => <><circle cy="-98" r="14" fill={skin} /><circle cx="-5" cy="-99" r="1.8" fill={INK} /><circle cx="5" cy="-99" r="1.8" fill={INK} /><path d="M-5-92Q0-87 5-92" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><circle cx="-9" cy="-94" r="2.4" fill={ROSE} opacity=".5" /><circle cx="9" cy="-94" r="2.4" fill={ROSE} opacity=".5" /></>;
const ShortHair = () => <path d="M-15-97C-17-119 17-119 15-97Q10-107-2-106T-15-97Z" fill={HAIR} />;
const Veil = ({ fill }: { fill: string }) => <path d="M-18-100C-19-122 19-122 18-100C19-84 17-74 0-68C-17-74-19-84-18-100Z" fill={fill} />;
const VeilEdge = ({ fill }: { fill: string }) => <path d="M-14-103Q0-116 14-103Q8-109 0-109T-14-103Z" fill={fill} />;

type Reveller = { shirt: string; trousers?: string; veil?: string; skin?: string; step?: number; /** Held up in the right hand, drawn from 0,0 upwards. */ holds: Child };
/** Someone at the market, 116 high, with one hand in the air. */
const Person = ({ shirt, trousers = "#5b5fc7", veil, skin = SKIN, step = 0, holds }: Reveller) => (
  <g class={`loncat-malam step-${step}`}>
    {veil ? <path d="M-15-44H15L24-4Q0 4-24-4Z" fill={trousers} /> : <path d="M-13-36H13L12-3H2L0-24L-2-3H-12Z" fill={trousers} />}<path d="M-14-4H-1V0H-16ZM1-4H14L16 0H1Z" fill={CREAM} />
    <g class="lambai-malam"><g transform="translate(35 -108)">{holds}</g><path d="M8-80L28-110L39-103L21-62Z" fill={shirt} /><circle cx="35" cy="-109" r="5.5" fill={skin} /></g>
    <path d="M-15-84C-22-70-19-46-18-32H18C19-46 22-70 15-84Z" fill={shirt} /><path d="M-13-81L-29-52L-20-44L-9-60Z" fill={shirt} /><circle cx="-24" cy="-45" r="5" fill={skin} />
    {veil && <Veil fill={veil} />}<Face skin={skin} />{veil ? <VeilEdge fill={veil} /> : <ShortHair />}
  </g>
);
/** The paper trumpet sold on every corner on New Year's Eve. */
const Trumpet = ({ i }: { i: number }) => <g class={`terompet-malam step-${i + 1}`}><path d="M-3 6L3 6L15-54H-15Z" fill={light(i)} /><path d="M-5.5-6L5.5-6M-8-20H8M-11-34H11" stroke={ROSE} stroke-width="4" /><ellipse cy="-54" rx="15" ry="5" fill={INK} />{range(7).map((k) => <path d={`M${-15 + k * 5} -54l${(k - 3) * 1.6}-13`} stroke={light(k + i)} stroke-width="3" stroke-linecap="round" />)}</g>;
/** A sparkler: a wire with a crackling star. */
const Sparkler = () => <><path d="M0 0V-26" stroke="#b9bfe8" stroke-width="2.4" /><g transform="translate(0 -32)"><g class="kembang-tangan"><circle r="20" fill={GOLD} opacity=".22" />{range(12).map((i) => <path d={i % 2 ? "M0-5V-14" : "M0-5V-20"} stroke={i % 3 ? GOLD : CREAM} stroke-width="2.4" stroke-linecap="round" transform={`rotate(${i * 30})`} />)}<circle r="4.5" fill={CREAM} /></g></g></>;

/** The pier where people gather; its deck lies on y = 478. */
const Pier = ({ w }: { w: number }) => <>{range(5).map((i) => <rect x={-w + 14 + (i * (w * 2 - 38)) / 4} y="484" width="10" height="60" fill={DARK_WOOD} />)}<path d={`M${-w + 16} 466H${w - 16}L${w} 486H${-w}Z`} fill="#a4644c" /><rect x={-w} y="486" width={w * 2} height="9" fill={WOOD} />{range(9).map((i) => <path d={`M${round((i - 4) * (w * 0.2))} 466L${round((i - 4) * (w * 0.215))} 486`} stroke={WOOD} stroke-width="1.6" />)}</>;

/** The couple drift by in a boat hung with lights. */
const Boat = () => (
  <g class="perahu-malam">
    <path d="M-96-18V-104M96-18V-104" stroke={WOOD} stroke-width="5" /><path d="M-96-104Q0-60 96-104" fill="none" stroke={CREAM} stroke-width="2" />
    {range(9).map((i) => { const t = (i + 0.5) / 9; return <Bulb x={round(-96 + 192 * t)} y={round(-104 + 88 * t * (1 - t) + 7)} i={i} r={4} />; })}
    <g transform="translate(-24 26)">
      <path d="M-15-84C-23-72-21-46-20-24H20C21-46 23-72 15-84Z" fill="#2b2f6b" /><path d="M-7-86L0-58L7-86Z" fill={CREAM} /><path d="M-2.6-82H2.6L3-66L0-60L-3-66Z" fill={ROSE} /><circle cx="-11" cy="-70" r="3.6" fill={PINK} /><path d="M-13-81L-28-52L-19-44L-9-60Z" fill="#23275c" /><circle cx="-22" cy="-46" r="5" fill={TAN} /><Face skin={TAN} /><ShortHair />
    </g>
    <g transform="translate(24 26)">
      <path d="M-18-112C-30-84-28-44-34-22H34C28-44 30-84 18-112Z" fill={CREAM} opacity=".55" /><path d="M-15-84C-22-72-20-52-26-22H26C20-52 22-72 15-84Q0-74-15-84Z" fill={CREAM} /><path d="M-14-60H14" stroke={GOLD} stroke-width="3" /><Face /><path d="M-15-97C-17-119 17-119 15-97Q8-108 0-108T-15-97Z" fill={HAIR} />{[-11, -4, 4, 11].map((x, i) => <circle cx={x} cy={-113 + Math.abs(x) * 0.5} r="4" fill={i % 2 ? PINK : CREAM} />)}
      <circle cx="-14" cy="-44" r="8" fill={ROSE} /><circle cx="-4" cy="-48" r="8" fill={PINK} /><circle cx="-6" cy="-39" r="7" fill={CREAM} /><circle cx="-13" cy="-34" r="4.6" fill={SKIN} />
    </g>
    <path d="M-124-26C-104-14 104-14 124-26C116 14 84 24 0 24S-116 14-124-26Z" fill={ROSE} /><path d="M-121-14C-100-3 100-3 121-14" fill="none" stroke={GOLD} stroke-width="5" /><path d="M-104 8C-60 17 60 17 104 8" fill="none" stroke="#a82d52" stroke-width="4" />
  </g>
);

/** Rockets on the quay and the fuse that lights them. They are gone once the sky is full, so still pictures leave them out. */
const Fuse = () => (
  <>
    <path class="sumbu-malam" visibility="hidden" pathLength="1" d="M-210 462H150" fill="none" stroke={CREAM} stroke-width="3" />
    <g transform="translate(-210 462)"><g class="percik-malam" visibility="hidden"><Sparkle /></g></g>
    {[-150, 0, 150].map((x, i) => <g transform={`translate(${x} 460)`}><g visibility="hidden" class={`roket-malam step-${i * 2 + 1}`}><path d="M0 0V34" stroke={WOOD} stroke-width="3" /><path d="M-5 8L0 30L5 8Z" fill={GOLD} /><rect x="-8" y="-30" width="16" height="38" fill={light(i)} /><path d="M-8-18L8-26M-8-4L8-12" stroke={CREAM} stroke-width="4" /><path d="M-11-30L0-48L11-30Z" fill={ROSE} /></g></g>)}
  </>
);
function Sparkle() {
  return <><circle r="14" fill={GOLD} opacity=".35" />{range(8).map((i) => <path d={i % 2 ? "M0-3V-10" : "M0-3V-17"} stroke={i % 2 ? CREAM : GOLD} stroke-width="2.6" stroke-linecap="round" transform={`rotate(${i * 45})`} />)}<circle r="4" fill={CREAM} /></>;
}
const Rising = () => <>{([[-172, 352, 0.9], [168, 318, 1], [-96, 262, 0.6], [88, 232, 0.52], [196, 216, 0.6], [-190, 214, 0.55]] as const).map(([x, y, s], i) => <g transform={`translate(${x} ${y})`}><g class={`lampion-naik step-${i + 1}`}><At x={0} y={0} s={s}><SkyLantern /></At></g></g>)}</>;

const COUPLES = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY = ["birthday", "birthday_card", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** Who has come to the river to look up. */
export function fireworksProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><Rising /><g transform="translate(0 484)"><Boat /></g></>;
  if (MERRY.includes(occasion)) return (
    <><Fuse /><Pier w={176} /><At x={-108} y={480} s={0.96}><Person shirt={TEAL} step={1} holds={<Trumpet i={1} />} /></At><At x={96} y={480} s={0.96}><Person shirt={ROSE} veil={GOLD} trousers="#7c5cd6" step={3} holds={<Sparkler />} /></At><At x={-8} y={484} s={0.78}><Person shirt={GOLD} trousers={ROSE} skin={TAN} step={2} holds={<Trumpet i={2} />} /></At></>
  );
  return (
    <><Rising /><Pier w={128} /><At x={-34} y={480} s={0.98}><Person shirt="#7c5cd6" veil={PINK} trousers={TEAL} holds={<g class="lampion-lepas"><At x={0} y={-20} s={0.8}><SkyLantern /></At></g>} /></At><At x={48} y={483} s={0.74}><Person shirt={GOLD} trousers={ROSE} step={2} holds={<Sparkler />} /></At></>
  );
}

/** The scalloped edge of a fairground tent with a string of bulbs. */
export const fireworksValance = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice">
    {range(48).map((i) => <path d={`M${-1200 + i * 50} 0H${-1150 + i * 50}V34q-25 30-50 0Z`} fill={i % 2 ? CREAM : ROSE} />)}
    <rect x="-1200" width="2400" height="12" fill={AMBER} />{range(80).map((i) => <circle cx={-1185 + i * 30} cy="6" r="3" fill={CREAM} />)}
    {range(12).map((i) => <><path d={`M${-1200 + i * 200} 22Q${-1100 + i * 200} 104 ${-1000 + i * 200} 22`} fill="none" stroke={INK} stroke-width="2.5" />{range(6).map((k) => { const t = (k + 0.5) / 6; return <Bulb x={round(-1200 + (i + t) * 200)} y={round(22 + 164 * t * (1 - t) + 6)} i={i + k} r={6} />; })}</>)}
  </svg>
);

const bulbsOn = (points: readonly (readonly [number | string, number | string])[], r = 5) => points.map(([x, y], i) => <Bulb x={x} y={y} i={i} r={r} />);
/** The gate of the night market. */
const gate = {
  name: "malam-gerbang", box: "0 0 300 380",
  art: <><path d="M22 372V150C22-6 278-6 278 150V372Z" fill={ROSE} /><path d="M34 372V152C34 12 266 12 266 152V372Z" fill="#a82d52" /><rect x="10" y="350" width="280" height="24" rx="5" fill={AMBER} /><path d="M10 356H290" stroke={CREAM} stroke-width="3" /></>,
  over: <>{bulbsOn([...range(7).map((i) => [36, 336 - i * 30] as const), ...range(11).map((i) => { const a = -75 + i * 15; return [round(150 + Math.sin((a * Math.PI) / 180) * 114), round(148 - Math.cos((a * Math.PI) / 180) * 114)] as const; }), ...range(7).map((i) => [264, 156 + i * 30] as const)])}<At x={150} y={28} s={1.7}><Star /></At><At x={96} y={34} s={0.8}><Star fill={CREAM} /></At><At x={204} y={34} s={0.8}><Star fill={CREAM} /></At></>,
};
/** A lit sign with an arrow, as over a fairground booth. */
const marquee = {
  name: "malam-papan", box: "0 0 300 380",
  art: <><path d="M150 4L176 40H124Z" fill={GOLD} /><rect x="18" y="34" width="264" height="328" rx="26" fill={TEAL} /><rect x="30" y="46" width="240" height="304" rx="18" fill={INK} /><rect x="24" y="40" width="252" height="316" rx="22" fill="none" stroke={GOLD} stroke-width="3" /></>,
  over: <>{bulbsOn([...range(8).map((i) => [46 + i * 29.7, 58] as const), ...range(9).map((i) => [254, 88 + i * 28] as const), ...range(8).map((i) => [254 - i * 29.7, 338] as const), ...range(9).map((i) => [46, 312 - i * 28] as const)], 4.6)}<At x={150} y={34} s={1.35}><Star /></At></>,
};
const wheelFrame = {
  name: "malam-bianglala", box: "-150 -150 300 300",
  art: <><g class="bianglala">{range(12).map((i) => { const [x, y] = polar(i * 30, 122); return <path d={`M0 0L${x} ${y}`} stroke={i % 2 ? PINK : CYAN} stroke-width="4" />; })}<circle r="122" fill="none" stroke={CREAM} stroke-width="6" />{range(12).map((i) => { const [x, y] = polar(i * 30, 122); return <g transform={`translate(${x} ${y})`}><g class="kabin-malam"><At x={0} y={-10} s={0.72}><Cabin i={i} /></At></g></g>; })}</g><circle r="98" fill={ROSE} /><circle r="92" fill={GOLD} /></>,
};
/** An admission ticket, torn at both sides. */
const ticket = {
  name: "malam-karcis", box: "0 0 300 300",
  art: <g transform="rotate(-3 150 150)"><path d={`M18 24H282${range(8).map(() => "a14 14 0 0 0 0 28").join("v3")}V276H18V269${range(8).map(() => "a14 14 0 0 0 0-28").join("v-3")}Z`} fill={GOLD} /><rect x="38" y="34" width="224" height="232" fill="none" stroke={ROSE} stroke-width="3" stroke-dasharray="8 6" /></g>,
  over: <><At x={50} y={52} r={-12} s={1.5}><Star fill={ROSE} /></At><At x={256} y={246} r={14} s={1.7}><Star fill={PINK} /></At></>,
};
const stage = {
  name: "malam-panggung", box: "0 0 300 230",
  art: <><path d="M20 40V214M280 40V214" stroke={WOOD} stroke-width="12" /><rect x="22" y="44" width="256" height="156" fill={INK} /><rect x="6" y="200" width="288" height="20" rx="4" fill={WOOD} /><path d="M6 203H294" stroke={GOLD} stroke-width="5" /></>,
  over: <>{range(10).map((i) => <path d={`M${i * 30} 34H${(i + 1) * 30}V48q-15 17-30 0Z`} fill={i % 2 ? CREAM : ROSE} />)}{range(10).map((i) => <path d={`M${30 + i * 24} 4H${54 + i * 24}L${(i + 1) * 30} 35H${i * 30}Z`} fill={i % 2 ? CREAM : ROSE} />)}{bulbsOn(range(8).map((i) => [27 + i * 35, 210] as const), 4)}</>,
};

export const FIREWORKS_BODY = {
  heading: (
    <svg viewBox="-130 0 260 64" class="h-14"><Both><path class="ekor-malam" pathLength="1" d="M20 54C52 60 88 50 112 26" fill="none" stroke={GOLD} stroke-width="2.6" stroke-linecap="round" /><g transform="translate(116 20)"><g class="letus-kecil step-4"><At x={0} y={0} s={0.22}><Burst fill={PINK} rays={10} /></At></g></g><g transform="translate(66 46)"><g class="letus-kecil step-2"><At x={0} y={0} s={0.36}><Star fill={CYAN} /></At></g></g></Both><g transform="translate(0 30)"><g class="letus-kecil step-1"><At x={0} y={0} s={0.5}><Burst fill={GOLD} /></At></g></g></svg>
  ),
  seal: <svg viewBox="-32 -32 64 64">{range(12).map((i) => <g transform={`rotate(${i * 30})`}><path d={i % 2 ? "M0-9V-17" : "M0-9V-22"} stroke="currentColor" stroke-width="3" stroke-linecap="round" /><circle cy={i % 2 ? -22 : -28} r="2.2" fill="currentColor" /></g>)}<circle r="4.5" fill="currentColor" /></svg>,
  band: (
    <svg viewBox="-1200 0 2400 52" preserveAspectRatio="xMidYMid slice" class="h-13 w-full"><rect x="-1200" width="2400" height="52" fill={ROSE} />{range(60).map((i) => <path d={`M${-1200 + i * 40} 0h20l20 26l-20 26h-20l20-26z`} fill={i % 2 ? CREAM : GOLD} />)}<path d="M-1200 4H1200M-1200 48H1200" stroke={INK} stroke-width="8" />{range(80).map((i) => <><circle cx={-1185 + i * 30} cy="4" r="2.6" fill={light(i)} /><circle cx={-1185 + i * 30} cy="48" r="2.6" fill={light(i + 2)} /></>)}</svg>
  ),
  ending: (
    <svg viewBox="-450 0 900 210" preserveAspectRatio="xMidYMax slice" class="h-44 w-full md:aspect-[900/210] md:h-auto">
      {([[-330, 60, 0.62], [-150, 44, 0.5], [178, 46, 0.56], [350, 62, 0.62]] as const).map(([x, y, s], i) => <g transform={`translate(${x} ${y})`}><g class={`letus-malam step-${i * 2 + 1}`}><At x={0} y={0} s={s}>{i % 2 ? <Willow /> : <Burst fill={light(i + 1)} />}</At></g></g>)}
      <g transform="translate(0 -28) scale(.46)">{range(24).map((i) => <Tower x={-1130 + i * 94} w={86} h={96 + ((i * 53) % 96)} fill="#2a2d69" seed={i} />)}<rect x="-1200" y="432" width="2400" height="34" fill="#4b3f7d" /></g>
      <g transform="translate(0 94) scale(.52)"><Wheel /></g>
      <Both>{range(5).map((i) => <At x={118 + i * 78} y={180} s={0.56}><Stall seed={i + 1} /></At>)}</Both>
      <rect x="-1200" y="180" width="2400" height="40" fill={RIVER} />{range(22).map((i) => <rect class={`pantul-malam step-${(i % 6) + 1}`} x={-450 + i * 42} y={186 + ((i * 7) % 17)} width="20" height="2.6" rx="1.3" fill={light(i)} opacity=".6" />)}
      {[-250, -96, 88, 262].map((x, i) => <g transform={`translate(${x} ${198 + (i % 2) * 5})`}><g class={`lampion-apung step-${i + 1}`}><At x={0} y={0} s={0.62}><Lantern i={i} /></At></g></g>)}
    </svg>
  ),
  frames: { arch: gate, portrait: marquee, circle: wheelFrame, polaroid: ticket, wide: stage },
};
