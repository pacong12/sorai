import type { Child } from "hono/jsx";
import { INK, Person } from "./folk";
import { At, Both, Drawn, Pop, range, Ridge, type Sheet, tone } from "./kit";

const CLOTH = tone("cloth");
const DARK = tone("dark");
const SECOND = tone("second");
const GOLD = tone("gold");
const HILL = tone("hill");
const SHINE = tone("shine");
const WOOD = "#8a4b2a";
const THATCH = "#4a3a34";

/** One saddle of the roof, tips up like the horns of a buffalo; the eaves are on y = 0. */
const horn = (w: number, h: number) => `M${-w * 0.86} 0C${-w * 0.97} ${-h * 0.36} ${-w * 1.04} ${-h * 0.72} ${-w * 1.1} ${-h}C${-w * 0.86} ${-h * 0.62} ${-w * 0.44} ${-h * 0.42} 0 ${-h * 0.4}C${w * 0.44} ${-h * 0.42} ${w * 0.86} ${-h * 0.62} ${w * 1.1} ${-h}C${w * 1.04} ${-h * 0.72} ${w * 0.97} ${-h * 0.36} ${w * 0.86} 0Z`;
const Roof = ({ w, h, step }: { w: number; h: number; step: number }) => (
  <g class={`gonjong step-${step}`}>
    <path d={horn(w, h)} fill={THATCH} /><path d={`M${-w * 1.1} ${-h}C${-w * 0.86} ${-h * 0.62} ${-w * 0.44} ${-h * 0.42} 0 ${-h * 0.4}C${w * 0.44} ${-h * 0.42} ${w * 0.86} ${-h * 0.62} ${w * 1.1} ${-h}`} fill="none" stroke={GOLD} stroke-width="4" stroke-linecap="round" />{[0.3, 0.16].map((part) => <path d={`M${-w * (0.92 + part * 0.16)} ${-h * part}Q0 ${-h * part * 0.4} ${w * (0.92 + part * 0.16)} ${-h * part}`} fill="none" stroke="#6b554b" stroke-width="2" />)}<path d={`M${-w * 0.88} -2H${w * 0.88}V6H${-w * 0.88}Z`} fill={GOLD} />
    <Both><path d={`M${w * 1.1} ${-h}l3-16`} stroke={GOLD} stroke-width="3" stroke-linecap="round" /><circle cx={w * 1.1 + 1.6} cy={-h - 7} r="3.4" fill={GOLD} /></Both>
  </g>
);
/** Carved in the wall: a fern shoot that curls. */
const Fern = () => <path d="M-13 9C-13-8 6-12 9-1C11 7 0 10-2 3M13 9C13 2 12-4 8-8" fill="none" stroke={GOLD} stroke-width="2.4" stroke-linecap="round" />;
/** A great house on its posts; ground at 0,0, about 400 wide. */
const House = () => (
  <>
    {range(9).map((i) => <rect x={-166 + i * 40.5} y="-44" width="8" height="44" fill={WOOD} />)}<path d="M-176-48H176V-38H-176Z" fill={GOLD} />
    <path d="M-170-134H170L178-48H-178Z" fill={CLOTH} />{range(9).map((i) => <At x={-152 + i * 38} y={-62}><Fern /></At>)}<path d="M-176-76H176" stroke={GOLD} stroke-width="3" />
    {[-132, -84, 84, 132].map((x, i) => <g transform={`translate(${x} -82)`}><rect x="-15" y="-40" width="30" height="40" fill={DARK} /><rect x="-11" y="-36" width="22" height="33" fill={SHINE} class={`flicker step-${i * 2}`} /><path d="M0-36V-3M-11-20H11" stroke={DARK} stroke-width="2.6" /><rect x="-15" y="-40" width="30" height="40" fill="none" stroke={GOLD} stroke-width="3" /></g>)}{[-108, 108].map((x) => <At x={x} y={-104} s={0.9}><Fern /></At>)}
    <At x={0} y={-132}><Roof w={184} h={104} step={0} /></At><Both><At x={92} y={-160} s={1}><Roof w={64} h={76} step={2} /></At></Both>
    <path d="M-46-48V-150H46V-48Z" fill={DARK} /><path d="M-34-48V-138H34V-48Z" fill={CLOTH} /><path d="M-20-48V-112Q0-130 20-112V-48Z" fill={SHINE} class="flicker" /><path d="M-46-48V-150H46V-48M-34-48V-138H34V-48" fill="none" stroke={GOLD} stroke-width="3" /><At x={0} y={-148}><Roof w={58} h={92} step={4} /></At><At x={0} y={-162} s={0.7}><Fern /></At>
    <path d="M-26-48H26L36 0H-36Z" fill={WOOD} />{range(4).map((i) => <path d={`M${-28 - i * 2.4} ${-38 + i * 12}H${28 + i * 2.4}`} stroke={GOLD} stroke-width="3" />)}
  </>
);
/** A barn for the rice, on four tall legs. */
const Barn = () => <><path d="M-28-46L-34 0M28-46L34 0M-10-46V0M10-46V0" stroke={WOOD} stroke-width="6" /><path d="M-34-104H34L26-46H-26Z" fill={CLOTH} /><path d="M-32-92H32M-29-70H29" stroke={GOLD} stroke-width="3" stroke-dasharray="6 5" /><At x={0} y={-102}><path d={horn(44, 74)} fill={THATCH} /><path d="M-48-74C-38-46-20-31 0-30C20-31 38-46 48-74" fill="none" stroke={GOLD} stroke-width="3" /></At></>;
/** Tall festival flags in the three colors of the country. */
const Marawa = ({ step }: { step: number }) => <><path d="M0 0V-214" stroke={WOOD} stroke-width="5" /><g class={`marawa step-${step}`}><path d="M2-212C24-216 34-202 58-208L50-150C34-146 22-158 2-152Z" fill={GOLD} /><path d="M2-152C22-158 34-146 50-150L42-92C28-90 18-100 2-94Z" fill={CLOTH} /><path d="M2-94C18-100 28-90 42-92L30-34C20-34 12-42 2-38Z" fill="#241d20" /></g><circle cy="-217" r="5" fill={GOLD} /></>;
const Umbrella = () => <><path d="M0 0V-176" stroke={WOOD} stroke-width="4" /><path d="M-62-168C-50-206 50-206 62-168Q42-178 31-166Q15-178 0-166Q-15-178-31-166Q-42-178-62-168Z" fill={GOLD} /><path d="M-31-166C-26-190-10-196 0-198M31-166C26-190 10-196 0-198" fill="none" stroke={CLOTH} stroke-width="2.4" />{range(9).map((i) => <path d={`M${-60 + i * 15} -166v11`} stroke={CLOTH} stroke-width="2.4" />)}<path d="M0-196V-208" stroke={GOLD} stroke-width="4" stroke-linecap="round" /></>;

