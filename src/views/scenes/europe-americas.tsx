import type { Child } from "hono/jsx";
import { At, Both, Ground, range, Ridge, type Sheet } from "./kit";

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

