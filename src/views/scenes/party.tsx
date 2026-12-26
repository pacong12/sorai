import type { Child } from "hono/jsx";
import { At, Both, Ground, range, Ridge, type Sheet } from "./kit";

const PARTY = ["#ff5d73", "#ffc93c", "#2bb3a8", "#6c5ce7", "#ff8fc7"] as const;

/** A party colour. src/party.css sets the variables again for a wedding, so one drawing serves both. */
export const tone = (index: number) => `var(--party-${index % PARTY.length}, ${PARTY[index % PARTY.length]})`;
const INK = "var(--party-ink, #5b4b8a)";
const ICING = "var(--party-icing, #fff7fb)";
/** An outline that only white-and-gold needs, where pale shapes would melt into the sky. */
const EDGE = { stroke: "var(--party-edge, none)", "stroke-width": "2" };
const PAPER = "#fffdfa";

/** The string hangs from 0,0, the knot. */
export function Balloon({ fill }: { fill: string }) {
  return (
    <>
      <path d="M0 0C-34-22-44-48-44-68A44 46 0 0 1 44-68C44-48 34-22 0 0Z" fill={fill} {...EDGE} />
      <path d="M-7 7L0-2L7 7Z" fill={fill} />
      <path d="M4-6C30-26 38-48 36-70C34-44 24-24 4-6Z" fill="#2a1a40" opacity=".12" />
      <ellipse cx="-17" cy="-82" rx="8" ry="14" fill="#ffffff" opacity="0.55" transform="rotate(24 -17 -82)" />
    </>
  );
}

/** Blown up in its turn: src/party.css gives every step its own delay. */
const Puff = ({ step, children }: { step: number; children: Child }) => <g class={`puff step-${step % 8}`}>{children}</g>;

/** Three balloons on strings held at 0,90. */
const Bunch = ({ from }: { from: number }) => (
  <g class={`tether step-${from % 8}`}>
    {range(3).map((b) => (
      <>
        <path d={`M${(b - 1) * 46} ${-b * 22}Q0 60 0 90`} fill="none" stroke={INK} stroke-width="2" />
        <At x={(b - 1) * 46} y={-b * 22}><Puff step={from + b}><Balloon fill={tone(from + b)} /></Puff></At>
      </>
    ))}
  </g>
);

type Swag = { x: number; y: number; width: number; sag: number; flags: number; from: number; size?: number };

/** One bow of pennants on a string. */
const Pennants = ({ x, y, width, sag, flags, from, size = 34 }: Swag) => (
  <>
    <path d={`M${x} ${y}Q${x + width / 2} ${y + sag * 2} ${x + width} ${y}`} fill="none" stroke={INK} stroke-width={size / 12} />
    {range(flags).map((i) => {
      const t = (i + 0.5) / flags;
      return <At x={x + t * width} y={y + sag * 4 * t * (1 - t)}><path class={`flag step-${i % 8}`} d={`M${-size / 2} 0h${size}l${-size / 2} ${size}Z`} fill={tone(from + i)} /></At>;
    })}
  </>
);

const Bunting = ({ y, sag }: { y: number; sag: number }) => <>{range(12).map((s) => <Pennants x={-1800 + s * 300} y={y} width={300} sag={sag} flags={6} from={s} />)}</>;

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

function Tier({ y, width, height, fill }: { y: number; width: number; height: number; fill: string }) {
  const drops = Math.round(width / 26);
  const step = width / drops;
  return (
    <>
      <rect x={-width / 2} y={y} width={width} height={height} rx="8" fill={fill} {...EDGE} />
      <path d={`M${-width / 2} ${y + 14}V${y + 6}Q${-width / 2} ${y} ${-width / 2 + 8} ${y}H${width / 2 - 8}Q${width / 2} ${y} ${width / 2} ${y + 6}V${y + 14}${range(drops).map((i) => `q${-step / 2} ${i % 2 ? 34 : 22} ${-step} 0`).join("")}Z`} fill={ICING} {...EDGE} />
    </>
  );
}

const Cake = () => (
  <>
    <ellipse cx="0" cy="468" rx="150" ry="16" fill={INK} />
    <path d="M-118 468L-100 446H100L118 468Z" fill="var(--party-stand, #7c6bb0)" />
    <g class="tier tier-0">
      <Tier y={356} width={196} height={92} fill={tone(4)} />
      {range(9).map((i) => <circle cx={-80 + i * 20} cy={414 + (i % 2) * 14} r="5" fill={tone(i)} />)}
    </g>
    <g class="tier tier-1"><Tier y={278} width={142} height={80} fill={tone(1)} /></g>
    <g class="tier tier-2"><Tier y={214} width={92} height={66} fill={tone(2)} /></g>
  </>
);