/** Rice terraces below the mountains, with the great house in the middle. */
export const minang: Sheet[] = [
  { depth: 0, art: <><circle cy="170" r="118" fill={SHINE} opacity=".75" /><Ridge y={330} height={180} step={760} fill={HILL} /><g opacity=".5"><Ridge y={370} height={110} step={520} fill={tone("sky")} /></g></> },
  { depth: 1, art: <>{range(4).map((i) => <Ridge y={394 + i * 20} height={34 - i * 4} step={620 - i * 90} fill={["#a9b765", "#8ba455", "#b8c06a", "#7b9a50"][i] ?? HILL} />)}<Both>{range(5).map((i) => <At x={330 + i * 210} y={446} s={1}><Barn /></At>)}</Both></> },
  { depth: 2, art: <><At x={0} y={452} s={1.02}><House /></At></> },
  { depth: 3, art: <><Ridge y={466} height={10} step={420} fill="#6f8f4a" /><Both>{range(6).map((i) => <At x={204 + i * 128} y={500} s={0.96}><Marawa step={i} /></At>)}</Both></> },
];

/** The bride's crown of gold flowers, on a head at 0,0. */
const Crown = () => <><path d="M-14-2C-16-18 16-18 14-2Q8-8 0-8Q-8-8-14-2Z" fill={INK} />{range(3).flatMap((row) => range(7 + row * 2).map((i) => { const angle = ((i / (6 + row * 2)) * 150 - 165) * (Math.PI / 180); const r = 17 + row * 7; return <circle cx={(Math.cos(angle) * r).toFixed(1)} cy={(Math.sin(angle) * r - 1).toFixed(1)} r={3.6 - row * 0.3} fill={row === 1 ? SHINE : GOLD} stroke={CLOTH} stroke-width=".7" class={`flicker step-${(i + row) % 8}`} />; }))}<Both><path d="M14 2v14M17 0v11" stroke={GOLD} stroke-width="1.8" stroke-dasharray="2 1.6" /></Both></>;
const Deta = () => <><path d="M-14-3C-15-20 15-20 14-3Q0-11-14-3Z" fill={CLOTH} /><path d="M-15-4Q0-13 15-4L14-10Q0-18-14-10Z" fill={GOLD} /><path d="M4-15L16-27L12-9Z" fill={CLOTH} stroke={GOLD} stroke-width="1.6" /></>;
const Sash = () => <><path d="M-15-97L15-62L9-56L-19-88Z" fill={SECOND} /><path d="M-17-92L12-59" stroke={GOLD} stroke-width="2" stroke-dasharray="3 3" /></>;
const Collar = () => <><path d="M-16-97Q0-76 16-97L12-88Q0-68-12-88Z" fill={GOLD} /><circle cy="-78" r="4" fill={SHINE} /></>;

