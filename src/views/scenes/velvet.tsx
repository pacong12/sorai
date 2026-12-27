import type { Child } from "hono/jsx";
import { At, Both, Drawn, Leaf, Pop, range, type Sheet, tone } from "./kit";

const CLOTH = tone("cloth");
const DARK = tone("dark");
const LIGHT = tone("light");
const GOLD = tone("gold");
const SHINE = tone("shine");
const FLOWER = tone("flower");
const PAPER = tone("paper");
const STEM = "#6f8456";

/** A calla lily, foot at 0,0 and 74 high. */
export const Calla = ({ fill = FLOWER }: { fill?: string }) => (
  <>
    <path d="M0 0C2-14 0-26 0-34" fill="none" stroke={STEM} stroke-width="5" stroke-linecap="round" />
    <path d="M0-30C-20-40-22-64-6-74C6-78 20-70 26-58C16-58 12-40 0-30Z" fill={fill} />
    <path d="M0-30C-8-44-6-62 6-68C14-70 22-64 26-58C16-58 12-40 0-30Z" fill="#fff" opacity=".45" />
    <path d="M1-40C0-50 4-58 9-62" fill="none" stroke={GOLD} stroke-width="4.5" stroke-linecap="round" />
  </>
);

/** Callas in a fan, tied with a ribbon at 0,0. */
export const Bouquet = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`}>
    {[-118, -84, 84, 118].map((r) => <g transform={`rotate(${r}) scale(1 1.15)`}><Leaf fill={STEM} /></g>)}
    {([[-52, 0.8], [52, 0.8], [-27, 0.95], [27, 0.95], [0, 1.08]] as const).map(([r, size], i) => <g transform={`rotate(${r}) scale(${size})`}><g class={`pop step-${i}`}><Calla fill={i % 2 ? PAPER : FLOWER} /></g></g>)}
    <path d="M0 4C-18-10-34-2-28 10C-20 18-8 10 0 4C8 10 20 18 28 10C34-2 18-10 0 4ZM-3 6L-16 36L-4 30L0 10L6 32L17 34L3 6Z" fill={GOLD} />
  </g>
);

const Tassel = ({ step = 0 }: { step?: number }) => (
  <g class={`tassel step-${step}`}>
    <path d="M0 0V16" stroke={GOLD} stroke-width="4" /><circle cy="20" r="8" fill={GOLD} /><path d="M-9 28H9L13 66H-13Z" fill={GOLD} /><path d="M-6 32L-8 66M0 32V66M6 32L8 66" stroke={DARK} stroke-width="1.6" opacity=".45" /><path d="M-10 32H10" stroke={SHINE} stroke-width="4" />
  </g>
);

const SHADES = [CLOTH, DARK, CLOTH, LIGHT] as const;
const FOLDS = 9;
/** The right curtain, gathered by a cord. The left one is its mirror. */
const Curtain = () => (
  <g class="velvet-curtain">
    {range(24).map((i) => <rect x={452 + i * 62} y="-1300" width="63" height="1840" fill={SHADES[i % 4]} />)}
    {range(FOLDS).map((i) => {
      const top = (n: number) => 176 + n * 33;
      const waist = (n: number) => 252 + n * 9;
      const foot = (n: number) => 214 + n * 28;
      return <path d={`M${top(i)}-1300C${top(i)}-420 ${waist(i) - 26} 40 ${waist(i)} 236C${waist(i)} 330 ${foot(i)} 380 ${foot(i)} 524H${foot(i + 1) + 1}C${foot(i + 1) + 1} 380 ${waist(i + 1) + 1} 330 ${waist(i + 1) + 1} 236C${waist(i + 1) - 25} 40 ${top(i + 1) + 1}-420 ${top(i + 1) + 1}-1300Z`} fill={SHADES[i % 4]} />;
    })}
    <path d="M334 236C346 380 452 400 456 524V-300C440-60 350 40 334 236Z" fill={DARK} />
    <path d="M176-1300C176-420 226 40 252 236C252 330 214 380 214 524" fill="none" stroke={GOLD} stroke-width="7" /><path d="M183-1300C183-420 233 40 259 236C259 330 221 380 221 524" fill="none" stroke={SHINE} stroke-width="2" stroke-dasharray="2 9" />
    <path d="M246 226Q292 258 340 226L342 246Q292 280 246 246Z" fill={GOLD} /><path d="M250 234Q292 264 338 234" fill="none" stroke={DARK} stroke-width="2" stroke-dasharray="7 5" opacity=".6" />
    <At x={270} y={252} s={1.15}><Tassel step={1} /></At><At x={294} y={258} s={1.35}><Tassel step={3} /></At>
  </g>
);

const Lamp = ({ step }: { step: number }) => (
  <>
    <path d="M-7 0H7L5 6H-5Z" fill={GOLD} /><rect x="-4" y="-24" width="8" height="24" fill={PAPER} />
    <g class={`flicker step-${step}`}><circle cy="-34" r="22" fill={SHINE} opacity=".22" /><path d="M0-46C8-36 7-26 0-25C-7-26-8-36 0-46Z" fill="#ffd36a" /><path d="M0-38C4-32 3-27 0-26C-3-27-4-32 0-38Z" fill="#fff" /></g>
  </>
);

/** Hangs from a gilded rose above 0,0. */
const Chandelier = () => (
  <g class="chandelier">
    <path d="M0-52V0" stroke={GOLD} stroke-width="4" stroke-dasharray="10 5" /><path d="M0-52C-16-66-34-58-30-44M0-52C16-66 34-58 30-44" fill="none" stroke={GOLD} stroke-width="4" stroke-linecap="round" /><circle cy="-54" r="6" fill={SHINE} />
    <path d="M-10 0H10L6 18H-6ZM-6 18Q-20 40 0 58Q20 40 6 18ZM-14 58H14L8 76H-8Z" fill={GOLD} /><circle cy="84" r="8" fill={SHINE} />
    <Both>
      <path d="M6 48C30 78 60 74 66 44M8 54C48 100 104 88 112 48" fill="none" stroke={GOLD} stroke-width="5" stroke-linecap="round" />
      {range(5).map((i) => <path d={`M${14 + i * 20} ${68 + Math.sin(((i + 0.6) / 5) * Math.PI) * 14}v8l4 7l-4 8l-4-8l4-7`} fill={SHINE} opacity=".85" />)}
      <At x={66} y={44}><Lamp step={2} /></At><At x={112} y={46}><Lamp step={5} /></At>
    </Both>
    <At x={0} y={2}><Lamp step={0} /></At>
  </g>
);

/** Lace with a scalloped edge, radius about 100. */
const Doily = ({ hollow = false }: { hollow?: boolean }) => (
  <>
    {range(20).map((i) => <circle cy="-88" r="16" fill={PAPER} transform={`rotate(${i * 18})`} />)}
    <circle r="90" fill={PAPER} />
    {range(20).map((i) => <g transform={`rotate(${i * 18})`}><circle cy="-91" r="7" fill={CLOTH} opacity=".75" /><circle cy="-91" r="3" fill={PAPER} /><path d="M0-80L6-70L0-60L-6-70Z" fill={CLOTH} opacity=".6" /></g>)}
    {!hollow && range(40).map((i) => <circle cy="-53" r="2.4" fill={CLOTH} opacity=".6" transform={`rotate(${i * 9})`} />)}
    <circle r="48" fill="none" stroke={GOLD} stroke-width="2.4" />
  </>
);

/** A small stage in an old theatre. The curtains stand in front of everything and part when the page opens. */
export const velvet: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <defs><radialGradient id="velvet-light" cx="0" cy="250" r="430" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color={SHINE} stop-opacity=".5" /><stop offset=".55" stop-color={LIGHT} stop-opacity=".5" /><stop offset="1" stop-color={LIGHT} stop-opacity="0" /></radialGradient></defs>
        <rect x="-600" y="-180" width="1200" height="700" fill="url(#velvet-light)" />
        {range(7).flatMap((row) => range(9).map((col) => <path d="M0-14C9-6 9 6 0 14C-9 6-9-6 0-14Z" fill={GOLD} opacity=".2" transform={`translate(${(col - 4) * 62 + (row % 2) * 31} ${40 + row * 58})`} />))}
      </>
    ),
  },
  { depth: 1, art: <At x={0} y={64} s={0.86}><Chandelier /></At> },
  {
    depth: 2,
    art: (
      <>
        <path d="M-1400 470H1400V900H-1400Z" fill={DARK} /><path d="M-300 446H300L340 472H-340Z" fill={LIGHT} /><path d="M-340 472H340V490H-340Z" fill={CLOTH} /><path d="M-340 474H340" stroke={GOLD} stroke-width="4" /><path d="M-380 490H380L420 516H-420Z" fill={LIGHT} /><path d="M-420 516H420V900H-420Z" fill={CLOTH} /><path d="M-420 518H420" stroke={GOLD} stroke-width="4" />
      </>
    ),
  },
  { depth: 5, art: <Both><Curtain /></Both> },
];

const Ring = ({ x, r, stone = false }: { x: number; r: number; stone?: boolean }) => (
  <g transform={`translate(${x} 0) rotate(${r})`}><ellipse rx="25" ry="27" fill="none" stroke={GOLD} stroke-width="7" /><path d="M-19-14C-12-24 4-28 14-22" fill="none" stroke={SHINE} stroke-width="2.6" stroke-linecap="round" />{stone && <path d="M-13-42L-7-50H7L13-42L0-26Z" fill="#fff" stroke={GOLD} stroke-width="2.4" />}</g>
);
const Glass = () => <><path d="M-15 0Q0-6 15 0ZM-2-2V-34H2V-2ZM-14-86H14Q18-46 0-34Q-18-46-14-86Z" fill="#fff" opacity=".55" /><path d="M-15-72H15Q15-46 0-36Q-15-46-15-72Z" fill="#f6cf7a" />{range(5).map((i) => <circle cx={-8 + i * 4} cy={-46 - ((i * 7) % 20)} r="1.8" fill="#fff" class={`bubble step-${i}`} />)}</>;
const Stand = () => <><path d="M-46 0H46L38-10H-38ZM-9-10H9V-74H-9ZM-62-74H62Q56-88 40-88H-40Q-56-88-62-74Z" fill={GOLD} /><path d="M-3-12V-72M-52-80H52" stroke={SHINE} stroke-width="3" /></>;
const Tier = ({ y, w, h }: { y: number; w: number; h: number }) => <><rect x={-w} y={y - h} width={w * 2} height={h} rx="4" fill={PAPER} /><path d={`M${-w} ${y - h}h${w * 2}v9${range(8).map(() => `q${-w / 8} 12 ${-w / 4} 0`).join("")}Z`} fill={FLOWER} /><path d={`M${-w} ${y - 4}H${w}`} stroke={GOLD} stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round" /></>;

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const CAKES: readonly string[] = ["", "birthday", "birthday_card", "baby_shower", "aqiqah", "khitanan", "graduation", "congratulations", "housewarming"];

/** What stands on the stage: rings on lace for a couple, a cake for a party, flowers for any other day. */
export function velvetProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) {
    return (
      <>
        <At x={0} y={330} s={1.18}><g class="doily"><Doily /></g></At>
        <At x={0} y={326}><g class="rings"><Ring x={-15} r={-12} /><Ring x={17} r={14} stone /></g></At>
        <At x={0} y={432}><Bouquet s={0.92} /></At>
        <At x={-126} y={470} s={1.05}><Glass /></At><At x={126} y={470} s={1.05}><Glass /></At>
      </>
    );
  }
  if (CAKES.includes(occasion)) {
    return (
      <>
        <At x={0} y={472}><Stand /><Tier y={-88} w={56} h={54} /><Tier y={-142} w={40} h={46} /><Tier y={-188} w={25} h={38} />{[-14, 0, 14].map((x, i) => <At x={x} y={-226} s={0.72}><Lamp step={i * 2} /></At>)}</At>
        <Both><At x={118} y={466}><Bouquet s={0.86} /></At></Both>
      </>
    );
  }
  return (
    <>
      <At x={0} y={318} s={1.12}><g class="doily"><Doily /></g></At>
      <At x={0} y={470}><path d="M-34 0H34L26-12H-26ZM-24-14C-54-40-44-84-22-96H22C44-84 54-40 24-14Z" fill={GOLD} /><path d="M-40-54Q0-40 40-54M-22-90H22" fill="none" stroke={SHINE} stroke-width="4" /></At>
      <At x={0} y={372}><Bouquet s={1.35} /></At>
      <Both><At x={132} y={470} s={1.5}><Lamp step={3} /></At></Both>
    </>
  );
}

/** One bow of the pelmet, 240 wide. */
const Swag = ({ step }: { step: number }) => (
  <g class={`swag step-${step % 4}`}>
    {[78, 60, 42, 24].map((depth, i) => <path d={`M-122 0H122Q${70} ${depth} 0 ${depth}T-122 0Z`} fill={SHADES[(i + 1) % 4]} />)}
    <path d="M-122 0Q-70 78 0 78T122 0" fill="none" stroke={GOLD} stroke-width="5" /><path d="M-118 8Q-68 85 0 85T118 8" fill="none" stroke={GOLD} stroke-width="11" stroke-dasharray="2.4 3" />
  </g>
);
export const velvetValance = (
  <svg viewBox="-1200 0 2400 112" preserveAspectRatio="xMidYMin slice">
    {range(11).map((i) => <At x={(i - 5) * 240} y={8}><Swag step={i} /></At>)}{range(12).map((i) => <At x={(i - 5.5) * 240} y={16} s={0.95}><Tassel step={i % 4} /></At>)}<rect x="-1200" width="2400" height="13" fill={GOLD} /><path d="M-1200 7H1200" stroke={DARK} stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round" />
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both><Drawn d="M22 30C52 6 74 54 118 22" color={GOLD} /><At x={60} y={28} r={76} s={0.42}><Leaf fill={STEM} /></At><At x={88} y={36} r={120} s={0.36}><Leaf fill={STEM} /></At><Pop x={118} y={22} step={3}><circle r="4.5" fill={GOLD} /></Pop></Both>
    <Pop x={-7} y={56} r={-16} s={0.68}><Calla /></Pop><Pop x={8} y={56} r={18} s={0.6} step={2}><Calla fill={LIGHT} /></Pop>
  </svg>
);

const seal = (
  <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M0 22C0 8 0 2 0-2M0-2C-13-8-14-20-4-23C4-25 12-20 15-13C9-13 7-6 0-2ZM1-7Q1-13 5-16M0 12C-8 10-14 4-15-3M0 15C9 13 14 7 15 0" /></g></svg>
);

const band = (
  <svg viewBox="-1200 0 2400 112" preserveAspectRatio="xMidYMin slice" class="h-24 w-full">
    <rect x="-1200" width="2400" height="14" fill={DARK} />{range(15).map((i) => <At x={(i - 7) * 160} y={8} s={0.67}><Swag step={i} /></At>)}{range(16).map((i) => <At x={(i - 7.5) * 160} y={12} s={0.72}><Tassel step={i % 4} /></At>)}<rect x="-1200" width="2400" height="11" fill={GOLD} />
  </svg>
);

/** Rows of seats before the closed curtain. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <rect x="-1200" width="2400" height="190" fill={CLOTH} />{range(76).map((i) => <rect x={-1200 + i * 32} width="33" height="150" fill={SHADES[i % 4]} />)}<path d="M-1200 0H1200" stroke={GOLD} stroke-width="8" /><rect x="-1200" y="136" width="2400" height="54" fill={DARK} /><path d="M-1200 138H1200" stroke={GOLD} stroke-width="4" />
    {range(25).map((i) => <At x={(i - 12) * 92} y={136}><path d="M-9 6Q0-12 9 6Z" fill={GOLD} /><circle cy="-6" r="22" fill={SHINE} opacity=".16" class={`flicker step-${i % 8}`} /></At>)}
    {range(27).map((i) => <At x={(i - 13) * 78} y={194}><path d="M-34 0V-30Q-34-46 0-46T34-30V0Z" fill={LIGHT} /><path d="M-34-28Q-34-46 0-46T34-28" fill="none" stroke={GOLD} stroke-width="3.4" /><circle cy="-24" r="3" fill={GOLD} /></At>)}
  </svg>
);

const swagTop = <><path d="M0 0H300V26Q280 88 214 66Q184 96 150 74Q116 96 86 66Q20 88 0 26Z" fill={CLOTH} /><path d="M0 0H300V14Q276 66 214 46Q184 72 150 52Q116 72 86 46Q24 66 0 14Z" fill={LIGHT} /><path d="M0 26Q20 88 86 66Q116 96 150 74Q184 96 214 66Q280 88 300 26" fill="none" stroke={GOLD} stroke-width="5" /><rect width="300" height="12" fill={GOLD} /></>;

/** The proscenium: curtains on both sides, footlights below. */
const theatre = {
  name: "velvet-theatre",
  box: "0 0 300 400",
  art: <rect width="300" height="400" rx="6" fill={DARK} />,
  over: (
    <>
      {[0, 1].map((side) => <g transform={side ? "translate(300 0) scale(-1 1)" : undefined}>{range(4).map((i) => <path d={`M${i * 17} 0C${i * 17} 120 ${i * 9} 180 ${i * 9} 236C${i * 9} 300 ${i * 15} 330 ${i * 15} 382H${(i + 1) * 15}C${(i + 1) * 15} 330 ${(i + 1) * 9} 300 ${(i + 1) * 9} 236C${(i + 1) * 9} 180 ${(i + 1) * 17} 120 ${(i + 1) * 17} 0Z`} fill={SHADES[(i + 1) % 4]} />)}<path d="M68 0C68 120 36 180 36 236C36 300 60 330 60 382" fill="none" stroke={GOLD} stroke-width="3.6" /><path d="M0 228Q20 242 40 228V242Q20 256 0 242Z" fill={GOLD} /><At x={30} y={240} s={0.72}><Tassel step={side} /></At></g>)}
      {swagTop}<rect y="378" width="300" height="22" fill={GOLD} /><path d="M10 389H290" stroke={DARK} stroke-width="5" stroke-dasharray=".1 14" stroke-linecap="round" /><At x={150} y={392}><Bouquet s={0.62} /></At>
    </>
  ),
};

/** Lace all round the photo. */
const lace = { name: "velvet-lace", box: "-108 -108 216 216", art: <g class="doily"><Doily hollow /></g>, over: <><circle r="66" fill="none" stroke={GOLD} stroke-width="4" /><At x={0} y={84}><Bouquet s={0.44} /></At></> };

const flourish = <><path d="M6 60C4 30 30 4 60 6C44 14 48 28 34 34C28 48 14 44 6 60Z" fill={GOLD} /><path d="M16 46C18 30 30 18 46 16" fill="none" stroke={SHINE} stroke-width="3" stroke-linecap="round" /><circle cx="30" cy="30" r="5" fill={CLOTH} /></>;
/** A gilded frame on the wall of the foyer. */
const gilded = (name: string, w: number, h: number) => ({
  name,
  box: `0 0 ${w} ${h}`,
  over: (
    <>
      <path d={`M8 8H${w - 8}V${h - 8}H8ZM30 30V${h - 30}H${w - 30}V30Z`} fill={GOLD} fill-rule="evenodd" /><rect x="14" y="14" width={w - 28} height={h - 28} fill="none" stroke={SHINE} stroke-width="3" /><rect x="29" y="29" width={w - 58} height={h - 58} fill="none" stroke={DARK} stroke-width="3" /><rect x="21" y="21" width={w - 42} height={h - 42} fill="none" stroke={DARK} stroke-width="3.6" stroke-dasharray=".1 11" stroke-linecap="round" opacity=".5" />
      {([[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]] as const).map(([x, y, sx, sy]) => <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>{flourish}</g>)}
      <At x={w / 2} y={h - 4}><Bouquet s={0.5} /></At>
    </>
  ),
});

/** Inside of the theatre, as src/views/scenes/body.tsx asks of every theme. */
export const VELVET_BODY = { heading, seal, band, ending, frames: { arch: theatre, circle: lace, polaroid: lace, portrait: gilded("velvet-gilded", 300, 380), wide: gilded("velvet-gallery", 300, 210) } };
