import type { Child } from "hono/jsx";
import { At, Both, Ground, range, Ridge, type Sheet } from "./kit";

const RED = "#c9303f";
const CRIMSON = "#a81f33";
const INDIGO = "#3d5a80";
const NIGHT = "#2b3f5e";
const GOLD = "#e9b949";
const OCHRE = "#b98524";
const CREAM = "#fff8ea";
const INK = "#2f2a33";
const PINK = "#f7a8bd";
const SKIN = "#f3cfae";
const WOOD = "#6b3a3a";
const MOSS = "#6f9a78";
const LAKE = "#9fcfd9";

/** Cherry blossom: five petals, each with a notch. Radius about 22. */
export function Sakura({ petal = PINK, heart = "#d8486c" }: { petal?: string; heart?: string }) {
  return (
    <>
      {range(5).map((i) => (
        <g transform={`rotate(${i * 72})`}>
          <path d="M0 0C-12-6-12-18-5-22L0-18L5-22C12-18 12-6 0 0Z" fill={petal} stroke="#fff1f5" stroke-width="1" />
          <path d="M0-3V-11" stroke={heart} stroke-width="1.2" stroke-linecap="round" /><circle cy="-12" r="1.5" fill={GOLD} />
        </g>
      ))}
      <circle r="3.4" fill={heart} />
    </>
  );
}

const Bloom = ({ x, y, s = 1, step = 0, pale = false }: { x: number; y: number; s?: number; step?: number; pale?: boolean }) => (
  <At x={x} y={y}><g class={`sakura step-${step % 8}`}><g transform={`scale(${s}) rotate(${step * 31})`}>{pale ? <Sakura petal="#ffe0e8" heart="#f07f9d" /> : <Sakura />}</g></g></At>
);

const BLADE = 12;
const HALF_FAN = 7;

/** One blade of the fan carries all the blades after it, so the same small turn on each opens the whole fan. */
function Blades({ left }: { left: number }) {
  const isEven = left % 2 === 0;
  return (
    <g transform={`rotate(${BLADE})`}>
      <g class="blade">
        <path d="M-9-92L-32-296Q0-304 32-296L9-92Z" fill={isEven ? "#fff3dc" : "#ffe6cf"} />
        <path d="M-29.5-270L-32-296Q0-304 32-296L29.5-270Q0-277-29.5-270Z" fill={isEven ? RED : CRIMSON} />
        <path d="M-28.5-262Q0-269 28.5-262" fill="none" stroke={GOLD} stroke-width="4" />
        <path d="M0 0V-296" stroke={isEven ? OCHRE : WOOD} stroke-width={3} opacity=".55" />
        <path d="M0 0V-94" stroke={WOOD} stroke-width="6" />
        {left > 1 && <Blades left={left - 1} />}
      </g>
    </g>
  );
}

/** A folding fan whose pivot is at 0,0, opening from its middle to both sides. Radius 300. */
const Fan = () => (
  <>
    <Both><g transform={`rotate(${-BLADE / 2})`}><Blades left={HALF_FAN} /></g></Both>
    <circle r="12" fill={GOLD} /><circle r="5" fill={WOOD} />
  </>
);

const Fuji = () => (
  <>
    <path d="M-300 440C-180 402-104 312-52 236Q-28 224 0 232Q28 222 52 236C104 312 180 402 300 440Z" fill="#5b7aa6" />
    <path d="M52 236C104 312 180 402 300 440H120C90 380 50 320 30 270Z" fill="#4c6991" />
    <path d="M-52 236Q-28 224 0 232Q28 222 52 236L88 292L62 280L46 312L24 280L4 318L-20 282L-42 308L-62 280L-88 292Z" fill="#ffffff" />
  </>
);

/** A cherry tree in full bloom with its foot at 0,0; about 230 wide and 250 high. */
function CherryTree({ step = 0 }: { step?: number }) {
  return (
    <>
      <path d="M-14 0C-6-50-16-84-46-118L-38-124C-18-104-8-94-2-78C0-110 6-134 34-160L42-154C20-130 14-100 14-66C26-84 44-92 62-98L66-90C40-78 18-52 16 0Z" fill={WOOD} />
      <g class={`canopy step-${step % 8}`}>
        {([[-62, -128, 42, "#f28fab"], [58, -120, 44, "#f28fab"], [-20, -158, 54, "#f59db6"], [44, -172, 46, "#f59db6"], [-74, -156, 34, "#f7a8bd"], [92, -146, 32, "#f7a8bd"], [6, -196, 44, "#fab9ca"], [-44, -188, 34, "#fab9ca"], [66, -196, 26, "#fcc9d6"], [-14, -140, 30, "#fcc9d6"]] as const).map(([x, y, r, fill]) => <circle cx={x} cy={y} r={r} fill={fill} />)}
        {([[-70, -140, 0.6], [-30, -170, 0.75], [20, -204, 0.65], [58, -176, 0.8], [88, -140, 0.6], [30, -134, 0.7], [-46, -116, 0.55], [-2, -152, 0.55], [-60, -186, 0.5], [70, -106, 0.55]] as const).map(([x, y, s], i) => <Bloom x={x} y={y} s={s} step={i + step} pale={i % 2 === 0} />)}
      </g>
    </>
  );
}