const PLATE = <><ellipse rx="13" ry="5" fill="#fffaf0" stroke={CLOTH} stroke-width="1.6" /><ellipse rx="7" ry="2.4" fill={SHINE} /></>;
const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];
const HOLY: readonly string[] = ["eid_fitr", "syukuran", "aqiqah", "khitanan", "thank_you", "mothers_day"];
/** The brass bowl that welcomes a guest. */
const Carano = () => <><path d="M-26 0H26L18-12H-18ZM-8-12H8V-24H-8Z" fill={GOLD} /><path d="M-46-52H46C42-32 24-24 0-24S-42-32-46-52Z" fill={GOLD} /><path d="M-44-46Q0-34 44-46" fill="none" stroke={DARK} stroke-width="2" opacity=".5" /><path d="M-50-52C-30-74 30-74 50-52L40-22L30-48Q0-40-30-48L-40-22Z" fill={CLOTH} /><path d="M-50-52L-40-22L-30-48M50-52L40-22L30-48" fill="none" stroke={GOLD} stroke-width="2.6" />{range(5).map((i) => <circle cx={-28 + i * 14} cy={-58 - (2 - Math.abs(i - 2)) * 3} r="2.8" fill={GOLD} />)}</>;

/** In front of the stairs: a couple under umbrellas, dancers with plates, or the bowl of welcome. */
export function minangProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><Both><At x={98} y={508} s={0.94}><g class="payung"><Umbrella /></g></At></Both><At x={-34} y={510} s={1.02}><Person coat={DARK} cloth={CLOTH} trim={GOLD} over={<Sash />} hat={<Deta />} /></At><At x={34} y={510} s={1.02}><Person gown coat={CLOTH} cloth={CLOTH} trim={GOLD} over={<Collar />} hat={<Crown />} /></At></>;
  if (HOLY.includes(occasion)) return <><At x={0} y={508} s={1.2}><Carano /></At><Both><At x={92} y={510} s={0.9}><Person gown coat={CLOTH} cloth={DARK} trim={GOLD} over={<Collar />} hat={<><path d="M-15 0C-17-18 17-18 15 0Q0-12-15 0Z" fill={CLOTH} /><path d="M-15-8L-30-22Q0-14 30-22L15-8Q0-14-15-8Z" fill={GOLD} /></>} /></At></Both></>;
  return <>{[-84, 0, 84].map((x, i) => <At x={x} y={i === 1 ? 512 : 504} s={0.92}><g class={`piring step-${i * 2}`}><Person gown={i !== 1} arms="open" coat={i === 1 ? DARK : CLOTH} cloth={i === 1 ? CLOTH : DARK} trim={GOLD} over={i === 1 ? <Sash /> : <Collar />} hat={i === 1 ? <Deta /> : <><path d="M-15 0C-17-18 17-18 15 0Q0-12-15 0Z" fill={CLOTH} /><path d="M-15-8L-30-22Q0-14 30-22L15-8Q0-14-15-8Z" fill={GOLD} /></>} /><At x={-42} y={-120}><g class={`piring-tilt step-${i}`}>{PLATE}</g></At><At x={42} y={-120}><g class={`piring-tilt step-${i + 2}`}>{PLATE}</g></At></g></At>)}</>;
}

