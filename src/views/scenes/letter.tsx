import type { Child } from "hono/jsx";
import { At, Both, Drawn, Leaf, Pop, range, type Sheet, tone } from "./kit";

const PAPER = tone("envelope");
const FLAP = tone("flap");
const SHADE = tone("shade");
const WAX = tone("wax");
const BLOOM = tone("bloom");
const LEAF = tone("leaf");
const LACE = tone("lace");
const INK = "#6d5c4b";

/** A ranunculus: ring inside ring, radius 20. */
export const Ranunculus = ({ pale = false }: { pale?: boolean }) => (
  <>
    {range(7).map((i) => <circle cy="-11" r="9" fill={pale ? LACE : BLOOM} stroke={SHADE} stroke-width=".7" transform={`rotate(${i * 51.4})`} />)}
    {([13, 9.6, 6.4, 3.4] as const).map((r, i) => <circle r={r} fill={i % 2 ? (pale ? LACE : BLOOM) : pale ? "#f4e9dc" : LACE} opacity={i % 2 ? 1 : 0.42} />)}
    <circle r="2.4" fill={LEAF} />
  </>
);
/** Flowers and eucalyptus, about 60 wide around 0,0. */
export const Posy = ({ s = 1, step = 0 }: { s?: number; step?: number }) => (
  <g transform={`scale(${s})`}>
    {[-130, -95, -55, 50, 92, 128].map((r) => <g transform={`rotate(${r})`}><Leaf fill={LEAF} /></g>)}
    <Drawn d="M0 0C24-20 40-44 66-46M0 0C-26-14-44-34-68-32" color={LEAF} width={2.4} step={step} />
    {([[44, -34], [58, -46], [-46, -26], [-60, -36]] as const).map(([x, y]) => <circle cx={x} cy={y} r="4.4" fill={WAX} />)}
    <Pop x={-17} y={5} step={step}><Ranunculus pale /></Pop><Pop x={17} y={-7} s={1.15} step={step + 1}><Ranunculus /></Pop><Pop x={11} y={20} s={0.76} step={step + 2}><Ranunculus pale /></Pop>
  </g>
);

/** Sealing wax, radius about 34. */
const Wax = ({ children }: { children: Child }) => <><path d="M-3-35C10-38 18-29 28-23C39-15 34-3 36 8C37 21 25 25 17 32C6 39-6 34-17 33C-30 30-31 19-36 8C-39-5-31-12-27-22C-21-33-13-32-3-35Z" fill={WAX} /><circle r="25" fill="#fff" opacity=".2" /><circle r="25" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2.4" />{children}</>;
const heart = "M0 13C-22-3-12-19 0-9C12-19 22-3 0 13Z";

const Stamp = ({ children }: { children: Child }) => <><rect x="-30" y="-37" width="60" height="74" fill={LACE} stroke={LACE} stroke-width="7" stroke-dasharray="0 7.45" stroke-linecap="round" /><rect x="-26" y="-33" width="52" height="66" fill={FLAP} opacity=".55" />{children}</>;
const Postmark = () => <g fill="none" stroke={INK} stroke-width="2" opacity=".55"><circle r="25" /><circle r="17" />{range(4).map((i) => <path d={`M26 ${-12 + i * 8}q9-6 18 0t18 0t18 0`} />)}</g>;
/** A letter seen from the front; 200 by 130 around 0,0. */
const Mail = ({ tint = PAPER }: { tint?: string }) => <><rect x="-100" y="-65" width="200" height="130" rx="4" fill={tint} /><rect x="-92" y="-57" width="184" height="114" rx="2" fill="none" stroke={LACE} stroke-width="2" stroke-dasharray="5 5" opacity=".7" /><path d="M-70-2H12M-70 14H28M-70 30H-10" stroke={LACE} stroke-width="4" stroke-linecap="round" opacity=".85" /><At x={64} y={-24} s={0.62}><Stamp><path d={heart} fill={WAX} transform="scale(1.3)" /></Stamp></At><At x={20} y={-26} s={0.7}><Postmark /></At></>;