/** A tea house with a round window, 210 wide, foot at 0,0. */
const TeaHouse = () => (
  <>
    <path d="M-92 0H92V-12H-92Z" fill="#b7a58f" /><rect x="-84" y="-92" width="168" height="80" fill={CREAM} />
    <path d="M-84-92V-12M84-92V-12M-26-92V-12M26-92V-12M-84-14H84M-84-90H84" stroke={WOOD} stroke-width="6" />
    <rect x="-23" y="-86" width="46" height="70" fill="#fffdf6" /><path d="M0-86V-16M-23-68H23M-23-50H23M-23-32H23M-12-86V-16M12-86V-16" stroke={WOOD} stroke-width="2" />
    <Both><circle cx="55" cy="-54" r="20" fill="#ffe3a0" stroke={WOOD} stroke-width="4" /><path d="M55-74V-34M35-54H75" stroke={WOOD} stroke-width="2" /></Both>
    <path d="M-122-84Q-84-98-66-132H66Q84-98 122-84L116-78H-116Z" fill={INK} /><path d="M-104-90Q-74-102-58-130M104-90Q74-102 58-130M-60-88Q-40-104-32-130M60-88Q40-104 32-130M-20-88V-130M20-88V-130" fill="none" stroke="#56505e" stroke-width="3" />
    <rect x="-72" y="-140" width="144" height="10" rx="4" fill="#453e4b" />
  </>
);

const Mist = ({ fill }: { fill: string }) => <path d="M-130 0Q-130-15-115-15H20Q34-15 34-27T48-40H120Q134-40 134-27T120-15H150Q164-15 164 0T150 14H-20Q-34 14-34 26T-48 38H-90Q-104 38-104 26T-90 14H-115Q-130 14-130 0Z" fill={fill} />;

/** Where feet stand on the crown of the bridge. */
const CROWN = 408;

/** A red arched bridge over the pond, seen from the front. */
const Bridge = () => (
  <>
    <path d="M-226 470Q0 346 226 470L206 482Q0 380-206 482Z" fill={CRIMSON} />
    <path d="M-226 462Q0 338 226 462L222 472Q0 352-222 472Z" fill={RED} />
    <Both>{[34, 86, 138, 188].map((x) => { const y = 400 + (x * x) / 826; return <path d={`M${x} ${y + 12}V${y + 62}`} stroke={CRIMSON} stroke-width="7" />; })}</Both>
  </>
);
/** Its near railing, in front of whoever is on it. */
const Railing = () => (
  <>
    <path d="M-222 440Q0 316 222 440M-222 454Q0 330 222 454" fill="none" stroke={RED} stroke-width="6" transform="translate(0 6)" />
    <Both>{[60, 122, 184].map((x) => { const y = 384 + (x * x) / 826; return <><path d={`M${x} ${y - 6}V${y + 32}`} stroke={CRIMSON} stroke-width="9" /><path d={`M${x - 6} ${y - 6}h12l-2-7q4-6-4-12q-8 6-4 12z`} fill={GOLD} /></>; })}</Both>
  </>
);

/** A koi seen from above, swimming to the right. About 60 long. */
const Koi = ({ spot = RED }: { spot?: string }) => (
  <>
    <path d="M-20 0Q-34-14-44-10Q-36 0-44 10Q-34 14-20 0Z" fill="#fff" class="koi-tail" />
    <path d="M6-9L-4-19L-7-8ZM6 9L-4 19L-7 8Z" fill="#ffe9e4" />
    <path d="M30 0C26-11 4-13-24 0C4 13 26 11 30 0Z" fill="#fff" />
    <path d="M22-6C16-10 8-9 6-3C10 3 18 4 23 0ZM-2-7C-10-6-14-3-15 0C-10 5-2 5 0 0Z" fill={spot} /><circle cx="24" cy="-3.5" r="1.4" fill={INK} /><circle cx="24" cy="3.5" r="1.4" fill={INK} />
  </>
);

