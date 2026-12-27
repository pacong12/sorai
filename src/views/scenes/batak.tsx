import type { Child } from "hono/jsx";
import { INK, Person } from "./folk";
import { At, Both, Drawn, Pop, range, Ridge, type Sheet, tone } from "./kit";

const CLOTH = tone("cloth");
const DARK = tone("dark");
const WHITE = tone("white");
const HILL = tone("hill");
const LAKE = tone("lake");
const GOLD = tone("gold");
const WOOD = "#7d4a2c";
const THATCH = "#5b483c";

/** The coil that every carving is made of; about 34 wide. */
const COIL = "M0 0a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-20 9c-6 6-12 5-16 0";
export const Gorga = ({ color = WHITE, width = 2.6 }: { color?: string; width?: number }) => <path d={COIL} fill="none" stroke={color} stroke-width={width} stroke-linecap="round" />;

/** The head of a buffalo, its horns spread wide, on the tip of a gable. */
const Horns = () => <><path d="M0 5C-20 8-38-2-42-24C-32-10-16-6 0-6C16-6 32-10 42-24C38-2 20 8 0 5Z" fill={DARK} /><path d="M-8-8H8L5 13Q0 18-5 13Z" fill={GOLD} /></>;

/** The front of a great house; ground at 0,0, 236 wide and about 330 high. */
const House = ({ plain = false }: { plain?: boolean }) => (
  <>
    {[-88, -58, 58, 88].map((x) => <><rect x={x - 6} y="-58" width="12" height="58" fill={WOOD} /><path d={`M${x - 10} 0h20v-7h-20z`} fill="#9b9287" /></>)}<path d="M-20 0L-14-60H14L20 0Z" fill={WOOD} />{range(5).map((i) => <path d={`M${-18 + i * 0.8} ${-6 - i * 11}H${18 - i * 0.8}`} stroke={GOLD} stroke-width="3" />)}
    <path d="M-104-58H104V-74H-104Z" fill={DARK} /><path d="M-104-66H104" stroke={WHITE} stroke-width="3" stroke-dasharray="9 5" /><path d="M-96-74H96L104-134H-104Z" fill={CLOTH} /><path d="M-18-74V-108H18V-74Z" fill={DARK} /><path d="M-13-74V-103H13V-74Z" fill={GOLD} opacity=".85" class="flicker" />{[-74, -42, 42, 74].map((x) => <g transform={`translate(${x} -104) scale(${x < 0 ? -0.86 : 0.86} .86)`}><Gorga /></g>)}
    <path d="M-112-134H112V-146H-112Z" fill={DARK} /><path d="M-112-140H112" stroke={WHITE} stroke-width="3.4" stroke-dasharray="3 6" />
    {/* The gable leans forward to a tip high above the door */}
    <path d="M-126-146C-92-190-34-262 0-338C34-262 92-190 126-146L104-146C76-184 30-238 0-296C-30-238-76-184-104-146Z" fill={THATCH} /><path d="M-104-146C-76-184-30-238 0-296C30-238 76-184 104-146Z" fill={CLOTH} />
    <path d="M-104-146C-76-184-30-238 0-296C30-238 76-184 104-146Z" fill="none" stroke={GOLD} stroke-width="4" /><path d="M-78-160H78L60-181H-60ZM-42-202H42L30-220H-30Z" fill={DARK} /><path d="M-68-170H68M-32-211H32" stroke={WHITE} stroke-width="4" stroke-dasharray="8 5" />
    {!plain && <><Both><g transform="translate(30 -190) scale(.62)"><Gorga /></g><g transform="translate(11 -232) scale(.5)"><Gorga /></g></Both><path d="M0-262C-9-262-10-250 0-244C10-250 9-262 0-262Z" fill={WHITE} /></>}
    <At x={0} y={-338}><Horns /></At>
  </>
);
/** A long boat on the lake, looking right. */
const Boat = ({ crew }: { crew: number }) => <><path d="M-96-8C-108-22-112-36-108-46C-98-30-84-22-68-20H72C88-22 100-32 110-50C112-34 106-18 92-6C60 6-66 6-96-8Z" fill={DARK} /><path d="M-90-13C-50-7 50-7 92-14" fill="none" stroke={WHITE} stroke-width="3.4" stroke-dasharray="7 5" /><path d="M-84-6C-50 2 50 2 88-6" fill="none" stroke={CLOTH} stroke-width="4" />{range(crew).map((i) => <At x={-44 + i * 40} y={-18}><path d="M-8 0L-6-22Q0-28 6-22L8 0Z" fill={i % 2 ? CLOTH : WHITE} /><circle cy="-31" r="7" fill="#d9a077" /><path d="M-8-32Q0-44 8-32Z" fill={i % 2 ? WHITE : CLOTH} /><g class={`dayung step-${i}`}><path d="M2-18L26 14" stroke={WOOD} stroke-width="3" /><path d="M22 8L34 22L26 24L18 12Z" fill={WOOD} /></g></At>)}</>;
const Palm = () => <><path d="M-4 0C0-40-6-76 2-112L9-111C4-74 9-38 6 0Z" fill={WOOD} />{[-168, -140, -40, -12, -100, -70].map((r) => <path d="M0 0C18-14 44-12 62 8C42 0 20 4 0 0Z" fill={HILL} transform={`translate(5 -112) rotate(${r + 14})`} />)}</>;

