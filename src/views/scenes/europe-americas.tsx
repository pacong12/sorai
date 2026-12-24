import type { Child } from "hono/jsx";
import { At, Both, Ground, Marigold, range, Ridge, type Sheet } from "./kit";

/** One blue-and-white tile, 40 × 40. */
function Tile() {
  return (
    <>
      <rect width="40" height="40" fill="#fdfefe" stroke="#c9dbef" />
      <path d="M20 4C26 12 28 14 36 20C28 26 26 28 20 36C14 28 12 26 4 20C12 14 14 12 20 4Z" fill="none" stroke="#1b4f9c" stroke-width="2.4" />
      <circle cx="20" cy="20" r="4.4" fill="#1b4f9c" />
      <path d="M0 0H10A10 10 0 0 1 0 10ZM40 0V10A10 10 0 0 1 30 0ZM0 40V30A10 10 0 0 1 10 40ZM40 40H30A10 10 0 0 1 40 30Z" fill="#4f86cf" />
    </>
  );
}

type HouseProps = { x: number; width: number; height: number; wall: string; tiled?: boolean };

function LisbonHouse({ x, width, height, wall, tiled = false }: HouseProps) {
  const top = 440 - height;
  const columns = Math.floor(width / 40);
  return (
    <>
      <rect x={x} y={top} width={width} height={height} fill={wall} />
      {tiled && range(columns).map((c) => range(Math.floor(height / 40)).map((r) => <g transform={`translate(${x + c * 40} ${top + r * 40})`}><Tile /></g>))}
      <path d={`M${x - 8} ${top}L${x + 10} ${top - 26}H${x + width - 10}L${x + width + 8} ${top}Z`} fill="#d9683c" />
      {range(Math.floor(height / 96)).map((r) =>
        [0.28, 0.72].map((t) => (
          <g transform={`translate(${x + width * t} ${top + 24 + r * 88})`}>
            <path d="M-17 54V12C-17-6 17-6 17 12V54Z" fill="#fff" />
            <path d="M-12 54V13C-12 1 12 1 12 13V54Z" fill="#274b73" />
            <path d="M0 4V54M-12 30H12" stroke="#fff" stroke-width="2.5" />
            <path d="M-23 54H23M-20 42V54M-10 42V54M0 42V54M10 42V54M20 42V54M-23 42H23" stroke="#1d2a3a" stroke-width="2.4" />
          </g>
        )),
      )}
    </>
  );
}

function Tram() {
  return (
    <>
      <path d="M-30-150L10-196" stroke="#2b2b33" stroke-width="4" />
      <rect x="-92" y="-150" width="184" height="16" rx="8" fill="#fff" />
      <rect x="-98" y="-136" width="196" height="112" rx="12" fill="#f5b81c" />
      <rect x="-98" y="-66" width="196" height="10" fill="#fff" />
      {[-84, -42, 0, 42].map((x) => <rect x={x} y="-122" width="36" height="46" rx="5" fill="#dff0fb" stroke="#8a5a1c" stroke-width="4" />)}
      <circle cx="0" cy="-42" r="10" fill="#fff6d0" stroke="#8a5a1c" stroke-width="3" />
      <rect x="-104" y="-28" width="208" height="14" rx="4" fill="#2b2b33" />
      {[-54, 54].map((x) => <><circle cx={x} cy="-10" r="15" fill="#2b2b33" /><circle cx={x} cy="-10" r="6" fill="#b9bec7" /></>)}
    </>
  );
}

/** Portugal: the yellow tram in front of tiled houses. */
export const portugal: Sheet[] = [
  { depth: 0, art: <><path d="M-2400 60C-900 120-300 116 0 96S900 60 2400 110" fill="none" stroke="#2b2b33" stroke-width="2" /><Ridge y={330} height={90} step={640} fill="#bcd6ee" /></> },
  {
    depth: 2,
    art: (
      <>
        <LisbonHouse x={-100} width={200} height={280} wall="#fdfefe" tiled />
        <LisbonHouse x={-250} width={142} height={226} wall="#f7c9b0" />
        <LisbonHouse x={108} width={142} height={240} wall="#fbe39a" />
        {range(3).map((i) => (
          <>
            <LisbonHouse x={258 + i * 330} width={160} height={290} wall="#fdfefe" tiled />
            <LisbonHouse x={426 + i * 330} width={150} height={220} wall={i % 2 ? "#f7c9b0" : "#bfe0d4"} />
            <LisbonHouse x={-418 - i * 330} width={160} height={280} wall="#fdfefe" tiled />
            <LisbonHouse x={-576 - i * 330} width={150} height={236} wall={i % 2 ? "#fbe39a" : "#bfe0d4"} />
          </>
        ))}
      </>
    ),
  },
  { depth: 4, art: <><Ground y={440} fill="#8b97a8" /><Ground y={462} fill="#5f6b7d" /><Ground y={480} fill="#c9d2dd" /><Ground y={484} fill="#5f6b7d" /><At x={0} y={474} s={1.05}><Tram /></At></> },
];

