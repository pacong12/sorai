import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, type Sheet } from "./kit";
import { Puppets } from "./wayang";

export const GUNUNGAN = "M0 40C34 116 132 190 122 296C117 346 74 366 74 440H-74C-74 366-117 346-122 296C-132 190-34 116 0 40Z";

export function Gunungan() {
  return (
    <>
      <path d={GUNUNGAN} fill="#3b1a0e" />
      <g transform="translate(0 28) scale(.9)">
        <path d={GUNUNGAN} fill="none" stroke="#e5a93c" stroke-width="4" />
      </g>
      <path d="M-6 330C-10 250-5 190 0 104C5 190 10 250 6 330Z" fill="#e5a93c" />
      <Both>
        {[150, 188, 226, 264].map((y, i) => (
          <>
            <path d={`M2 ${y + 22}C${24 + i * 9} ${y + 20} ${44 + i * 13} ${y + 4} ${38 + i * 13} ${y - 12}C${32 + i * 11} ${y - 24} ${18 + i * 11} ${y - 14} ${24 + i * 11} ${y - 4}`} fill="none" stroke="#e5a93c" stroke-width="4.5" stroke-linecap="round" />
            <At x={30 + i * 13} y={y + 14} r={62} s={0.42}><Leaf fill="#c5542b" /></At>
            <At x={16 + i * 8} y={y + 2} r={24} s={0.36}><Leaf fill="#f0c869" /></At>
          </>
        ))}
        <path d="M0 330H58L44 312H26L14 296H0Z" fill="#c5542b" />
        <rect x="10" y="330" width="7" height="50" fill="#e5a93c" />
        <rect x="38" y="330" width="7" height="50" fill="#e5a93c" />
        <path d="M0 388H66V396H0ZM0 404H66V412H0Z" fill="#e5a93c" />
      </Both>
      <rect x="-9" y="340" width="18" height="40" fill="#c5542b" />
    </>
  );
}

/** One flower of the kawung batik, radius 25. */
export function Kawung() {
  return (
    <>
      {[45, 135, 225, 315].map((angle) => <ellipse cx="0" cy="-13" rx="7" ry="12" fill="#e5a93c" transform={`rotate(${angle})`} />)}
      <circle r="3" fill="#c5542b" />
    </>
  );
}

/** Janur: the young coconut leaves that stand at the gate of a Javanese wedding. */
function Janur() {
  return (
    <>
      <path d="M0 0C-6-120-4-220 26-262C44-286 74-280 84-252" fill="none" stroke="#8a9a3a" stroke-width="7" stroke-linecap="round" />
      {range(9).map((i) => <At x={-3 + i * 1.2} y={-36 - i * 24} r={i % 2 ? 118 : -118} s={0.95 - i * 0.04}><Leaf fill={i % 2 ? "#f6e08a" : "#dcc452"} /></At>)}
      {range(5).map((i) => <path d={`M${84 - i * 8} ${-254 - (i % 2) * 8}Q${90 - i * 8} -214 ${82 - i * 9} ${-172 + i * 6}`} fill="none" stroke={i % 2 ? "#dcc452" : "#f6e08a"} stroke-width="5" stroke-linecap="round" />)}
      <circle cx="0" cy="-4" r="16" fill="#c5542b" />
      <circle cx="0" cy="-4" r="8" fill="#ffe9b0" />
    </>
  );
}

/** Tumpeng: the cone of yellow rice shared at a thanksgiving. */
function Tumpeng({ candle = false }: { candle?: boolean }) {
  return (
    <>
      <path d="M-84 0C-60-26 60-26 84 0C60 14-60 14-84 0Z" fill="#4f7a3a" />
      <path d="M-46-6Q-8-104 0-128Q8-104 46-6Q0 8-46-6Z" fill="#f7c93c" />
      <path d="M-10-92Q0-128 0-128Q0-128 10-92Q0-84-10-92Z" fill="#4f7a3a" />
      {candle && <><rect x="-3" y="-152" width="6" height="26" fill="#c5542b" /><path d="M0-172Q9-158 0-152Q-9-158 0-172Z" fill="#fff3c4" /></>}
      {range(7).map((i) => <circle cx={-60 + i * 20} cy={i % 2 ? -1 : -7} r="9" fill={["#c5542b", "#fff3d6", "#7a2f12"][i % 3]} />)}
    </>
  );
}