/** Lake Toba in the morning, with a village on its shore. */
export const batak: Sheet[] = [
  { depth: 0, art: <><circle cx="96" cy="150" r="56" fill={GOLD} opacity=".55" /><g opacity=".5"><Ridge y={300} height={150} step={900} fill={HILL} /></g><Ridge y={330} height={76} step={640} fill={HILL} /><path d="M-1600 330H1600V900H-1600Z" fill={LAKE} />{range(36).map((i) => <path class={`riak step-${i % 8}`} d={`M${((i * 211) % 2600) - 1300} ${346 + ((i * 29) % 80)}h${30 + (i % 3) * 16}`} stroke={WHITE} stroke-width="2.4" stroke-linecap="round" opacity=".6" />)}</> },
  { depth: 1, art: <><g class="solu"><At x={0} y={386} s={0.62}><Boat crew={3} /></At></g></> },
  { depth: 2, art: <><Ridge y={448} height={12} step={520} fill="#8c9a5c" /><Both>{range(5).map((i) => <><At x={192 + i * 226} y={470} s={0.86}><House plain={i > 1} /></At><At x={306 + i * 226} y={476}><Palm /></At></>)}</Both></> },
  { depth: 3, art: <Ridge y={486} height={8} step={420} fill="#74874b" /> },
];

/** The cloth over the shoulder. */
const Ulos = () => <><path d="M-17-98L-3-100L15-62L15-34L2-34L2-60Z" fill={CLOTH} /><path d="M-11-98L8-60V-35" fill="none" stroke={WHITE} stroke-width="3" stroke-dasharray="4 3" /><path d="M2-34v7M6-34v7M10-34v7M14-34v7" stroke={GOLD} stroke-width="2" /></>;
const Band = ({ gold = false }: { gold?: boolean }) => <><path d="M-14-2C-16-19 16-19 14-2Q0-10-14-2Z" fill={INK} /><path d="M-14.5-4Q0-13 14.5-4V-11Q0-20-14.5-11Z" fill={gold ? GOLD : CLOTH} /><path d="M-13-8Q0-16 13-8" fill="none" stroke={gold ? CLOTH : WHITE} stroke-width="2" stroke-dasharray="3 2" />{gold && <path d="M-4-15L0-25L4-15Z" fill={GOLD} />}</>;
/** Five tuned drums hanging from a carved beam. */
const Drums = () => <><path d="M-96 0V-86M96 0V-86" stroke={WOOD} stroke-width="9" /><path d="M-108-94C-60-84 60-84 108-94L104-76C60-70-60-70-104-76Z" fill={CLOTH} /><path d="M-100-86C-60-77 60-77 100-86" fill="none" stroke={WHITE} stroke-width="3" stroke-dasharray="6 4" />{range(5).map((i) => <At x={-72 + i * 36} y={-14}><g class={`taganing step-${i}`}><path d={`M-13 ${-54 + i * 3}H13L10 0H-10Z`} fill={i % 2 ? DARK : WOOD} /><path d={`M-12 ${-44 + i * 3}L-4-2L4 ${-44 + i * 3}L10-2`} fill="none" stroke={WHITE} stroke-width="1.8" /><ellipse cy={-54 + i * 3} rx="14" ry="5" fill={WHITE} stroke={GOLD} stroke-width="2" /></g></At>)}</>;
const Hut = () => <><path d="M-4 0V-54H4V0Z" fill={WOOD} /><path d="M-30-54H30L22-38H-22Z" fill={CLOTH} /><path d="M-26-46H26" stroke={WHITE} stroke-width="3" stroke-dasharray="5 4" /><circle cy="-62" r="20" fill={GOLD} opacity=".3" class="flicker" /><path d="M0-80C9-68 8-57 0-54C-8-57-9-68 0-80Z" fill={GOLD} /></>;