const PICADO = ["#e6397f", "#ffb400", "#7b3fa0", "#0b8f87", "#f26a2e"] as const;

/** Cut-paper flags on a string, repeated past both edges of the stage. */
function PapelPicado({ y }: { y: number }) {
  return (
    <>
      <path d={`M-2400 ${y}H2400`} stroke="#4a1259" stroke-width="3" />
      {range(41).map((i) => (
        <g transform={`translate(${(i - 20) * 104} ${y})`}>
          <path
            fill={PICADO[i % PICADO.length]}
            fill-rule="evenodd"
            d="M-46 0H46V78L34 90L23 78L11 90L0 78L-11 90L-23 78L-34 90L-46 78ZM0 16L7 28L20 24L14 36L26 44L12 48L14 62L0 54L-14 62L-12 48L-26 44L-14 36L-20 24L-7 28ZM-36 12H-26V22H-36ZM26 12H36V22H26ZM-36 58A5 5 0 1 0-36 68A5 5 0 1 0-36 58ZM36 58A5 5 0 1 0 36 68A5 5 0 1 0 36 58Z"
          />
        </g>
      ))}
    </>
  );
}

function MexicanChurch() {
  return (
    <>
      <path d="M-52 440V250C-52 196 52 196 52 250V440Z" fill="#ffb400" />
      <path d="M-60 250C-52 240-44 240-36 250C-28 240-18 240-10 250C-4 240 4 240 10 250C18 240 28 240 36 250C44 240 52 240 60 250V262H-60Z" fill="#fff6e0" />
      <Both>
        <rect x="56" y="214" width="66" height="226" fill="#e6397f" />
        <rect x="50" y="206" width="78" height="12" fill="#fff6e0" />
        <rect x="50" y="300" width="78" height="10" fill="#fff6e0" />
        <path d="M60 206C60 164 118 164 118 206Z" fill="#0b8f87" />
        <path d="M76 292V250C76 234 102 234 102 250V292Z" fill="#4a1259" />
        <path d="M89 250C96 252 96 266 100 272H78C82 266 82 252 89 250Z" fill="#ffd75e" />
        <circle cx="89" cy="350" r="15" fill="#fff6e0" /><circle cx="89" cy="350" r="9" fill="#4a1259" />
        <path d="M87 168V146H82V141H87V134H91V141H96V146H91V168Z" fill="#fff6e0" />
      </Both>
      <circle cx="0" cy="296" r="22" fill="#fff6e0" />
      {range(8).map((i) => <ellipse cx="0" cy="284" rx="4.5" ry="9" fill="#e6397f" transform={`rotate(${i * 45} 0 296)`} />)}
      <path d="M-27 440V372C-27 336 27 336 27 372V440Z" fill="#fff6e0" />
      <path d="M-20 440V374C-20 346 20 346 20 374V440Z" fill="#7b3fa0" />
    </>
  );
}

function Cactus() {
  return (
    <>
      <path d="M-17 0V-150C-17-176 17-176 17-150V0Z" fill="#1f8f63" />
      <path d="M17-62H40V-104C40-120 62-120 62-104V-62C62-48 52-40 40-40H17ZM-17-84H-38V-116C-38-132-60-132-60-116V-84C-60-70-50-62-38-62H-17Z" fill="#1f8f63" />
      <path d="M-6-8V-150M6-8V-150" stroke="#63c08f" stroke-width="3" />
      <At x={0} y={-172} s={0.6}><Marigold outer="#e6397f" inner="#ff86b3" /></At>
    </>
  );
}