/** Confetti shot up and outwards from 0,0; the paths are in src/party.css. Hidden in the still pictures, which have no stylesheet. */
const Confetti = () => (
  <>
    {range(20).map((i) => (
      <g class={`shot shot-${i}`} visibility="hidden">
        {i % 3 ? <rect x="-4" y="-7" width="8" height="14" rx="1" fill={tone(i)} /> : <circle r="5" fill={tone(i)} />}
      </g>
    ))}
  </>
);

/** What tops the cake: rings for a couple's wedding, candles and two party poppers on any other day. */
export const partyProps = (occasion: string): Child =>
  occasion === "wedding" || occasion === "engagement" ? (
    <At x={0} y={194}><g class="topper" fill="none" stroke="var(--party-3, #c7953a)" stroke-width="6"><circle cx="-13" r="20" /><circle cx="13" r="20" /><path d="M13-20L6-30L13-36L20-30Z" fill="#ffffff" stroke-width="2" /></g></At>
  ) : (
    <>
      <g class="topper">
        {[-28, 0, 28].map((x, i) => (
          <>
            <rect x={x - 4} y="176" width="8" height="40" fill={tone(i + 3)} />
            <At x={x} y={175}><g class={`flame step-${i * 2}`}><path d="M0-31Q11-13 0-1Q-11-13 0-31Z" fill="#ffb02e" /><path d="M0-19Q5-9 0-2Q-5-9 0-19Z" fill="#fff3c4" /></g></At>
          </>
        ))}
      </g>
      <Both>
        <At x={150} y={404}>
          <Confetti />
          <g class="popper"><path d="M-22-8L22 8L-26 62Z" fill={tone(3)} /><path d="M-23 10L10 22M-25 30L-2 38" stroke={tone(1)} stroke-width="6" /><ellipse rx="24" ry="8" transform="rotate(20)" fill={tone(1)} /></g>
        </At>
      </Both>
    </>
  );

/** A party: a tall cake between presents, under bunting. */
export const party: Sheet[] = [
  { depth: 0, art: <><Ridge y={350} height={110} step={620} fill="var(--party-hill, #ffe3ec)" /><Bunting y={60} sag={34} /></> },
  {
    depth: 1,
    art: range(7).map((i) => (
      <Both>
        <At x={250 + i * 230} y={450} s={i % 2 ? 0.8 : 1}>
          <path d="M-90 0V-120H90V0Z" fill="#fff" />
          {[-90, -30, 30].map((x) => <rect x={x} y="-120" width="30" height="120" fill={tone(i)} />)}
          <path d="M-112-116L0-236L112-116Z" fill={tone(i)} />
          <path d="M-37-116L0-236L37-116Z" fill="#fff" />
          <path d="M0-236V-272L30-260L0-248" fill={tone(i + 1)} />
        </At>
      </Both>
    )),
  },
  { depth: 2, art: <><Ground y={436} fill="var(--party-floor, #ffd0dd)" /><Both>{range(8).map((i) => <At x={170 + i * 170} y={400 - (i % 2) * 60} s={0.9}><Bunch from={i} /></At>)}</Both></> },
  { depth: 3, art: <Cake /> },
  { depth: 4, art: <Both>{range(9).map((i) => <At x={148 + i * 118} y={496} s={i % 2 ? 0.8 : 1}><g class={`gift step-${i}`}><Gift fill={tone(i + 2)} ribbon={tone(i + 4)} size={38} /></g></At>)}</Both> },
  { depth: 5, art: range(76).map((i) => <circle cx={-1560 + i * 41} cy={500 + (i * 37) % 24} r="6" fill={tone(i)} />) },
];

const heading = (
  <svg viewBox="-130 0 260 56" class="h-14">
    <Both><Pennants x={26} y={16} width={98} sag={8} flags={5} from={0} size={15} /></Both>
    <g transform="translate(0 36) scale(.21)"><Bunch from={0} /></g>
  </svg>
);

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 9C-9 4-13-2-13-8A13 13 0 0 1 13-8C13-2 9 4 0 9ZM0 9L-3 13H3ZM0 13Q5 17 0 22M-7-9Q-6-15 0-15" />
    </g>
  </svg>
);

/** Bunting across the whole width. */
const band = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice" class="h-23 w-full">
    <Bunting y={3} sag={20} />
  </svg>
);