const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];
const CALM: readonly string[] = ["eid_fitr", "syukuran", "aqiqah", "khitanan", "thank_you", "mothers_day"];

/** In the yard: a couple wrapped in one cloth, a boat with lamps, or the drums with two dancers. */
export function batakProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><At x={-29} y={512} s={1.14}><Person coat={DARK} cloth={CLOTH} trim={GOLD} over={<Ulos />} hat={<Band />} /></At><At x={29} y={512} s={1.14}><Person gown coat={CLOTH} cloth={DARK} trim={GOLD} hat={<Band gold />} over={<g transform="scale(-1 1)"><Ulos /></g>} /></At><Both><At x={98} y={512} s={0.95}><Hut /></At></Both></>;
  if (CALM.includes(occasion)) return <><g class="solu-near"><At x={0} y={504} s={1.1}><Boat crew={2} /></At></g><Both><At x={146} y={512} s={1.05}><Hut /></At></Both></>;
  return <><At x={0} y={508}><Drums /></At><Both><At x={-132} y={512} s={1}><g class="tortor"><Person arms="open" gown coat={CLOTH} cloth={DARK} trim={GOLD} hat={<Band gold />} over={<Ulos />} /></g></At></Both></>;
}

/** Woven cloth with arrow points and a fringe; h without the fringe. */
const Woven = ({ h, fringe = 0 }: { h: number; fringe?: number }) => <><rect x="-1200" width="2400" height={h} fill={CLOTH} /><rect x="-1200" y={h * 0.3} width="2400" height={h * 0.42} fill={DARK} /><path d={range(100).map((i) => `M${-1194 + i * 24} ${h * 0.51}l6 ${-h * 0.13}l6 ${h * 0.13}l-6 ${h * 0.13}z`).join("")} fill={WHITE} /><path d={`M-1200 ${h * 0.36}H1200M-1200 ${h * 0.66}H1200`} stroke={GOLD} stroke-width="2" stroke-dasharray="6 3" /><path d={`M-1200 ${h * 0.12}H1200M-1200 ${h * 0.88}H1200`} stroke={WHITE} stroke-width="3" /><path d={`M-1200 ${h * 0.21}H1200M-1200 ${h * 0.8}H1200`} stroke={GOLD} stroke-width="1.6" />{fringe > 0 && <path d={range(200).map((i) => `M${-1194 + i * 12} ${h}v${fringe - (i % 2) * 4}`).join("")} stroke={CLOTH} stroke-width="4" />}</>;
export const batakValance = <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice"><g class="ulos-drop"><Woven h={70} fringe={20} /></g></svg>;