/** Mexico: cut-paper flags over a colonial church, with marigolds. */
export const mexico: Sheet[] = [
  { depth: 0, art: <><circle cx="0" cy="236" r="132" fill="#fff3b8" /><Ridge y={400} height={80} step={560} fill="#4fc3b8" /></> },
  { depth: 1, art: <PapelPicado y={14} /> },
  { depth: 2, art: <MexicanChurch /> },
  { depth: 3, art: <Both><At x={196} y={446} s={1.05}><Cactus /></At><At x={330} y={446} s={1.4}><Cactus /></At><At x={560} y={446} s={1.2}><Cactus /></At></Both> },
  {
    depth: 5,
    art: (
      <>
        <Ground y={440} fill="#f26a2e" />
        <Ground y={486} fill="#c4412a" />
        {range(35).map((i) => (
          <At x={(i - 17) * 62} y={i % 2 ? 484 : 468} s={i % 2 ? 1.25 : 1.5}><Marigold outer={i % 2 ? "#ffb400" : "#ff7a1a"} inner={i % 2 ? "#ffd75e" : "#ffa94d"} /></At>
        ))}
      </>
    ),
  },
];

function Lavender() {
  return (
    <>
      <path d="M0 0V-52" stroke="#5f8a55" stroke-width="3" />
      {range(6).map((i) => <><ellipse cx="-4.5" cy={-46 - i * 9} rx="6" ry="5.5" fill={i % 2 ? "#8b63c9" : "#a584dd"} /><ellipse cx="4.5" cy={-50 - i * 9} rx="6" ry="5.5" fill={i % 2 ? "#a584dd" : "#7650b5"} /></>)}
      <ellipse cx="0" cy="-104" rx="4.5" ry="6" fill="#a584dd" />
    </>
  );
}

function HotAirBalloon() {
  return (
    <>
      <path d="M-46 0C-46-64 46-64 46 0C46 30 18 48 12 62H-12C-18 48-46 30-46 0Z" fill="#fff8e6" />
      <path d="M-22-41C-34-20-30 26-7 62H-12C-18 48-46 30-46 0C-46-18-38-32-22-41ZM22-41C34-20 30 26 7 62H12C18 48 46 30 46 0C46-18 38-32 22-41ZM-9-47H9C16-14 14 30 5 62H-5C-14 30-16-14-9-47Z" fill="#d9b65b" />
      <path d="M-11 62L-8 80M11 62L8 80" stroke="#6b4a2f" stroke-width="2" />
      <rect x="-10" y="80" width="20" height="15" rx="3" fill="#9a6a3f" />
    </>
  );
}

const Cypress = () => <path d="M-3 0V-16H-14C-20-70-12-140 0-176C12-140 20-70 14-16H3V0Z" fill="#4d7352" />;

/** France: rows of lavender running to a stone farmhouse in Provence. */
export const france: Sheet[] = [
  { depth: 0, art: <><circle cx="-110" cy="136" r="54" fill="#ffe6a8" /><At x={108} y={96} s={1.15}><HotAirBalloon /></At><At x={330} y={170} s={0.7}><HotAirBalloon /></At></> },
  { depth: 1, art: <><Ridge y={316} height={96} step={700} fill="#b9b0de" /><Ridge y={330} height={56} step={460} fill="#9fbf98" /></> },
  {
    depth: 2,
    art: (
      <>
        <Both><At x={150} y={336} s={0.85}><Cypress /></At><At x={184} y={338} s={0.7}><Cypress /></At><At x={400} y={338} s={0.95}><Cypress /></At></Both>
        <rect x="-96" y="262" width="150" height="76" fill="#f3e4c8" /><path d="M-108 264L-84 226H42L66 264Z" fill="#c9764f" />
        <rect x="48" y="212" width="54" height="126" fill="#e9d5b1" /><path d="M42 214L75 178L108 214Z" fill="#b5623f" />
        {[-76, -40, 16].map((x) => <><rect x={x} y="282" width="17" height="24" fill="#5f7fa8" /><path d={`M${x - 8} 282H${x - 1}V306H${x - 8}ZM${x + 18} 282H${x + 25}V306H${x + 18}Z`} fill="#8b63c9" /></>)}
        <path d="M-12 338V300C-12 288 8 288 8 300V338Z" fill="#7a5234" /><rect x="66" y="238" width="16" height="26" rx="8" fill="#5f7fa8" />
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={334} fill="#8fb07f" />
        {range(41).map((i) => {
          const t = i - 20;
          return <path d={`M${t * 26 - 6} 336H${t * 26 + 6}L${t * 108 + 34} 620H${t * 108 - 34}Z`} fill={i % 2 ? "#8b63c9" : "#7650b5"} />;
        })}
      </>
    ),
  },
  { depth: 5, art: <Both>{range(16).map((i) => <At x={118 + i * 40} y={540} s={1.1 + (i % 3) * 0.22} r={(i % 5) * 4 - 8}><Lavender /></At>)}</Both> },
];

type CottageProps = { wall: string; roof: string };