/** After the party: the cake, the presents and balloons still on their strings. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <Both>{range(4).map((i) => <At x={96 + i * 98} y={i % 2 ? 128 : 140} s={i % 2 ? 0.56 : 0.44}><Bunch from={i * 2} /></At>)}</Both>
    <rect x="-1200" y="174" width="2400" height="16" fill="var(--party-floor, #ffd0dd)" />
    <g transform="translate(0 -26) scale(.44)"><Cake /></g>
    <Both>{range(5).map((i) => <At x={104 + i * 84} y={182} s={i % 2 ? 0.55 : 0.75}><g class={`gift step-${i}`}><Gift fill={tone(i + 2)} ribbon={tone(i + 4)} size={26} /></g></At>)}</Both>
  </svg>
);

/** Loose balloons, as a decorator would bunch them: x, y and radius. */
type Loose = readonly (readonly [x: number, y: number, r: number])[];
export const Garland = ({ at }: { at: Loose }) => (
  <>
    {at.map(([x, y, r], i) => (
      <At x={x} y={y}>
        <Puff step={i}><circle r={r} fill={tone(i * 2)} {...EDGE} /><ellipse cx={-r * 0.36} cy={-r * 0.4} rx={r * 0.16} ry={r * 0.26} fill="#fff" opacity=".6" transform={`rotate(35 ${-r * 0.36} ${-r * 0.4})`} /></Puff>
      </At>
    ))}
  </>
);

/** The photo is printed on one big balloon. */
const balloon = {
  name: "party-balloon",
  box: "0 0 300 400",
  art: (
    <>
      <path d="M150 336C146 356 160 368 150 398" fill="none" stroke={INK} stroke-width="3" />
      <path d="M150 326C64 288 10 226 10 148A140 144 0 0 1 290 148C290 226 236 288 150 326Z" fill={tone(1)} />
    </>
  ),
  over: (
    <>
      <path d="M44 128C50 78 78 48 116 36" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".75" />
      <path d="M134 344L150 322L166 344Z" fill={tone(1)} />
      <Garland at={[[56, 306, 34], [22, 268, 21], [98, 334, 23], [30, 342, 17], [246, 300, 30], [276, 262, 18], [208, 332, 20], [264, 336, 14]]} />
    </>
  ),
};

/** A garland of balloons grows around a round photo. */
const garland = {
  name: "party-garland",
  box: "-150 -150 300 300",
  art: <circle r="128" fill={PAPER} stroke={tone(1)} stroke-width="5" />,
  over: <Garland at={[[-104, 74, 31], [-124, 26, 22], [-68, 112, 26], [-28, 128, 19], [-130, -20, 16], [-122, 112, 18], [104, -74, 27], [70, -108, 20], [126, -32, 18], [120, -108, 13]]} />,
};

/** A picture card carried up by three balloons. */
const lifted = {
  name: "party-lift",
  box: "0 0 300 470",
  art: (
    <>
      <path d="M150 170Q120 130 92 118M150 170Q150 130 150 104M150 170Q180 130 208 118" fill="none" stroke={INK} stroke-width="2.5" />
      <rect x="24" y="168" width="252" height="296" rx="10" fill={PAPER} stroke={tone(1)} stroke-width="5" />
    </>
  ),
  over: <>{([[92, 118, 0, 0.86], [208, 118, 2, 0.86], [150, 104, 3, 0.96]] as const).map(([x, y, i, s]) => <At x={x} y={y} s={s}><Puff step={i}><Balloon fill={tone(i)} /></Puff></At>)}</>,
};

/** An instant photo stuck up with balloons in its corner. */
const snap = {
  name: "party-snap",
  box: "0 0 300 340",
  art: <g transform="rotate(-3 150 170)"><rect x="14" y="14" width="272" height="312" rx="6" fill="#ffffff" stroke="#e8dfd2" stroke-width="2" /></g>,
  over: <><Garland at={[[266, 298, 30], [226, 318, 21], [286, 254, 20], [192, 328, 13]]} /><path d="M104 2L190-4L192 20L106 26Z" fill={tone(1)} opacity=".85" /></>,
};

/** A wide print under its own bunting. */
const wide = {
  name: "party-wide",
  box: "0 0 300 220",
  art: <rect x="6" y="16" width="288" height="198" rx="10" fill={PAPER} stroke={tone(1)} stroke-width="4" />,
  over: <><Pennants x={2} y={10} width={148} sag={9} flags={6} from={0} size={20} /><Pennants x={150} y={10} width={148} sag={9} flags={6} from={1} size={20} /><Garland at={[[22, 192, 24], [52, 206, 16], [10, 158, 14], [278, 192, 24], [248, 206, 16], [290, 158, 14]]} /></>,
};

const burst = (
  <div class="burst" aria-hidden="true">
    {range(2).map(() => <svg viewBox="0 0 100 100"><Confetti /></svg>)}
  </div>
);

/** Inside of the balloon party, as src/views/scenes/body.tsx asks of every theme. */
export const PARTY_BODY = { heading, seal, band, ending, burst, frames: { arch: balloon, circle: garland, portrait: lifted, polaroid: snap, wide } };