const heading = <svg viewBox="-130 0 260 60" class="h-14"><Both><Drawn d="M22 30a5 5 0 0 1 10 0a9 9 0 0 1-18 0a13 13 0 0 1 26 2C40 48 62 46 72 34a5 5 0 0 1 9-3a9 9 0 0 1-15 8M80 40C94 52 110 46 122 34" color={CLOTH} width={3.4} /><Pop x={122} y={33} step={4}><circle r="4" fill={GOLD} /></Pop></Both><At x={0} y={52}><path d="M-11 0C-7-10-3-20 0-34C3-20 7-10 11 0Z" fill={DARK} /><path d="M-5-3C-3-9-1-14 0-20C1-14 3-9 5-3Z" fill={GOLD} /></At></svg>;
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M-22 12C-14 2-5-10 0-24C5-10 14 2 22 12ZM-15 12V21H15V12" /><path d="M0 5a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 12 0" /></g></svg>;
const band = <svg viewBox="-1200 0 2400 72" preserveAspectRatio="xMidYMid slice" class="h-18 w-full"><rect x="-1200" width="2400" height="72" fill={DARK} />{range(41).map((i) => <At x={(i - 20) * 60} y={33}><g transform={`scale(${i % 2 ? -1.3 : 1.3} 1.3)`}><Gorga color={i % 2 ? WHITE : CLOTH} width={3.4} /></g></At>)}<path d="M-1200 4H1200M-1200 68H1200" stroke={CLOTH} stroke-width="8" /><path d="M-1200 4H1200M-1200 68H1200" stroke={WHITE} stroke-width="2.4" stroke-dasharray="7 5" /></svg>;
const ending = <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto"><g transform="translate(0 -230)"><Ridge y={330} height={72} step={560} fill={HILL} /></g><path d="M-1200 112H1200V190H-1200Z" fill={LAKE} />{range(20).map((i) => <path class={`riak step-${i % 8}`} d={`M${((i * 131) % 1500) - 750} ${122 + ((i * 11) % 34)}h30`} stroke={WHITE} stroke-width="2" opacity=".6" />)}<g class="solu"><At x={0} y={140} s={0.42}><Boat crew={3} /></At></g>{range(8).map((i) => <At x={(i - 3.5) * 168} y={180} s={0.44}><House /></At>)}<rect x="-1200" y="172" width="2400" height="18" fill="#74874b" /></svg>;

const gable = {
  name: "batak-gable",
  box: "0 0 300 400",
  over: <><path d="M6 400V150C70 104 116 58 150 0C184 58 230 104 294 150V400ZM40 368H260V166C214 132 178 98 150 58C122 98 86 132 40 166Z" fill={CLOTH} fill-rule="evenodd" /><path d="M40 368H260V166C214 132 178 98 150 58C122 98 86 132 40 166Z" fill="none" stroke={GOLD} stroke-width="5" /><path d="M0 158C66 110 114 62 150 0C186 62 234 110 300 158" fill="none" stroke={THATCH} stroke-width="16" />{range(6).map((i) => <><g transform={`translate(23 ${188 + i * 32}) scale(-.72 .72)`}><Gorga /></g><g transform={`translate(277 ${188 + i * 32}) scale(.72)`}><Gorga /></g></>)}<path d="M0 372H300V400H0Z" fill={DARK} /><path d="M6 386H294" stroke={WHITE} stroke-width="6" stroke-dasharray="10 7" /><At x={150} y={14}><Horns /></At></>,
};
const wheel = { name: "batak-wheel", box: "-150 -150 300 300", art: <><circle r="146" fill={DARK} /><circle r="142" fill="none" stroke={CLOTH} stroke-width="6" />{range(14).map((i) => <g transform={`rotate(${i * 25.7}) translate(4 -120)`}><Gorga color={i % 2 ? WHITE : CLOTH} width={3.2} /></g>)}</>, over: <><circle r="97" fill="none" stroke={GOLD} stroke-width="6" /><circle r="104" fill="none" stroke={WHITE} stroke-width="4" stroke-dasharray="5 6" /></> };
const cloth = (name: string, h: number) => ({ name, box: `0 0 300 ${h}`, art: <><rect width="300" height={h} fill={CLOTH} /><rect x="14" width="26" height={h} fill={DARK} /><rect x="260" width="26" height={h} fill={DARK} /><path d={range(Math.floor(h / 20)).map((i) => `M27 ${4 + i * 20}l7 7l-7 7l-7-7zM273 ${4 + i * 20}l7 7l-7 7l-7-7z`).join("")} fill={WHITE} /><path d={`M8 0V${h}M292 0V${h}`} stroke={GOLD} stroke-width="3" /><path d={range(25).map((i) => `M${6 + i * 12} 0v-14M${6 + i * 12} ${h}v14`).join("")} stroke={CLOTH} stroke-width="4" /></>, over: <rect x="42" y="16" width="216" height={h - 32} fill="none" stroke={GOLD} stroke-width="5" /> });

/** Inside of the village, as src/views/scenes/body.tsx asks of every theme. */
export const BATAK_BODY = { heading, seal, band, ending, frames: { arch: gable, circle: wheel, polaroid: wheel, portrait: cloth("batak-cloth", 380), wide: cloth("batak-wide", 210) } };