function Cottage({ wall, roof }: CottageProps) {
  return (
    <>
      <rect x="-54" y="-100" width="108" height="100" fill={wall} />
      <path d="M-54-100H54M-54-50H54M-54 0V-100M0-50V-100M54 0V-100M-54-50L-6-98M54-50L6-98M-22-50V0M22-50V0" stroke="#5a3422" stroke-width="7" fill="none" />
      <path d="M-70-94L0-176L70-94Z" fill={roof} />
      <path d="M-76-90L0-182L76-90C64-80 58-96 46-88C36-78 28-98 18-92C10-84 4-100-6-92C-16-82-24-98-34-90C-46-80-56-98-76-90Z" fill="#fff" transform="translate(0 -4) scale(1 .98)" />
      <path d="M-12-112V-128C-12-138 12-138 12-128V-112Z" fill="#ffd66b" />
      {[-44, 28].map((x) => <rect x={x} y="-40" width="16" height="22" fill="#ffd66b" />)}
      <path d="M-13 0V-32C-13-42 13-42 13-32V0Z" fill="#a83232" />
    </>
  );
}

function Fir({ fill = "#1f5a4c" }: { fill?: string }) {
  return (
    <>
      <rect x="-7" y="-20" width="14" height="20" fill="#5a3422" />
      {[[62, -16, 70], [50, -62, 62], [36, -106, 56]].map(([half = 0, y = 0, height = 0]) => (
        <>
          <path d={`M${-half} ${y}L0 ${y - height}L${half} ${y}Z`} fill={fill} />
          <path d={`M${-half * 0.45} ${y - height * 0.55}L0 ${y - height}L${half * 0.45} ${y - height * 0.55}Q${half * 0.2} ${y - height * 0.42} 0 ${y - height * 0.52}Q${-half * 0.2} ${y - height * 0.42} ${-half * 0.45} ${y - height * 0.55}Z`} fill="#fff" />
        </>
      ))}
    </>
  );
}

const treeOrnaments = (
  <>
    <path d="M0-172L4-160L16-160L6-152L10-140L0-148L-10-140L-6-152L-16-160L-4-160Z" fill="#ffd66b" />
    {[[-34, -26], [-8, -30], [24, -24], [-22, -74], [16, -76], [0, -52], [-8, -118], [10, -112]].map(([x = 0, y = 0], i) => <circle cx={x} cy={y} r="4.6" fill={["#e04848", "#ffd66b", "#8fd3f0"][i % 3]} />)}
  </>
);

/** Germany: a half-timbered village in the snow around a fir, dressed at Christmas. */
const alpineWith = (ornaments: Child): Sheet[] => [
  {
    depth: 0,
    art: (
      <>
        <circle cx="126" cy="70" r="36" fill="#fff3c9" />
        {range(46).map((i) => <circle cx={((i * 197) % 1500) - 750} cy={(i * 83) % 300} r={2 + (i % 3)} fill="#fff" opacity=".85" />)}
      </>
    ),
  },
  { depth: 1, art: <><Both><path d="M-120 440L60 168L130 262L210 130L420 440Z" fill="#6f93b8" /><path d="M60 168L22 226L46 216L64 238L84 208L100 222ZM210 130L160 210L186 200L208 228L234 194L262 206Z" fill="#fff" /><path d="M380 440L620 190L900 440Z" fill="#5f83a8" /></Both></> },
  {
    depth: 2,
    art: (
      <>
        <Both><At x={262} y={440} s={0.95}><Cottage wall="#fbe9c8" roof="#a83232" /></At><At x={400} y={440} s={1.1}><Cottage wall="#f4d3b0" roof="#7a3b2a" /></At></Both>
        <At x={-134} y={436} s={1.05}><Cottage wall="#fdf3dd" roof="#8a2f2f" /></At>
        <At x={134} y={436} s={1.05}><Cottage wall="#f6dcb6" roof="#a34a2a" /></At>
        <Ridge y={440} height={20} step={320} fill="#dbe9f5" />
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <At x={0} y={458} s={1.75}>
        <Fir fill="#256b58" />
        {ornaments}
      </At>
    ),
  },
  { depth: 4, art: <><Ridge y={468} height={24} step={440} fill="#fff" /><Both><At x={210} y={478} s={1.1}><Fir /></At><At x={340} y={484} s={1.5}><Fir /></At><At x={520} y={484} s={1.3}><Fir /></At></Both></> },
  { depth: 5, art: <Ridge y={500} height={26} step={300} fill="#eef5fb" /> },
];
export const alpine = alpineWith(null);
export const alpineSign = alpineWith(treeOrnaments);