/** A graduate's books with a scroll on top. */
function Books() {
  return (
    <>
      <rect x="-62" y="-22" width="124" height="22" rx="4" fill="#7a2f12" />
      <rect x="-52" y="-44" width="108" height="22" rx="4" fill="#2f4b6e" />
      <rect x="-56" y="-64" width="100" height="20" rx="4" fill="#c5542b" />
      <path d="M-50-15H50M-42-37H46M-46-57H36" stroke="#fff3d6" stroke-width="3" />
      <rect x="-46" y="-86" width="92" height="22" rx="11" fill="#fff3d6" />
      <rect x="-7" y="-88" width="14" height="26" fill="#c5862a" />
    </>
  );
}

/** Ketupat: rice in woven palm leaf, for Lebaran. */
function Ketupat() {
  return (
    <>
      <path d="M0-120V-88M-6 0Q-18 18-10 34M6 0Q18 18 10 34" fill="none" stroke="#dcc452" stroke-width="4" />
      <path d="M0-92L46-44L0 4L-46-44Z" fill="#9fb04a" />
      {range(3).map((i) => <path d={`M${-34 + i * 12} ${-56 - i * 12}L${12 + i * 12} ${-8 - i * 12}M${34 - i * 12} ${-56 - i * 12}L${-12 - i * 12} ${-8 - i * 12}`} stroke="#f6e08a" stroke-width="6" />)}
    </>
  );
}

/** What each occasion adds to the stage: at its sides behind the puppets, or between them. */
const JAWA_PROPS: Record<string, Child> = {
  wedding: <Both><At x={306} y={474} s={1.35}><Janur /></At></Both>,
  anniversary: <Both><At x={306} y={474} s={1.2}><Janur /></At></Both>,
  engagement: <Both><At x={306} y={474} s={1.05}><Janur /></At></Both>,
  housewarming: <At x={0} y={476} s={0.72}><Tumpeng /></At>,
  birthday: <At x={0} y={476} s={0.8}><Tumpeng candle /></At>,
  aqiqah: <At x={0} y={476} s={0.66}><Tumpeng /></At>,
  khitanan: <At x={0} y={476} s={0.76}><Tumpeng /></At>,
  syukuran: <At x={0} y={476} s={0.86}><Tumpeng /></At>,
  gathering: <At x={0} y={476} s={0.76}><Tumpeng /></At>,
  graduation: <At x={0} y={474} s={0.8}><Books /></At>,
  eid_fitr: <Both><At x={120} y={150} s={0.8}><Ketupat /></At><At x={236} y={210} s={0.65}><Ketupat /></At></Both>,
};
const NOBLE_OCCASIONS: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];

/** The puppets, and what stands around them for this occasion. */
export const jawaProps = (occasion: string): Child => (
  <>
    {Object.hasOwn(JAWA_PROPS, occasion) && JAWA_PROPS[occasion]}
    <Puppets who={!occasion || NOBLE_OCCASIONS.includes(occasion) ? "nobles" : "clowns"} x={196} y={466} s={1.2} />
  </>
);

/** Java: a wayang performance. The lamp lights the screen, the mountain opens the play and two puppets meet in front of it. */
export const jawa: Sheet[] = [
  { depth: 0, art: <g transform="translate(0 250)"><g class="blencong"><circle r="236" fill="#fbd98b" /><circle r="176" fill="#ffeab8" /></g></g> },
  {
    depth: 1,
    art: (
      <Both>
        <g transform="translate(262 598)"><g class="kayon-side"><g transform="translate(0 -440) rotate(9 0 440) scale(.68)"><path d={GUNUNGAN} fill="#a9592a" /></g></g></g>
        <g transform="translate(420 666)"><g class="kayon-side"><g transform="translate(0 -440) rotate(14 0 440) scale(.52)"><path d={GUNUNGAN} fill="#c67a3a" /></g></g></g>
      </Both>
    ),
  },
  { depth: 3, art: <Gunungan /> },
  {
    depth: 4,
    art: (
      <>
        <Ground y={440} fill="#7c1f1f" />
        <Ground y={452} fill="#3b1a0e" />
        {range(61).map((i) => (
          <At x={(i - 30) * 80} y={486}>
            <Kawung />
          </At>
        ))}
      </>
    ),
  },
];
