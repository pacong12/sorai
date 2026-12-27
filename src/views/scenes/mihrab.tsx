import type { Child } from "hono/jsx";
import { At, Both, Drawn, Pop, range, type Sheet, tone } from "./kit";

const NIGHT = tone("night");
const DUSK = tone("dusk");
const TILE = tone("tile");
const GOLD = tone("gold");
const GLOW = tone("glow");
const STONE = tone("stone");
const SHADE = tone("shade");

/** A keel arch: straight to its spring line, then curving in to a point. Foot on y = 0. */
const keel = (w: number, h: number) => {
  const spring = h - w * 1.35;
  return `M${-w} 0V${-spring}C${-w} ${-spring - w * 0.72} ${-w * 0.42} ${-h + w * 0.34} 0 ${-h}C${w * 0.42} ${-h + w * 0.34} ${w} ${-spring - w * 0.72} ${w} ${-spring}V0Z`;
};
const square = (r: number) => `M${-r} ${-r}H${r}V${r}H${-r}Z`;
/** Two squares make the eight-pointed star; radius about r. */
const Star8 = ({ r = 20, fill = GOLD, line }: { r?: number; fill?: string; line?: string }) => {
  const paint = line ? { fill: "none", stroke: line, "stroke-width": 1.8 } : { fill };
  return <>{[0, 45].map((turn) => <path d={square(r * 0.72)} transform={`rotate(${turn})`} {...paint} />)}</>;
};
/** A tile of the wall: a star in a star. */
export const Tile8 = ({ s = 1 }: { s?: number }) => <g transform={`scale(${s})`}><Star8 r={24} fill={GOLD} /><Star8 r={20.5} fill={TILE} /><Star8 r={11} fill={STONE} /><circle r="3.4" fill={GOLD} /></g>;

/** A brass lamp hanging from 0,0 on a chain of the given length. */
const Lantern = ({ chain, step, short = false }: { chain: number; step: number; /** Hung from the arch, not from the top of the page. */ short?: boolean }) => (
  <g class={`mihrab-lamp step-${step % 8}`}>
    <path d={`M0 ${short ? chain - 34 : -900}V${chain}`} stroke={GOLD} stroke-width="2.4" stroke-dasharray="5 3" opacity=".5" />
    <g transform={`translate(0 ${chain})`}>
      <g class={`mihrab-light step-${step % 8}`}><circle cy="44" r="62" fill={GLOW} opacity=".16" /><circle cy="44" r="38" fill={GLOW} opacity=".24" /></g>
      <circle r="5" fill="none" stroke={GOLD} stroke-width="3" /><path d="M0 6C-7 14-20 16-20 26H20C20 16 7 14 0 6Z" fill={GOLD} /><path d="M-18 28H18L26 48L14 74H-14L-26 48Z" fill={GLOW} /><path d="M-18 28L-7 48L-14 74M18 28L7 48L14 74M-26 48H26M-7 48H7M-18 28H18L26 48L14 74H-14L-26 48Z" fill="none" stroke={GOLD} stroke-width="3.2" stroke-linejoin="round" /><path d="M-16 74H16L8 84H-8ZM-3 84H3L0 98Z" fill={GOLD} />
    </g>
  </g>
);

/** The next arch of the hall: its wall, the row of tiles round its edge and the pillars. */
const Portal = ({ w, h, wall, step, tiles }: { w: number; h: number; wall: string; step: number; tiles: number }) => (
  <g class={`portal step-${step}`}>
    <path d={`M-1600 60V-1300H1600V60ZM${keel(w, h).slice(1)}`} fill={wall} fill-rule="evenodd" />
    <path d={keel(w + 15, h + 24)} fill="none" stroke={GOLD} stroke-width="2.4" opacity=".75" /><path d={keel(w + 1, h + 1)} fill="none" stroke={GOLD} stroke-width="5" />
    {range(tiles).map((i) => <Both><path d="M0-7L7 0L0 7L-7 0Z" fill={GOLD} opacity=".6" transform={`translate(${w + 34} ${-24 - i * 44})`} /></Both>)}
    <Both><path d={`M${w - 4} 0h34v-16h-5v-10h-24v10h-5Z`} fill={GOLD} /><path d={`M${w + 1} ${-(h - w * 1.35)}h24l5-16h-34Z`} fill={GOLD} /></Both>
  </g>
);