/** Golden threads: rows of bamboo shoots on the cloth. */
const Shoots = ({ n, wide, y, tall }: { n: number; wide: number; y: number; tall: number }) => <>{range(n).map((i) => <At x={(i - (n - 1) / 2) * wide} y={y}><path d={`M${-wide / 2 + 2} 0L0 ${-tall}L${wide / 2 - 2} 0Z`} fill={GOLD} /><path d={`M${-wide / 4} ${-3}L0 ${-tall * 0.62}L${wide / 4} ${-3}Z`} fill={CLOTH} /><path d={`M0-5L4-${tall * 0.2}L0-${tall * 0.36}L-4-${tall * 0.2}Z`} fill={SHINE} /></At>)}</>;
const Diamonds = ({ n, wide, y }: { n: number; wide: number; y: number }) => <>{range(n).map((i) => <At x={(i - (n - 1) / 2) * wide} y={y}><path d="M0-9L11 0L0 9L-11 0Z" fill={GOLD} /><path d="M0-4L5 0L0 4L-5 0Z" fill={CLOTH} /></At>)}</>;
export const minangValance = (
  <svg viewBox="-1200 0 2400 96" preserveAspectRatio="xMidYMin slice"><g class="songket-drop"><rect x="-1200" width="2400" height="72" fill={CLOTH} /><Diamonds n={81} wide={30} y={15} /><path d="M-1200 4H1200M-1200 27H1200" stroke={GOLD} stroke-width="3" /><Shoots n={61} wide={40} y={70} tall={38} /><path d="M-1200 72H1200" stroke={GOLD} stroke-width="5" />{range(160).map((i) => <path d={`M${-1194 + i * 15} 74v14`} stroke={i % 2 ? GOLD : CLOTH} stroke-width="3" />)}</g></svg>
);
export const MinangBloom = () => <>{range(8).map((i) => <ellipse cy="-26" rx="9" ry="16" fill={i % 2 ? SHINE : GOLD} stroke={CLOTH} stroke-width="1.4" transform={`rotate(${i * 45})`} />)}<circle r="13" fill={CLOTH} /><circle r="7" fill={GOLD} /></>;