/** Seigaiha: rows of overlapping wave scales. */
function Seigaiha({ y, rows, size, colors: [dark, light] }: { y: number; rows: number; size: number; colors: readonly [string, string] }) {
  const half = Math.ceil(1300 / (size * 2));
  return (
    <>
      {range(rows).map((row) =>
        range(half * 2 + 1).map((i) => {
          const x = (i - half) * size * 2 + (row % 2) * size;
          return <>{[1, 0.76, 0.52, 0.28].map((part, ring) => <circle cx={x} cy={y + row * size * 0.5} r={size * part} fill={ring % 2 ? light : dark} />)}</>;
        }),
      )}
    </>
  );
}

/** Japan: a fan opens, Fuji rises in front of it, and cherry trees bloom around a pond with a red bridge. */
export const japan: Sheet[] = [
  { depth: 0, art: <>{([[-300, 150, 1, 1], [330, 96, 1.1, 4], [-720, 120, 1.3, 2], [760, 170, 1.2, 6], [-1120, 90, 1.2, 5], [1160, 110, 1.3, 3]] as const).map(([x, y, s, step], i) => <At x={x} y={y} s={s}><g class={`kasumi step-${step}`}><Mist fill={i % 2 ? "#fff3e2" : "#fff9f4"} /></g></At>)}</> },
  { depth: 1, art: <><g transform="translate(0 444) scale(1.06)"><Fan /></g><g class="hinode"><circle cx="78" cy="222" r="62" fill={RED} /></g><g class="fuji"><g transform="translate(0 -66) scale(1.15)"><Fuji /></g></g></> },
  {
    depth: 2,
    art: (
      <>
        <Ridge y={424} height={30} step={420} fill="#a9c9ab" /><Ridge y={434} height={22} step={300} fill={MOSS} />
        <Both>{range(5).map((i) => (i % 2 ? <At x={258 + i * 172} y={444} s={1.05}><TeaHouse /></At> : <At x={262 + i * 172} y={446} s={i ? 1.15 : 1}><CherryTree step={i} /></At>))}</Both>
        <Ground y={440} fill={LAKE} />
        <path d={range(9).map((i) => `M${-1240 + i * 290} ${452 + (i % 3) * 7}h70m18 0h26`).join("")} stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".8" />
      </>
    ),
  },
  { depth: 3, art: <Bridge /> },
  {
    depth: 4,
    art: (
      <>
        {([[-70, 480, 1, 1, RED], [84, 476, 0.85, 4, "#f0903a"], [-420, 486, 1, 3, "#f0903a"], [470, 494, 1.1, 6, RED], [-820, 492, 1, 5, RED], [880, 488, 1, 2, "#f0903a"]] as const).map(([x, y, s, step, spot], i) => <g transform={`translate(${x} ${y}) scale(${i % 2 ? -s : s} ${s * 0.7})`}><g class={`koi step-${step}`}><Koi spot={spot} /></g></g>)}
        <Seigaiha y={508} rows={3} size={30} colors={[INDIGO, "#e8f0f8"]} />
      </>
    ),
  },
  {
    depth: 5,
    art: (
      <Both>
        {range(9).map((i) => (
          <At x={206 + i * 102} y={482 - (i % 2) * 8} s={i % 2 ? 0.86 : 1.05}>
            <path d="M-62 60Q-66-30 0-34Q66-30 62 60Z" fill={i % 2 ? MOSS : "#4f7f62"} />
            {([[-34, 2, 0.62], [-8, -20, 0.78], [22, -6, 0.68], [42, 14, 0.5], [2, 12, 0.5]] as const).map(([x, y, s], n) => <Bloom x={x} y={y} s={s} step={i + n} pale={n % 2 === 1} />)}
          </At>
        ))}
      </Both>
    ),
  },
];

/** Wagasa: an oiled paper umbrella seen from the side, its rim centred on 0,0; 150 wide. */
const Wagasa = ({ fill = RED }: { fill?: string }) => (
  <>
    <path d="M-76 6Q-48-38 0-46Q48-38 76 6Q38-6 0-6Q-38-6-76 6Z" fill={fill} />
    <path d="M-62-10Q-38-20 0-21Q38-20 62-10L56-17Q36-28 0-29Q-36-28-56-17Z" fill={CREAM} />
    <path d="M0-46L-50-1M0-46L-25-5M0-46V-6M0-46L25-5M0-46L50-1" stroke={INK} stroke-width="1.2" opacity=".45" />
    <path d="M-5-44L0-56L5-44Z" fill={INK} />
  </>
);