const Minaret = ({ h }: { h: number }) => <><path d={`M-9 0V${-h}H9V0Z`} fill={DUSK} /><path d={`M-14 ${-h * 0.62}H14V${-h * 0.62 - 7}H-14ZM-14 ${-h}H14V${-h - 7}H-14ZM-9 ${-h - 7}C-9 ${-h - 26} 0 ${-h - 30} 0 ${-h - 46}C0 ${-h - 30} 9 ${-h - 26} 9 ${-h - 7}Z`} fill={GOLD} /></>;
const Mosque = () => <><Both><At x={92} y={0}><Minaret h={150} /></At></Both><path d="M-72 0V-58H72V0Z" fill={DUSK} /><path d="M-52-58C-64-92-22-112 0-140C22-112 64-92 52-58Z" fill={TILE} /><path d="M-52-58C-64-92-22-112 0-140" fill="none" stroke={GOLD} stroke-width="3" /><path d="M0-140V-154M-5-160A7 7 0 1 0 5-160A8.5 8.5 0 0 1-5-160Z" fill={GOLD} stroke={GOLD} stroke-width="2.4" /><path d="M-72-58H72" stroke={GOLD} stroke-width="4" />{[-48, -24, 0, 24, 48].map((x, i) => <path d={keel(i === 2 ? 11 : 8, i === 2 ? 44 : 32)} transform={`translate(${x} 0)`} fill={GLOW} class={`flicker step-${i}`} />)}</>;

/** Walking down a hall of arches towards the light. */
export const mihrab: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <defs><radialGradient id="mihrab-dawn" cx="0" cy="330" r="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color={GLOW} /><stop offset=".45" stop-color={GLOW} stop-opacity=".45" /><stop offset="1" stop-color={DUSK} stop-opacity="0" /></radialGradient></defs>
        <rect x="-240" y="40" width="480" height="480" fill={DUSK} /><rect x="-300" y="60" width="600" height="460" fill="url(#mihrab-dawn)" class="flicker" />
      </>
    ),
  },
  { depth: 2, art: <At x={0} y={462}><Portal w={122} h={318} wall={DUSK} step={1} tiles={4} /></At> },
  { depth: 3, art: <><At x={0} y={486}><Portal w={166} h={420} wall={NIGHT} step={3} tiles={6} /></At><Both><At x={92} y={0} s={0.7}><Lantern chain={236} step={2} short /></At></Both></> },
  {
    depth: 4,
    art: (
      <>
        <path d="M-122 462H122L330 900H-330Z" fill={STONE} /><path d="M-166 486H166L190 520H-190Z" fill={SHADE} />{range(9).map((i) => <path d={`M${(i - 4) * 30} 464L${(i - 4) * 62} 620`} stroke={GOLD} stroke-width="1.6" opacity=".6" />)}<path d="M-134 478H134M-150 498H150M-172 516H172" stroke={GOLD} stroke-width="1.6" opacity=".6" />
        <path d="M-1600 486H-166L-330 900H-1600ZM1600 486H166L330 900H1600Z" fill={DUSK} />
        <Both>{range(5).map((i) => <At x={330 + i * 250} y={486}><path d={keel(76, 300)} fill={DUSK} stroke={GOLD} stroke-width="4" /><path d={keel(60, 262)} fill={TILE} opacity=".55" /><At x={0} y={-120} s={1.5}><Tile8 /></At></At>)}{range(5).map((i) => <At x={204 + i * 250} y={0}><Lantern chain={[150, 60, 130, 80, 140][i] ?? 90} step={i + 4} /></At>)}</Both>
      </>
    ),
  },
];

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const HOLY: readonly string[] = ["eid_fitr", "syukuran", "aqiqah", "khitanan", ""];

