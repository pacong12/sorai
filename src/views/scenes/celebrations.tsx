import { At, Both, Flower, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const ROSES = [
  { petals: 8, petal: "#f3a6b4", heart: "#c9536b" },
  { petals: 8, petal: "#fbe3df", heart: "#e39aa5" },
  { petals: 8, petal: "#d9627b", heart: "#9c2f49" },
] as const;

function RoseCluster({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      {[-70, -20, 40, 95, 150, 215].map((r) => <g transform={`rotate(${r})`}><Leaf fill={r % 20 ? "#7d9b76" : "#9db592"} /></g>)}
      <At x={-15} y={5} s={1.15}><Flower {...ROSES[0]} /></At>
      <At x={14} y={-8} s={1.3}><Flower {...ROSES[2]} /></At>
      <At x={10} y={17} s={0.95}><Flower {...ROSES[1]} /></At>
    </g>
  );
}

/** Where the flowers sit on one half of the arch, from its foot to its top. */
const ARCH_FLOWERS = [[-150, 432, 1], [-156, 392, 0.8], [-150, 350, 0.95], [-156, 305, 0.75], [-150, 262, 1], [-141, 218, 0.9], [-116, 178, 1.05], [-78, 150, 0.95], [-38, 134, 1.05]] as const;

/** A garden wedding: a white arch covered in roses at the end of the aisle. */
export const roses: Sheet[] = [
  { depth: 0, art: <><Ridge y={330} height={80} step={700} fill="#dfe8d6" /><Ridge y={368} height={50} step={520} fill="#cbdabf" /></> },
  {
    depth: 1,
    art: range(9).map((i) => (
      <Both>
        <At x={235 + i * 130} y={440} s={i % 2 ? 1 : 0.8}>
          <path d="M-5 0V-90H5V0Z" fill="#9a7b62" />
          <circle cx="0" cy="-125" r="62" fill={i % 2 ? "#a9c09d" : "#94b088"} />
          <circle cx="-34" cy="-96" r="38" fill={i % 2 ? "#b8ccad" : "#a5bd99"} />
        </At>
      </Both>
    )),
  },
  { depth: 2, art: <><Ground y={420} fill="#b9cda9" /><path d="M-46 420H46L150 1300H-150Z" fill="#fbf3ec" /></> },
  {
    depth: 3,
    art: (
      <>
        <path d="M-150 450V270C-150 90 150 90 150 270V450" fill="none" stroke="#fffdfa" stroke-width="16" />
        <path d="M-128 450V274C-128 118 128 118 128 274V450" fill="none" stroke="#eadfd5" stroke-width="5" />
        <Both>
          <path d="M-128 200C-96 250-112 360-126 440H-142V210Z" fill="#fffdfa" opacity="0.85" />
          {ARCH_FLOWERS.map(([x, y, s]) => <At x={x} y={y}><RoseCluster s={s} /></At>)}
        </Both>
        <At x={0} y={130}><RoseCluster s={1.15} /></At>
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <Both>
        {range(3).map((i) => (
          <At x={118 + i * 74} y={470 + i * 8} s={1 + i * 0.1}>
            <path d="M-14-6H14L10 40H-10Z" fill="#fffdfa" />
            <path d="M-14-6H14V2H-14Z" fill="#eadfd5" />
            <At x={0} y={-16}><RoseCluster s={0.8} /></At>
          </At>
        ))}
      </Both>
    ),
  },
  {
    depth: 5,
    art: (
      <Both>
        {range(12).map((i) => <At x={205 + i * 82} y={520 - (i % 3) * 12}><RoseCluster s={1.25} /></At>)}
      </Both>
    ),
  },
];

type BalloonProps = { fill: string; shine?: string };

/** The string hangs from 0,0, the knot. */
export function Balloon({ fill, shine = "#ffffff" }: BalloonProps) {
  return (
    <>
      <path d="M0 0C-34-22-44-48-44-68A44 46 0 0 1 44-68C44-48 34-22 0 0Z" fill={fill} />
      <path d="M-7 7L0-2L7 7Z" fill={fill} />
      <ellipse cx="-17" cy="-82" rx="8" ry="14" fill={shine} opacity="0.55" transform="rotate(24 -17 -82)" />
    </>
  );
}

const PARTY = ["#ff5d73", "#ffc93c", "#2bb3a8", "#6c5ce7", "#ff8fc7"] as const;
const color = (index: number) => PARTY[index % PARTY.length] ?? PARTY[0];

function Bunting({ y, sag, from }: { y: number; sag: number; from: number }) {
  return range(8).map((s) => {
    const left = -1200 + s * 300;
    return (
      <>
        <path d={`M${left} ${y}Q${left + 150} ${y + sag * 2} ${left + 300} ${y}`} fill="none" stroke="#5b4b8a" stroke-width="3" />
        {range(6).map((i) => {
          const t = (i + 0.5) / 6;
          return <path d={`M${left + t * 300 - 17} ${y + sag * 4 * t * (1 - t)}h34l-17 34Z`} fill={color(from + s + i)} />;
        })}
      </>
    );
  });
}

function Gift({ fill, ribbon, size }: { fill: string; ribbon: string; size: number }) {
  return (
    <>
      <rect x={-size} y={-size * 1.5} width={size * 2} height={size * 1.5} fill={fill} />
      <rect x={-size * 1.1} y={-size * 1.8} width={size * 2.2} height={size * 0.45} rx="4" fill={fill} />
      <rect x={-size * 0.16} y={-size * 1.8} width={size * 0.32} height={size * 1.8} fill={ribbon} />
      <path d={`M0 ${-size * 1.8}C${-size} ${-size * 2.7} ${-size * 1.1} ${-size * 1.7} 0 ${-size * 1.8}C${size} ${-size * 2.7} ${size * 1.1} ${-size * 1.7} 0 ${-size * 1.8}Z`} fill={ribbon} />
    </>
  );
}

function Tier({ y, width, height, fill, icing }: { y: number; width: number; height: number; fill: string; icing: string }) {
  const drops = Math.round(width / 26);
  const step = width / drops;
  return (
    <>
      <rect x={-width / 2} y={y} width={width} height={height} rx="8" fill={fill} />
      <path d={`M${-width / 2} ${y + 14}V${y + 6}Q${-width / 2} ${y} ${-width / 2 + 8} ${y}H${width / 2 - 8}Q${width / 2} ${y} ${width / 2} ${y + 6}V${y + 14}${range(drops).map((i) => `q${-step / 2} ${i % 2 ? 34 : 22} ${-step} 0`).join("")}Z`} fill={icing} />
    </>
  );
}

/** A birthday party: a tall cake between presents, under bunting. */
export const party: Sheet[] = [
  { depth: 0, art: <><Ridge y={350} height={110} step={620} fill="#ffe3ec" /><Bunting y={60} sag={34} from={0} /></> },
  {
    depth: 1,
    art: range(4).map((i) => (
      <Both>
        <At x={250 + i * 230} y={450} s={i % 2 ? 0.8 : 1}>
          <path d="M-90 0V-120H90V0Z" fill="#fff" />
          {[-90, -30, 30].map((x) => <rect x={x} y="-120" width="30" height="120" fill={color(i)} />)}
          <path d="M-112-116L0-236L112-116Z" fill={color(i)} />
          <path d="M-37-116L0-236L37-116Z" fill="#fff" />
          <path d="M0-236V-272L30-260L0-248" fill={color(i + 1)} />
        </At>
      </Both>
    )),
  },
  { depth: 2, art: <><Ground y={436} fill="#ffd0dd" /><Both>{range(5).map((i) => <At x={170 + i * 170} y={400 - (i % 2) * 60} s={0.9}>{range(3).map((b) => <><path d={`M${(b - 1) * 46} ${-b * 22}Q0 60 0 90`} fill="none" stroke="#8d7fb5" stroke-width="2" /><At x={(b - 1) * 46} y={-b * 22}><Balloon fill={color(i + b)} /></At></>)}</At>)}</Both></> },
  {
    depth: 3,
    art: (
      <>
        <ellipse cx="0" cy="468" rx="150" ry="16" fill="#5b4b8a" />
        <path d="M-118 468L-100 446H100L118 468Z" fill="#7c6bb0" />
        <Tier y={356} width={196} height={92} fill="#ff8fc7" icing="#fff7fb" />
        <Tier y={278} width={142} height={80} fill="#ffc93c" icing="#fff7fb" />
        <Tier y={214} width={92} height={66} fill="#2bb3a8" icing="#fff7fb" />
        {[-28, 0, 28].map((x, i) => (
          <>
            <rect x={x - 4} y="176" width="8" height="40" fill={color(i + 3)} />
            <path d={`M${x} 144Q${x + 11} 162 ${x} 174Q${x - 11} 162 ${x} 144Z`} fill="#ffb02e" />
          </>
        ))}
        {range(9).map((i) => <circle cx={-80 + i * 20} cy={414 + (i % 2) * 14} r="5" fill={color(i)} />)}
      </>
    ),
  },
  { depth: 4, art: <Both>{range(5).map((i) => <At x={148 + i * 118} y={496} s={i % 2 ? 0.8 : 1}><Gift fill={color(i + 2)} ribbon={color(i + 4)} size={38} /></At>)}</Both> },
  { depth: 5, art: range(60).map((i) => <circle cx={-1200 + i * 41} cy={500 + (i * 37) % 24} r="6" fill={color(i)} />) },
];

export function MortarBoard() {
  return (
    <>
      <path d="M-20-2V14Q0 26 20 14V-2Z" fill="#22304f" />
      <path d="M0-18L42 0L0 18L-42 0Z" fill="#31446e" />
      <path d="M0 0L30 6V24" fill="none" stroke="#f3b83f" stroke-width="3" />
      <path d="M26 22H34L36 36H24Z" fill="#f3b83f" />
    </>
  );
}

function CampusTree({ s }: { s: number }) {
  return (
    <g transform={`scale(${s})`}>
      <path d="M-6 0V-70H6V0Z" fill="#8a6547" />
      <ellipse cx="0" cy="-112" rx="46" ry="62" fill="#5d9a70" />
      <ellipse cx="-12" cy="-124" rx="26" ry="38" fill="#74b187" />
    </g>
  );
}

function Hall() {
  return (
    <>
      <path d="M-70 236C-70 150 70 150 70 236Z" fill="#5a86c4" />
      <path d="M-14 164V136H14V164Z" fill="#fffaf0" />
      <path d="M0 136V96L34 108L0 120" fill="#f3b83f" stroke="#22304f" stroke-width="3" />
      <rect x="-84" y="232" width="168" height="18" fill="#efe3cc" />
      <path d="M-196 292L0 222L196 292Z" fill="#fffaf0" />
      <path d="M-150 284L0 232L150 284Z" fill="#efe3cc" />
      <circle cx="0" cy="264" r="15" fill="#5a86c4" />
      <rect x="-204" y="290" width="408" height="16" fill="#efe3cc" />
      <rect x="-190" y="306" width="380" height="132" fill="#f4e8d2" />
      <path d="M-26 438V356C-26 322 26 322 26 356V438Z" fill="#22304f" />
      {[-172, -118, -64, 64, 118, 172].map((x) => (
        <>
          <rect x={x - 13} y="306" width="26" height="132" fill="#fffdf7" />
          <path d={`M${x - 4} 312V432M${x + 5} 312V432`} stroke="#e5d8bd" stroke-width="2.5" />
          <rect x={x - 18} y="304" width="36" height="9" fill="#efe3cc" />
          <rect x={x - 18} y="431" width="36" height="9" fill="#efe3cc" />
        </>
      ))}
      {range(3).map((i) => <rect x={-210 - i * 16} y={438 + i * 13} width={420 + i * 32} height="14" fill={i % 2 ? "#efe3cc" : "#fffaf0"} />)}
    </>
  );
}

/** Graduation day in front of the university hall. */
export const campus: Sheet[] = [
  { depth: 0, art: <><Ridge y={350} height={70} step={760} fill="#c3dcf2" /></> },
  { depth: 1, art: <Both>{range(5).map((i) => <><rect x={250 + i * 210} y={310 - (i % 2) * 26} width="180" height="180" fill="#e8d3bd" /><path d={`M${240 + i * 210} ${312 - (i % 2) * 26}l28-34h144l28 34Z`} fill="#b9654f" />{range(3).map((w) => range(2).map((r) => <rect x={272 + i * 210 + w * 50} y={334 - (i % 2) * 26 + r * 52} width="26" height="34" rx="13" fill="#5a86c4" />))}</>)}</Both> },
  { depth: 2, art: <Ground y={436} fill="#8cc08f" /> },
  { depth: 3, art: <Hall /> },
  { depth: 4, art: <><path d="M-110 478H110L240 1300H-240Z" fill="#f4e8d2" /><Both>{range(6).map((i) => <At x={262 + i * 118} y={486}><CampusTree s={i % 2 ? 0.85 : 1.05} /></At>)}{range(2).map((i) => <At x={150 + i * 50} y={506}><path d="M0 0V-88" stroke="#22304f" stroke-width="4" /><path d="M0-88H30V-34L15-46L0-34Z" fill={i ? "#f3b83f" : "#c8443f"} /></At>)}</Both></> },
];

function Tower({ x, width, height, fill, seed }: { x: number; width: number; height: number; fill: string; seed: number }) {
  const top = 440 - height;
  return (
    <>
      <rect x={x} y={top} width={width} height={height} fill={fill} />
      {range(Math.floor(height / 26) - 1).map((r) =>
        range(Math.floor(width / 18) - 1).map((c) => ((r * 7 + c * 5 + seed) % 3 === 0 ? <rect x={x + 12 + c * 18} y={top + 14 + r * 26} width="8" height="12" fill={(r + c) % 2 ? "#ffd88a" : "#ffb7c9"} /> : null)),
      )}
    </>
  );
}

const SKYLINE = [[-52, 104, 250], [-168, 92, 190], [74, 88, 210], [-262, 78, 150], [186, 80, 164]] as const;

/** New Year's Eve: a lit skyline behind the river. */
export const fireworks: Sheet[] = [
  { depth: 0, art: range(26).map((i) => <Tower x={-1200 + i * 94} width={84} height={96 + ((i * 53) % 90)} fill="#2c2a63" seed={i} />) },
  {
    depth: 2,
    art: (
      <>
        {SKYLINE.map(([x, width, height], i) => <Tower x={x} width={width} height={height} fill={i % 2 ? "#3a2f7c" : "#443592"} seed={i} />)}
        <path d="M0 190V110M-22 190H22L12 166H-12Z" stroke="#443592" stroke-width="7" fill="#443592" />
        <circle cx="0" cy="106" r="7" fill="#ff6f91" />
        <Both>{range(8).map((i) => <Tower x={286 + i * 112} width={96} height={130 + ((i * 71) % 110)} fill={i % 2 ? "#443592" : "#3a2f7c"} seed={i + 3} />)}</Both>
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={438} fill="#1c2358" />
        {range(44).map((i) => <rect x={-1180 + i * 54} y={452 + ((i * 29) % 60)} width={26 + (i % 3) * 14} height="4" rx="2" fill={["#ffd88a", "#ff9fb8", "#8fd8ff"][i % 3]} opacity="0.55" />)}
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <>
        <rect x="-1400" y="440" width="2800" height="9" fill="#141a45" />
        {range(6).map((i) => {
          const x = -1000 + i * 400;
          return (
            <>
              <path d={`M${x - 200} 440Q${x} 560 ${x + 200} 440`} fill="none" stroke="#141a45" stroke-width="7" transform="matrix(1 0 0 -1 0 880)" />
              {range(7).map((c) => <circle cx={x - 150 + c * 50} cy={440 - 60 * (1 - ((c - 3) / 4) ** 2)} r="4" fill="#ffd88a" />)}
            </>
          );
        })}
      </>
    ),
  },
];