const Smile = () => <><path d="M-7-3q2.5-2.5 5 0M2-3q2.5-2.5 5 0" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" /><path d="M-2.5 4Q0 6 2.5 4" fill="none" stroke={RED} stroke-width="1.7" stroke-linecap="round" /><circle cx="-8" cy="2.5" r="2.2" fill="#f0a19a" opacity=".7" /><circle cx="8" cy="2.5" r="2.2" fill="#f0a19a" opacity=".7" /></>;

/** In a black crested haori over striped hakama; feet at 0,0 and 142 high. */
const Groom = () => (
  <>
    <path d="M-24-62H24L30-2Q0 4-30-2Z" fill="#8d93a3" /><path d="M-14-60L-18-2M-5-60L-7 0M5-60L7 0M14-60L18-2" stroke="#6b7081" stroke-width="2.5" />
    <path d="M-20-106Q0-114 20-106L42-62L38-42H20L18-66V-46H-18V-66L-20-42H-38L-42-62Z" fill="#2b2833" />
    <path d="M-7-108L0-84L7-108M0-84V-58" fill="none" stroke={CREAM} stroke-width="4" /><path d="M-7-70H7" stroke={CREAM} stroke-width="4" stroke-linecap="round" />
    <Both><circle cx="17" cy="-92" r="3.5" fill={CREAM} /></Both>
    <g class="nod"><rect x="-5" y="-116" width="10" height="10" fill="#dcb48f" /><circle cy="-126" r="14" fill={SKIN} /><path d="M-14.5-124C-17-146 17-146 14.5-124C11-134-4-134-8-135Q-12-131-14.5-124Z" fill={INK} /><g transform="translate(0 -122)"><Smile /></g></g>
  </>
);

/** In a red bridal robe with gold blossoms, under a white hood. */
const Bride = () => (
  <>
    <path d="M-18-104Q0-112 18-104L26-60L44-3Q0 8-44-3L-26-60Z" fill={RED} /><path d="M-44-3Q0 8 44-3L41-12Q0-2-41-12Z" fill={CREAM} />
    <path d="M-18-104L-40-58L-34-24H-20L-14-66ZM18-104L40-58L34-24H20L14-66Z" fill={CRIMSON} />
    <path d="M-7-106L0-78L7-106M0-78V-8" fill="none" stroke={CREAM} stroke-width="5" /><path d="M-12-66H12V-54H-12Z" fill={GOLD} />
    {([[-20, -22, 0.42], [19, -34, 0.4], [-28, -46, 0.3], [29, -14, 0.36], [-9, -40, 0.28], [30, -50, 0.3]] as const).map(([x, y, s]) => <At x={x} y={y} s={s}><Sakura petal={GOLD} heart={CREAM} /></At>)}
    <g class="nod"><path d="M-22-112C-28-152 28-152 22-112Q0-98-22-112Z" fill="#ffffff" stroke="#e8dfe2" stroke-width="1.5" /><ellipse cy="-119" rx="12" ry="12.5" fill={SKIN} /><path d="M-12-121Q0-137 12-121Q0-129-12-121Z" fill={INK} /><g transform="translate(0 -117)"><Smile /></g></g>
  </>
);

/** In a long-sleeved kimono, with her umbrella turning behind her. */
const Girl = () => (
  <>
    <path d="M-20-62L34-140" stroke={WOOD} stroke-width="4" />
    <g transform="translate(28 -124)"><g class="wagasa-turn"><circle r="56" fill={RED} /><circle r="42" fill="none" stroke={CREAM} stroke-width="8" />{range(16).map((i) => <path d="M0 0V-56" stroke={INK} stroke-width="1" opacity=".4" transform={`rotate(${i * 22.5})`} />)}<circle r="7" fill={INK} /></g></g>
    <path d="M-17-98Q0-106 17-98L20-50L28-2Q0 4-28-2L-20-50Z" fill="#e8799a" /><path d="M-28-2Q0 4 28-2L26-12Q0-5-26-12Z" fill={INDIGO} />
    <path d="M-17-98L-34-62L-32-14H-20L-12-64ZM17-98L34-62L32-14H20L12-64Z" fill="#f28fab" />
    <path d="M-20-70H20V-48H-20Z" fill={INDIGO} /><path d="M-20-59H20" stroke={GOLD} stroke-width="4" /><path d="M-7-100L0-76L7-100" fill="none" stroke={CREAM} stroke-width="4" />
    {([[-26, -30, 0.36], [26, -34, 0.36], [9, -26, 0.4], [-10, -16, 0.34]] as const).map(([x, y, s]) => <At x={x} y={y} s={s}><Sakura petal={CREAM} heart={RED} /></At>)}
    <g class="nod"><circle cy="-116" r="14" fill={SKIN} /><circle cx="-2" cy="-136" r="9" fill={INK} /><path d="M-15-112C-19-138 19-138 15-112C13-124 6-126 0-126S-13-124-15-112Z" fill={INK} /><g transform="translate(0 -113)"><Smile /></g><At x={12} y={-130} s={0.42}><Sakura /></At></g>
  </>
);