const heading = <svg viewBox="-130 0 260 60" class="h-14"><Both><Drawn d="M56 38H118" color={GOLD} /><Pop x={122} y={38} step={3}><path d="M0-6L6 0L0 6L-6 0Z" fill={CLOTH} /></Pop><At x={74} y={28} s={0.86}><Fern /></At></Both><At x={0} y={52}><Roof w={40} h={44} step={0} /></At></svg>;
const seal = <svg viewBox="-26 -26 52 52"><path d={horn(18, 26)} transform="translate(0 4)" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" /><path d="M-14 4V18H14V4M-4 18V10H4V18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" /></svg>;
const band = <svg viewBox="-1200 0 2400 74" preserveAspectRatio="xMidYMid slice" class="h-18 w-full"><rect x="-1200" width="2400" height="74" fill={CLOTH} /><Shoots n={61} wide={40} y={68} tall={34} /><Diamonds n={81} wide={30} y={17} /><path d="M-1200 3H1200M-1200 30H1200M-1200 71H1200" stroke={GOLD} stroke-width="4" /></svg>;
const ending = <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto"><g transform="translate(0 -210)"><Ridge y={316} height={80} step={520} fill={HILL} /><Ridge y={352} height={26} step={420} fill="#a9b765" /><Ridge y={370} height={16} step={340} fill="#7b9a50" /></g>{range(5).map((i) => <At x={(i - 2) * 420} y={178} s={0.5}><House /></At>)}{range(6).map((i) => <At x={(i - 2.5) * 420} y={176} s={0.56}><Barn /></At>)}<rect x="-1200" y="174" width="2400" height="16" fill="#6f8f4a" /></svg>;

const gate = {
  name: "minang-gate",
  box: "0 0 300 400",
  over: <><path d="M20 108H280V394H20ZM48 134V368H252V134Z" fill={CLOTH} fill-rule="evenodd" />{range(6).map((i) => <><At x={34} y={150 + i * 40} s={0.8}><Fern /></At><At x={266} y={150 + i * 40} s={0.8}><Fern /></At></>)}<path d="M48 134V368H252V134Z" fill="none" stroke={GOLD} stroke-width="5" /><At x={150} y={118}><Roof w={138} h={98} step={0} /></At><At x={150} y={92} s={0.9}><Roof w={62} h={84} step={2} /></At><g transform="translate(150 394)"><rect x="-140" y="-26" width="280" height="30" fill={CLOTH} /><Diamonds n={9} wide={30} y={-11} /><path d="M-140-26H140M-140 4H140" stroke={GOLD} stroke-width="4" /></g></>,
};
const crown = { name: "minang-crown", box: "-150 -150 300 300", art: <>{range(24).map((i) => <g transform={`rotate(${i * 15}) translate(0 -122) scale(${i % 2 ? 0.52 : 0.68})`}><MinangBloom /></g>)}<circle r="112" fill={CLOTH} /></>, over: <><circle r="100" fill="none" stroke={GOLD} stroke-width="7" />{range(36).map((i) => <circle cy="-108" r="2.6" fill={SHINE} transform={`rotate(${i * 10})`} />)}</> };
const songket = (name: string, h: number) => ({ name, box: `0 0 300 ${h}`, art: <><rect width="300" height={h} fill={CLOTH} /><g transform="translate(150 0)"><Shoots n={7} wide={40} y={h - 6} tall={34} /></g><g transform={`translate(150 ${h}) scale(1 -1)`}><Shoots n={7} wide={40} y={h - 6} tall={34} /></g>{range(Math.floor((h - 96) / 24)).map((i) => <><At x={20} y={60 + i * 24} s={0.9}><path d="M0-9L11 0L0 9L-11 0Z" fill={GOLD} /></At><At x={280} y={60 + i * 24} s={0.9}><path d="M0-9L11 0L0 9L-11 0Z" fill={GOLD} /></At></>)}<rect x="3" y="3" width="294" height={h - 6} fill="none" stroke={GOLD} stroke-width="4" /></>, over: <rect x="38" y="42" width="224" height={h - 84} fill="none" stroke={GOLD} stroke-width="5" /> });

/** Inside of the house, as src/views/scenes/body.tsx asks of every theme. */
export const MINANG_BODY = { heading, seal, band, ending, frames: { arch: gate, circle: crown, polaroid: crown, portrait: songket("minang-songket", 380), wide: songket("minang-wide", 230) } };