/** A writing table; the letter itself comes with letterProps. */
export const letter: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        {range(3).map((i) => <path d={`M-1400 ${300 + i * 74}C-900 ${240 + i * 80}-560 ${380 + i * 60}-240 ${316 + i * 72}S420 ${250 + i * 84} 1400 ${330 + i * 66}V900H-1400Z`} fill={i === 1 ? LACE : FLAP} opacity={[0.28, 0.6, 0.3][i]} />)}
        <Both><At x={330} y={250} r={14}><Mail tint={FLAP} /></At><At x={560} y={360} r={-18} s={1.15}><Mail /></At><At x={780} y={230} r={9}><Mail tint={SHADE} /></At><At x={1010} y={370} r={-12} s={1.2}><Mail tint={FLAP} /></At></Both>
      </>
    ),
  },
];

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const PARTIES: readonly string[] = ["birthday", "birthday_card", "baby_shower", "graduation", "congratulations", "new_year", "gathering", "housewarming", "christmas"];

/** Printed on the card inside. */
function emblem(occasion: string): Child {
  if (!occasion || COUPLES.includes(occasion)) {
    // A heart-shaped lock and its key.
    return <><path d="M-13-13V-24A13 13 0 0 1 13-24V-13" fill="none" stroke={WAX} stroke-width="5.5" /><path d="M0 34C-46 2-26-30 0-11C26-30 46 2 0 34Z" fill={BLOOM} /><circle cy="2" r="5" fill={LACE} /><path d="M-3 4H3L5 17H-5Z" fill={LACE} /><g transform="translate(42 22) rotate(35)" fill="none" stroke={WAX} stroke-width="4"><circle r="7" /><path d="M0 7V32M0 24H8M0 31H8" /></g></>;
  }
  if (PARTIES.includes(occasion)) {
    return <><path d="M-12 14L-24 46L-10 40L-2 50L4 16ZM12 14L24 46L10 40L2 50L-4 16Z" fill={BLOOM} />{range(12).map((i) => <circle cy="-21" r="8" fill={i % 2 ? WAX : BLOOM} transform={`rotate(${i * 30})`} />)}<circle r="20" fill={LACE} /><path d="M0-14L4-4L15-4L6 3L9 13L0 7L-9 13L-6 3L-15-4L-4-4Z" fill={WAX} /></>;
  }
  return <><Both><path d="M0 34C-34 28-42-8-22-32" fill="none" stroke={LEAF} stroke-width="3" />{range(5).map((i) => <At x={-10 - Math.sin((i / 4) * 2.2) * 24} y={30 - i * 14} r={-70 + i * 14} s={0.42}><Leaf fill={LEAF} /></At>)}</Both><g transform="scale(.62)"><Ranunculus /></g></>;
}

/** The envelope: its flap folds back and the card rises out of it. */
export const letterProps = (occasion: string): Child => (
  <>
    <ellipse cy="512" rx="205" ry="18" fill={SHADE} opacity=".35" />
    <g class="letter-body">
      <path d="M-178 330H178V506H-178Z" fill={SHADE} />
      <g class="letter-flap"><path d="M-178 332L-14 178Q0 166 14 178L178 332Z" fill={FLAP} /><path d="M-158 330L-10 192Q0 184 10 192L158 330Z" fill="none" stroke={LACE} stroke-width="3" />{range(11).map((i) => <Both><circle cx={-152 + i * 13.6} cy={326 - i * 12.8} r="6" fill={LACE} opacity=".9" /></Both>)}</g>
      <g class="letter-card">
        <rect x="-150" y="206" width="300" height="270" rx="4" fill="#fffdf8" /><rect x="-139" y="217" width="278" height="250" fill="none" stroke={WAX} stroke-width="2" /><rect x="-133" y="223" width="266" height="238" fill="none" stroke={WAX} stroke-width="1" /><At x={0} y={284} s={1.05}>{emblem(occasion)}</At><path d="M-70 350H-14M14 350H70M-46 366H46" stroke={WAX} stroke-width="2.4" stroke-linecap="round" /><path d={heart} fill={WAX} transform="translate(0 350) scale(.45)" />
        <At x={-134} y={222} r={-30} s={0.62}><Posy step={2} /></At>
      </g>
      <path d="M-178 332L0 452L178 332V500Q178 508 170 508H-170Q-178 508-178 500Z" fill={PAPER} /><path d="M-176 506L-12 408Q0 400 12 408L176 506Z" fill={FLAP} /><path d="M-176 506L-12 408Q0 400 12 408L176 506" fill="none" stroke={SHADE} stroke-width="2" opacity=".6" />
      {range(13).map((i) => <Both><circle cx={-172 + i * 13.4} cy={336 + i * 9} r="5.6" fill={LACE} opacity=".9" /></Both>)}
      <At x={0} y={428}><g class="letter-wax letter-wax-left"><Wax><path d={heart} fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3" /></Wax></g></At>
    </g>
    <Both><At x={-176} y={486}><Posy s={0.96} step={3} /></At></Both>
  </>
);