/** Tancho, the crane that pairs for life; looking to the right, feet at 0,0 and 128 high. */
const Crane = () => (
  <>
    <path d="M-4-42V0M8-42L12-20L8 0M-4 0h9M8 0h9" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <g class="crane-far"><path d="M-2-62C-30-84-50-108-62-138C-40-130-34-134-22-124C-14-112 4-94 14-66Z" fill="#e9e4ea" /></g>
    <path d="M-40-42C-28-72 6-78 26-60C22-44-8-34-40-42Z" fill="#ffffff" /><path d="M-22-52C-40-54-54-44-60-30C-46-34-32-32-20-40Z" fill={INK} />
    <g class="crane-neck"><path d="M16-60C36-68 22-92 34-110" fill="none" stroke={INK} stroke-width="8" stroke-linecap="round" /><path d="M12-58C24-60 28-68 28-74" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" /><circle cx="36" cy="-114" r="8" fill="#ffffff" /><path d="M30-119Q36-126 42-118Z" fill={RED} /><path d="M43-116L62-111L43-111Z" fill={OCHRE} /><circle cx="39" cy="-114" r="1.5" fill={INK} /></g>
    <g class="crane-near"><path d="M6-62C-18-78-36-104-42-132C-24-126-12-128 0-114C10-100 22-84 20-62Z" fill="#ffffff" stroke="#e2dbe3" stroke-width="1.5" /><path d="M-42-132C-34-129-26-129-20-127C-24-117-24-107-20-98C-32-108-39-120-42-132Z" fill={INK} /></g>
  </>
);

/** Maneki-neko, the cat that beckons good luck; sitting on 0,0 and 140 high. */
const LuckyCat = () => (
  <>
    <g transform="translate(34 -70)"><g class="paw"><path d="M-12 8L-7-44Q3-56 13-44L10 10Z" fill="#ffffff" stroke="#ddd3d6" stroke-width="1.5" /><path d="M-3-44v8M4-46v8" stroke="#e3a5a5" stroke-width="2" stroke-linecap="round" /></g></g>
    <path d="M-42 0C-54-40-40-76 0-76S54-40 42 0Q0 8-42 0Z" fill="#ffffff" /><path d="M-42 0C-50-26-46-50-34-62C-26-44-26-18-30 3Z" fill="#f0903a" />
    <ellipse cx="-20" cy="0" rx="17" ry="9" fill="#ffffff" stroke="#ddd3d6" stroke-width="1.5" /><ellipse cx="20" cy="0" rx="17" ry="9" fill="#ffffff" stroke="#ddd3d6" stroke-width="1.5" />
    <ellipse cy="-32" rx="17" ry="24" fill={GOLD} stroke={OCHRE} stroke-width="2.5" /><path d="M-6-42H6M0-48V-18M-6-32H6" stroke={OCHRE} stroke-width="3" stroke-linecap="round" />
    <path d="M-40-116L-34-146L-12-130ZM40-116L34-146L12-130Z" fill="#ffffff" /><path d="M-34-122L-31-138L-18-129ZM34-122L31-138L18-129Z" fill="#f2a3a8" />
    <ellipse cy="-102" rx="43" ry="35" fill="#ffffff" /><path d="M8-136C26-134 40-124 43-104C30-108 14-118 8-136Z" fill="#4a4350" />
    <path d="M-24-103Q-17-112-10-103M10-103Q17-112 24-103" fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" /><path d="M-4-96H4L0-91Z" fill="#e0607a" /><path d="M0-91Q-6-83-11-88M0-91Q6-83 11-88" fill="none" stroke={INK} stroke-width="2" stroke-linecap="round" />
    <path d="M-52-98L-32-95M-50-88L-32-90M52-98L32-95M50-88L32-90" stroke="#b9aeb6" stroke-width="1.6" /><circle cx="-26" cy="-92" r="5" fill="#f7b9bd" /><circle cx="26" cy="-92" r="5" fill="#f7b9bd" />
    <path d="M-34-74Q0-60 34-74" fill="none" stroke={RED} stroke-width="8" stroke-linecap="round" /><circle cy="-64" r="7" fill={GOLD} stroke={OCHRE} stroke-width="1.5" />
  </>
);