const Pigeon = () => <><path d="M-22-6C-34-2-44 6-52 5C-46-4-36-13-26-17Z" fill={SHADE} /><path d="M-28-14C-20-28 0-28 8-33C10-44 24-46 28-37L35-33L27-31C26-15 13-3-4-3C-16-3-25-6-28-14Z" fill="#fff" /><path d="M-14-20C-6-26 8-24 12-18C4-10-10-10-14-20Z" fill={SHADE} /><circle cx="22" cy="-38" r="1.6" fill={NIGHT} /><path d="M28-37L35-33L27-33Z" fill={GOLD} /><path d="M-3-3V3M4-4V3" stroke={GOLD} stroke-width="2" /></>;
/** A fountain with a star-shaped basin. */
const Fountain = () => <><path d="M-70 0H70L58-20H-58Z" fill={STONE} /><path d="M-62-14H62" stroke={TILE} stroke-width="6" stroke-dasharray="10 6" /><path d="M-6-20H6V-50H-6Z" fill={SHADE} /><path d="M-32-50H32Q26-62 0-62T-32-50Z" fill={STONE} /><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">{range(4).map((i) => <path class={`mihrab-water step-${i * 2}`} d={`M0-62C${[-10, 10, -22, 22][i]}-100 ${[-26, 26, -44, 44][i]}-96 ${[-30, 30, -50, 50][i]}-24`} pathLength="1" />)}</g></>;

/** At the end of the hall: a pair of doves before the mosque for a couple, the crescent on holy days, a fountain otherwise. */
export function mihrabProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><At x={0} y={462} s={0.92}><g class="mihrab-far"><Mosque /></g></At><At x={-34} y={490} s={0.95}><g class="mihrab-dove"><Pigeon /></g></At><g transform="translate(34 490) scale(-.95 .95)"><g class="mihrab-dove"><Pigeon /></g></g><path d="M0 466C-13 456-7 446 0 452C7 446 13 456 0 466Z" fill={GOLD} class="flicker" /></>;
  if (HOLY.includes(occasion)) return <><At x={0} y={462} s={0.92}><g class="mihrab-far"><Mosque /></g></At><Pop x={0} y={240} s={1.2}><path d="M16-26A32 32 0 1 0 16 26A26 26 0 1 1 16-26Z" fill={GOLD} /><At x={18} y={0}><Star8 r={11} fill={GLOW} /></At></Pop><Both><At x={-60} y={492} s={0.6}><Pigeon /></At></Both></>;
  return <><At x={0} y={488} s={1.1}><Fountain /></At><Both><At x={96} y={490} s={0.8}><Pigeon /></At></Both><Pop x={0} y={264}><Tile8 s={1.7} /></Pop></>;
}

/** Carved stone that steps down in rows. */
export const mihrabValance = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="30" fill={STONE} />{range(41).map((i) => <At x={(i - 20) * 60} y={15}><Tile8 s={0.48} /></At>)}{range(41).map((i) => <At x={(i - 20) * 60 + 30} y={15}><path d="M0-8L8 0L0 8L-8 0Z" fill={TILE} /></At>)}
    {range(61).map((i) => <path d="M-20 0H20C20 14 8 18 0 34C-8 18-20 14-20 0Z" fill={i % 2 ? STONE : SHADE} transform={`translate(${(i - 30) * 40} 30)`} />)}{range(60).map((i) => <path d="M-10 0H10C10 9 4 11 0 22C-4 11-10 9-10 0Z" fill={GOLD} transform={`translate(${(i - 30) * 40 + 20} 32)`} />)}<path d="M-1200 31H1200" stroke={GOLD} stroke-width="4" />
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both><Drawn d="M30 30L42 18L54 30L66 42L78 30L90 18L102 30H122" color={GOLD} width={2.4} /><Drawn d="M30 30L42 42L54 30L66 18L78 30L90 42L102 30" color={TILE} width={2.4} step={2} /><circle cx="124" cy="30" r="3.6" fill={GOLD} /></Both><Pop x={0} y={30}><Tile8 s={0.98} /></Pop>
  </svg>
);
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d={square(16)} /><path d={square(16)} transform="rotate(45)" /><path d="M5-10A11 11 0 1 0 5 10A9 9 0 1 1 5-10Z" fill="currentColor" stroke="none" /></g></svg>;
const band = (
  <svg viewBox="-1200 0 2400 64" preserveAspectRatio="xMidYMid slice" class="h-16 w-full">
    <rect x="-1200" width="2400" height="64" fill={STONE} />{range(43).map((i) => <At x={(i - 21) * 58} y={32}><Tile8 s={0.98} /></At>)}{range(43).map((i) => <At x={(i - 21) * 58 + 29} y={32}><path d="M0-22L6-6L0 0L-6-6ZM0 22L6 6L0 0L-6 6Z" fill={GOLD} /></At>)}<path d="M-1200 3H1200M-1200 61H1200" stroke={GOLD} stroke-width="4" />
  </svg>
);
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <rect x="-1200" width="2400" height="190" fill={NIGHT} />{range(40).map((i) => <circle cx={((i * 197) % 1700) - 850} cy={(i * 41) % 110} r={1 + (i % 3) * 0.6} fill={GLOW} class={`flicker step-${i % 8}`} />)}<path d="M-130 26A24 24 0 1 0-106 64A19 19 0 1 1-130 26Z" fill={GOLD} /><At x={0} y={176} s={0.92}><Mosque /></At>
    <Both>{range(8).map((i) => <At x={170 + i * 92} y={190}><path d={`M-46 0V-96H46V0ZM${keel(30, 80).slice(1)}`} fill={DUSK} fill-rule="evenodd" /><path d={keel(31, 81)} fill="none" stroke={GOLD} stroke-width="2.6" /><path d="M-46-96H46" stroke={GOLD} stroke-width="4" /><circle cy="-44" r="12" fill={GLOW} opacity=".8" class={`flicker step-${i}`} /></At>)}</Both><rect x="-1200" y="176" width="2400" height="14" fill={STONE} />
  </svg>
);