/** Lace along the upper edge. */
export const letterValance = (
  <svg viewBox="-1200 0 2400 92" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="26" fill={PAPER} />
    {range(41).map((i) => <At x={(i - 20) * 60} y={24}><g class={`lace-bow step-${i % 8}`}><path d="M-30 0A30 34 0 0 0 30 0Z" fill={PAPER} /><path d="M-22 0A22 25 0 0 0 22 0" fill="none" stroke={LACE} stroke-width="2" /><circle cy="12" r="5" fill={LACE} /><circle cx="-12" cy="7" r="2.6" fill={LACE} /><circle cx="12" cy="7" r="2.6" fill={LACE} />{range(5).map((n) => <circle cx={(-26 + n * 13).toFixed(1)} cy={(33 * Math.sin(Math.acos((-26 + n * 13) / 30))).toFixed(1)} r="4.6" fill={PAPER} />)}</g></At>)}
    <path d="M-1200 15H1200" stroke={LACE} stroke-width="3" stroke-dasharray=".1 11" stroke-linecap="round" />
  </svg>
);

const heading = (
  <svg viewBox="-130 0 260 60" class="h-14">
    <Both><path d="M22 30H112" stroke={WAX} stroke-width="1.8" /><path d="M34 36H98" stroke={WAX} stroke-width="1" /><Pop x={116} y={30} s={0.36} step={3}><Ranunculus /></Pop></Both><Pop x={0} y={31} s={0.72}><Wax><path d={heart} fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3" /></Wax></Pop>
  </svg>
);
const seal = <svg viewBox="-26 -26 52 52"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d={heart} transform="scale(1.15)" /><path d="M-20 15C-12 22-5 18 0 21C5 18 12 22 20 15M0-14V-22M-5-19L5-19" /></g></svg>;
const band = (
  <svg viewBox="-1200 0 2400 70" preserveAspectRatio="xMidYMid slice" class="h-16 w-full">
    <path d={`M-1200 14${range(60).map(() => "q20-18 40 0").join("")}V56${range(60).map(() => "q-20 18-40 0").join("")}Z`} fill={LACE} /><rect x="-1200" y="22" width="2400" height="26" fill={WAX} opacity=".85" />{range(60).map((i) => <At x={-1180 + i * 40} y={0}><circle cy="13" r="3.4" fill={FLAP} /><circle cy="57" r="3.4" fill={FLAP} /></At>)}<path d="M-1200 28H1200M-1200 42H1200" stroke="#fff" stroke-width="1.4" stroke-dasharray="8 6" opacity=".7" />
  </svg>
);