/** Koinobori: carp streamers on a pole at 0,0, swimming to the right. */
const CarpPole = () => (
  <>
    <path d="M0 0V-318" stroke={OCHRE} stroke-width="6" /><g transform="translate(0 -326)"><g class="pinwheel">{range(8).map((i) => <path d="M0 0L-4-18Q4-22 6-14Z" fill={i % 2 ? RED : GOLD} transform={`rotate(${i * 45})`} />)}</g></g>
    {([[-286, 1.12, "#3b3644", "#8d93a3"], [-226, 0.98, RED, "#f7a8bd"], [-172, 0.82, INDIGO, "#a8c4e0"]] as const).map(([y, s, dark, light], i) => (
      <At x={3} y={y} s={s}>
        <g class={`carp step-${i * 2}`}>
          <path d="M0-17C30-24 62-18 82-6L108-20Q100 0 108 20L82 8C62 20 30 24 0 17Z" fill={dark} />
          <path d={range(4).flatMap((col) => range(2).map((row) => `M${34 + col * 12} ${-10 + row * 12}q9 5 0 10`)).join("")} fill="none" stroke={light} stroke-width="3" stroke-linecap="round" /><path d="M4 14C30 20 58 16 78 7C58 9 30 9 4 6Z" fill={light} />
          <ellipse rx="5" ry="17" fill={CREAM} stroke={dark} stroke-width="2" /><circle cx="17" cy="-5" r="7" fill="#ffffff" /><circle cx="18" cy="-5" r="3.5" fill={INK} />
        </g>
      </At>
    ))}
  </>
);

/** A paper pinwheel on a stick. */
const Pinwheel = ({ s = 1, tone = RED }: { s?: number; tone?: string }) => (
  <g transform={`scale(${s})`}><path d="M0 0V-84" stroke={WOOD} stroke-width="4" /><g transform="translate(0 -84)"><g class="pinwheel">{range(6).map((i) => <path d="M0 0C-2-14-14-24-2-34C12-30 14-12 0 0Z" fill={i % 2 ? CREAM : tone} stroke={tone} stroke-width="1" transform={`rotate(${i * 60})`} />)}<circle r="4" fill={GOLD} /></g></g></g>
);

const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];
const MERRY: readonly string[] = ["birthday", "graduation", "congratulations", "new_year", "gathering", "baby_shower", "housewarming"];

/** Who meets the guest on the bridge: a couple and their cranes, the lucky cat, or a girl with an umbrella. */
export function japanProps(occasion: string): Child {
  if (!occasion || COUPLES.includes(occasion)) {
    return (
      <>
        <g transform={`translate(0 ${CROWN - 2}) scale(.86)`}>
          <g class="wagasa-hold"><path d="M4-20V-206" stroke={WOOD} stroke-width="5" /><g transform="translate(4 -164) scale(1.12)"><Wagasa /></g></g>
          <At x={-33} y={0}><Groom /></At><At x={36} y={1}><Bride /></At>
        </g>
        <Railing />
        <Both><g transform="translate(-172 486)"><g class="crane-land"><g class="crane"><Crane /></g></g></g></Both>
      </>
    );
  }
  if (MERRY.includes(occasion)) return <><Both><At x={-198} y={486} s={0.94}><CarpPole /></At></Both><At x={0} y={CROWN} s={0.98}><LuckyCat /></At><Railing /></>;
  return (
    <>
      <At x={-6} y={CROWN} s={1.02}><Girl /></At>
      <Railing />
      <Both>{([[128, 482, 0.86, INDIGO], [164, 490, 1.16, RED], [198, 484, 0.92, "#e8799a"]] as const).map(([x, y, s, tone]) => <At x={x} y={y}><Pinwheel s={s} tone={tone} /></At>)}</Both>
    </>
  );
}

/** Noren: the split curtain over a doorway, dyed indigo with white blossoms. */
export const japanValance = (
  <svg viewBox="-1200 0 2400 84" preserveAspectRatio="xMidYMin slice">
    {range(26).map((i) => <g transform={`translate(${(i - 13) * 96 + 48} 6)`}><g class={`noren step-${(i * 3) % 8}`}><path d="M-46 0H46L45 62Q22 67 0 62T-45 62Z" fill={i % 2 ? NIGHT : INDIGO} /><g transform="translate(0 33) scale(.92)"><Sakura petal={CREAM} heart={i % 2 ? NIGHT : INDIGO} /></g><path d="M-45 55Q-22 50 0 55T45 55" fill="none" stroke={CREAM} stroke-width="2.5" /></g></g>)}
    <rect x="-1200" width="2400" height="9" fill={WOOD} />
  </svg>
);