const niche = {
  name: "mihrab-niche",
  box: "-150 -400 300 400",
  over: (
    <>
      <path d={`M-150 0V-400H150V0ZM${keel(104, 356).slice(1)}`} fill={NIGHT} fill-rule="evenodd" /><path d={keel(104, 356)} fill="none" stroke={GOLD} stroke-width="7" /><path d={keel(116, 374)} fill="none" stroke={GOLD} stroke-width="2" /><rect x="-145" y="-395" width="290" height="390" fill="none" stroke={GOLD} stroke-width="4" />
      <Both><At x={112} y={-360}><Tile8 s={1.15} /></At><At x={134} y={-306} s={0.6}><Tile8 /></At><path d="M106-8H146V-22H140V-34H112V-22H106Z" fill={GOLD} /></Both><path d="M-150-10H150V0H-150Z" fill={GOLD} /><At x={0} y={-376}><Star8 r={12} fill={GLOW} /></At>
    </>
  ),
};
const rosette = {
  name: "mihrab-star",
  box: "-150 -150 300 300",
  art: <>{[0, 45].map((turn) => <path d={square(108)} transform={`rotate(${turn})`} fill={NIGHT} stroke={GOLD} stroke-width="5" stroke-linejoin="round" />)}{range(8).map((i) => <g transform={`rotate(${i * 45 + 22.5}) translate(0 -118)`}><path d="M0-14L9 0L0 14L-9 0Z" fill={TILE} stroke={GOLD} stroke-width="2" /></g>)}</>,
  over: <><circle r="94" fill="none" stroke={GOLD} stroke-width="7" /><circle r="94" fill="none" stroke={NIGHT} stroke-width="3" stroke-dasharray=".1 10.9" stroke-linecap="round" /></>,
};
/** A page from an illuminated book. */
const page = (name: string, h: number) => ({
  name,
  box: `0 0 300 ${h}`,
  art: <><rect width="300" height={h} fill={NIGHT} /><rect x="6" y="6" width="288" height={h - 12} fill="none" stroke={GOLD} stroke-width="3" />{range(7).map((i) => <><At x={24 + i * 42} y={24}><Tile8 s={0.62} /></At><At x={24 + i * 42} y={h - 24}><Tile8 s={0.62} /></At></>)}{range(Math.floor((h - 90) / 42)).map((i) => <><At x={24} y={66 + i * ((h - 132) / Math.max(1, Math.floor((h - 90) / 42) - 1))}><Tile8 s={0.62} /></At><At x={276} y={66 + i * ((h - 132) / Math.max(1, Math.floor((h - 90) / 42) - 1))}><Tile8 s={0.62} /></At></>)}</>,
  over: <rect x="42" y="42" width="216" height={h - 84} fill="none" stroke={GOLD} stroke-width="6" />,
});

/** Inside of the hall, as src/views/scenes/body.tsx asks of every theme. */
export const MIHRAB_BODY = { heading, seal, band, ending, frames: { arch: niche, circle: rosette, polaroid: rosette, portrait: page("mihrab-page", 380), wide: page("mihrab-wide", 230) } };