/** The letters that were kept, tied with a ribbon. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <path d="M-1200 128Q-400 96 0 124T1200 118V190H-1200Z" fill={FLAP} opacity=".45" />
    {[-380, -220, 230, 390].map((x, i) => <At x={x} y={132} r={[-9, 7, -6, 10][i] ?? 0} s={0.78}><Mail tint={[SHADE, FLAP, PAPER, SHADE][i] ?? PAPER} /></At>)}
    {[172, 156, 140, 124, 108].map((y, i) => <g transform={`rotate(${[2, -1.4, 1, -2, 0.6][i]} 0 ${y})`}><rect x="-104" y={y - 15} width="208" height="16" rx="2" fill={[SHADE, PAPER, FLAP, PAPER, FLAP][i]} /><path d={`M-104 ${y - 14}H104`} stroke={LACE} stroke-width="1.6" opacity=".7" /></g>)}
    <path d="M-9 92H9V176H-9Z" fill={WAX} /><path d="M0 92C-26 62-54 78-40 92C-28 104-10 96 0 92C26 62 54 78 40 92C28 104 10 96 0 92Z" fill={WAX} /><circle cy="92" r="7" fill={LACE} /><Both><At x={-146} y={172}><Posy s={0.8} /></At></Both>
  </svg>
);

/** The photo comes out of an envelope. */
const pocket = {
  name: "letter-pocket",
  box: "0 0 300 400",
  art: <><path d="M10 236L142 116Q150 110 158 116L290 236V390H10Z" fill={FLAP} /><path d="M10 236H290V390H10Z" fill={SHADE} /></>,
  over: <><path d="M10 236L150 330L290 236V382Q290 390 282 390H18Q10 390 10 382Z" fill={PAPER} /><path d="M12 388L142 304Q150 298 158 304L288 388Z" fill={FLAP} />{range(11).map((i) => <><circle cx={14 + i * 12.6} cy={240 + i * 8.4} r="5" fill={LACE} /><circle cx={286 - i * 12.6} cy={240 + i * 8.4} r="5" fill={LACE} /></>)}<At x={150} y={318} s={0.84}><Wax><path d={heart} fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3" /></Wax></At><At x={36} y={360}><Posy s={0.86} /></At></>,
};
/** An oval locket with pearls and lace. */
const cameo = {
  name: "letter-cameo",
  box: "-150 -150 300 300",
  art: <>{range(28).map((i) => <circle cx={(Math.cos((i / 28) * 6.283) * 122).toFixed(1)} cy={(Math.sin((i / 28) * 6.283) * 134).toFixed(1)} r="15" fill={PAPER} />)}<ellipse rx="122" ry="134" fill={PAPER} />{range(28).map((i) => <circle cx={(Math.cos((i / 28) * 6.283) * 121).toFixed(1)} cy={(Math.sin((i / 28) * 6.283) * 133).toFixed(1)} r="5.6" fill={LACE} />)}</>,
  over: <><ellipse rx="98" ry="110" fill="none" stroke={WAX} stroke-width="6" />{range(40).map((i) => <circle cx={(Math.cos((i / 40) * 6.283) * 98).toFixed(1)} cy={(Math.sin((i / 40) * 6.283) * 110).toFixed(1)} r="4.4" fill="#fffdf8" stroke="#d8cbb8" stroke-width=".8" />)}<At x={0} y={118}><Posy s={0.82} /></At></>,
};
/** A stamp with its postmark. */
const stamp = {
  name: "letter-stamp",
  box: "0 0 300 380",
  art: <><rect x="10" y="10" width="280" height="360" fill={LACE} stroke={LACE} stroke-width="16" stroke-dasharray="0 17.07" stroke-linecap="round" /><rect x="22" y="22" width="256" height="336" fill="none" stroke={PAPER} stroke-width="3" /></>,
  over: <><At x={62} y={62} r={-14} s={1.5}><Postmark /></At><At x={256} y={338}><Posy s={0.95} /></At></>,
};
const card = {
  name: "letter-postcard",
  box: "0 0 300 210",
  art: <><rect x="2" y="2" width="296" height="206" rx="5" fill={LACE} /><rect x="2" y="2" width="296" height="206" rx="5" fill="none" stroke={PAPER} stroke-width="5" stroke-dasharray="16 9" /></>,
  over: <><At x={262} y={40} r={7} s={0.78}><Stamp><g transform="scale(.9)"><Ranunculus /></g></Stamp></At><At x={204} y={40} s={0.9}><Postmark /></At><At x={34} y={184}><Posy s={0.74} /></At></>,
};

/** Inside of the letter, as src/views/scenes/body.tsx asks of every theme. */
export const LETTER_BODY = { heading, seal, band, ending, frames: { arch: pocket, circle: cameo, polaroid: stamp, portrait: stamp, wide: card } };