/** Mizuhiki: stiff paper cords tied around a gift, here around a blossom. */
const heading = (
  <svg viewBox="-130 0 260 56" class="h-14">
    <Both>
      <g fill="none" stroke-width="2.2" stroke-linecap="round">
        {[0, 1, 2].map((i) => <path class="mizuhiki" pathLength="1" d={`M14 ${28 + i * 3.4}C30 ${2 + i * 3} 62 ${2 + i * 4} 62 ${26 + i}S30 ${52 - i * 4} 30 ${30}S60 ${10 + i * 3} 84 ${26 + i * 3.4}T126 ${27 + i * 3.4}`} stroke={[RED, GOLD, "#ffffff"][i]} />)}
        <path class="mizuhiki" pathLength="1" d="M14 38.2C30 11 62 14 62 29" stroke={RED} />
      </g>
    </Both>
    <Bloom x={0} y={29} s={1.12} />
  </svg>
);

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">{range(5).map((i) => <path d="M0-4C-10-7-11-17-5-21L0-17L5-21C11-17 10-7 0-4ZM0-8V-12" transform={`rotate(${i * 72})`} />)}<circle r="2.5" /></g>
  </svg>
);

const band = (
  <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full"><g class="seigaiha"><Seigaiha y={26} rows={5} size={26} colors={[RED, "#fff1e4"]} /></g><path d="M-1200 2H1200M-1200 54H1200" stroke={GOLD} stroke-width="4" /></svg>
);

/** The pond in the evening. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <At x={0} y={158} s={0.5}><Fan /></At><circle cx="42" cy="66" r="27" fill={RED} /><At x={0} y={-42} s={0.45}><Fuji /></At>
    <Ridge y={152} height={16} step={260} fill="#a9c9ab" /><Ridge y={156} height={10} step={180} fill={MOSS} />
    <Both><At x={236} y={160} s={0.62}><CherryTree /></At><At x={350} y={160} s={0.6}><TeaHouse /></At><At x={436} y={162} s={0.58}><CherryTree step={3} /></At></Both>
    <Ground y={156} fill={LAKE} />
    <g transform="translate(0 4) scale(.4)"><Bridge /><Railing /></g>
    {([[-120, 176, 1], [-62, 184, 4], [74, 182, 2], [136, 175, 6], [-300, 180, 3], [310, 181, 5]] as const).map(([x, y, step]) => <At x={x} y={y}><g class={`toro step-${step}`}><ellipse cy="3" rx="13" ry="3" fill="#7fb4c0" /><path d="M-8 0V-15H8V0Z" fill="#ffd98a" /><path d="M-10 0H10M-9-16H9M0-15V0" stroke={WOOD} stroke-width="2" /></g></At>)}
    <Both><At x={-146} y={181} s={0.6}><g class="crane"><Crane /></g></At></Both>
  </svg>
);

/** The round window of a tea house, in a paper wall. */
const window = {
  name: "japan-window",
  box: "0 0 300 360",
  art: <><rect x="10" y="22" width="280" height="326" fill="#fffaf0" /><path d={[56, 103, 150, 197, 244].map((x) => `M${x} 22V348`).join("") + [76, 130, 184, 238, 292].map((y) => `M10 ${y}H290`).join("")} stroke="#c9a68a" stroke-width="3" /><circle cx="150" cy="186" r="128" fill={WOOD} /><circle cx="150" cy="186" r="119" fill={GOLD} /></>,
  over: (
    <>
      <path d="M10 20V350M290 20V350M4 346H296" stroke={WOOD} stroke-width="12" /><path d="M-6 14H306" stroke={INK} stroke-width="16" stroke-linecap="round" /><path d="M0 26H300" stroke={RED} stroke-width="5" />
      <path d="M300 334C250 336 214 322 186 330M262 332C256 306 238 292 216 286" fill="none" stroke={WOOD} stroke-width="8" stroke-linecap="round" />
      {([[284, 326, 1.25], [250, 338, 0.95], [212, 324, 1.05], [186, 330, 0.75], [216, 286, 0.9], [244, 302, 0.75], [274, 294, 0.7]] as const).map(([x, y, s], i) => <Bloom x={x} y={y} s={s} step={i} pale={i % 2 === 1} />)}
      {([[24, 44, 1], [52, 32, 0.7], [20, 76, 0.65]] as const).map(([x, y, s], i) => <Bloom x={x} y={y} s={s} step={i + 3} pale={i === 1} />)}
    </>
  ),
};

/** Kakejiku: mounted as a hanging scroll. */
const scroll = {
  name: "japan-scroll",
  box: "0 0 300 440",
  art: <><path d="M150-4L60 26M150-4L240 26" stroke={RED} stroke-width="4" /><rect x="26" y="26" width="248" height="388" fill={INDIGO} /><path d={range(12).flatMap((row) => range(7).map((col) => `M${44 + col * 36 + (row % 2) * 18} ${46 + row * 32}m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0`)).join("")} fill="none" stroke="#7f9cc0" stroke-width="2" /><rect x="42" y="84" width="216" height="272" fill={GOLD} /><rect x="86" y="26" width="10" height="58" fill={GOLD} /><rect x="204" y="26" width="10" height="58" fill={GOLD} /></>,
  over: <><rect x="16" y="20" width="268" height="12" rx="4" fill={WOOD} /><rect x="10" y="406" width="280" height="18" rx="6" fill={WOOD} /><rect x="0" y="403" width="18" height="24" rx="5" fill={INK} /><rect x="282" y="403" width="18" height="24" rx="5" fill={INK} /><Bloom x={252} y={356} s={1.5} step={2} /><Bloom x={214} y={372} s={0.95} step={3} pale /><Bloom x={268} y={316} s={0.9} step={4} pale /></>,
};

/** Temari: a ball wound with silk, around a round photo. */
const temari = {
  name: "japan-temari",
  box: "-150 -150 300 300",
  art: <><circle r="146" fill={INDIGO} />{range(12).map((i) => <g transform={`rotate(${i * 30})`}><path d="M0-146L24-120L0-98L-24-120Z" fill={i % 2 ? PINK : RED} /><path d="M0-136L14-120L0-107L-14-120Z" fill={CREAM} /><path d="M0-128L7-120L0-113L-7-120Z" fill={GOLD} /></g>)}<circle r="146" fill="none" stroke={GOLD} stroke-width="5" /><circle r="102" fill={GOLD} /></>,
  over: <><Bloom x={92} y={96} s={1.5} step={2} /><Bloom x={124} y={58} s={0.95} step={3} pale /><Bloom x={56} y={124} s={0.85} step={4} pale /></>,
};

/** On a sheet of patterned washi, with a folded crane. */
const washi = {
  name: "japan-washi",
  box: "0 0 300 300",
  art: <><rect width="300" height="300" fill={RED} />{range(9).flatMap((i) => [[14, 14 + i * 34], [286, 14 + i * 34], [14 + i * 34, 14], [14 + i * 34, 286]].map(([x = 0, y = 0], side) => <At x={x} y={y} s={0.52} r={i * 25}><Sakura petal={(i + side) % 2 ? PINK : CREAM} heart={GOLD} /></At>))}<rect x="28" y="28" width="244" height="244" fill={CREAM} /></>,
  over: <g transform="translate(248 252)"><g class="orizuru"><path d="M0 0L-58-52L-6-22Z" fill="#ffffff" /><path d="M0 0L46-64L-6-22Z" fill="#ffd3dd" /><path d="M-6-22L-34 20L0 0Z" fill={PINK} /><path d="M0 0L52 14L-6-22Z" fill="#f28fab" /><path d="M52 14L60-8L42 6Z" fill={RED} /><path d="M-34 20L-66 4L-24 6Z" fill="#f28fab" /></g></g>,
};

/** Byobu: a gilded folding screen. */
const screen = {
  name: "japan-byobu",
  box: "0 0 300 210",
  art: (
    <>
      <path d="M2 22L52 8V196L2 210ZM298 22L248 8V196L298 210Z" fill="#dba93a" /><rect x="50" y="8" width="200" height="190" fill={GOLD} />
      <path d="M8 190C20 150 14 110 30 74M292 190C280 150 286 110 270 74" fill="none" stroke={WOOD} stroke-width="6" />
      {([[16, 112, 20], [34, 76, 18], [24, 150, 18], [284, 112, 20], [266, 76, 18], [276, 150, 18]] as const).map(([x, y, r]) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.5} fill="#4f7f62" />)}
      <path d="M2 22L52 8V196L2 210ZM298 22L248 8V196L298 210ZM52 8H248V198H52Z" fill="none" stroke={CRIMSON} stroke-width="7" stroke-linejoin="round" />
    </>
  ),
  over: <><Bloom x={52} y={192} s={1.1} step={2} /><Bloom x={76} y={202} s={0.7} step={3} pale /><Bloom x={248} y={192} s={1.1} step={4} /><Bloom x={224} y={202} s={0.7} step={5} pale /></>,
};

/** Inside of the Japanese theme, as src/views/scenes/body.tsx asks of every theme. */
export const JAPAN_BODY = { heading, seal, band, ending, frames: { arch: window, portrait: scroll, circle: temari, polaroid: washi, wide: screen } };
