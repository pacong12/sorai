import type { Child } from "hono/jsx";
import { At, Both, Ground, Leaf, range, Ridge, type Sheet } from "./kit";

const BRICK = "#b5533c";
const CLAY = "#8f3a2b";
const STONE = "#d9a066";
/** The pale volcanic stone that carvings are cut from. */
const PARAS = "#eadcc0";
const SHADE = "#c3ad88";
const SKIN = "#e2a679";
const RED = "#c4302b";
const GREEN = "#1f7a55";
const GOLD = "#f6c445";
const INK = "#40201a";
const PALM = "#2f6f55";
const YOUNG = "#e9cf7a";
const CREAM = "#fffaf0";

/** A plumeria: five petals that overlap like a pinwheel. Radius about 21. */
export function Frangipani() {
  return (
    <>
      {range(5).map((i) => (
        <g transform={`rotate(${i * 72})`}>
          <path d="M0 2C-11-4-12-19-2-21.5C8-22 12-9 0 2Z" fill={CREAM} stroke="#ecd6b4" stroke-width="1" />
          <path d="M0 2C-6-2-6-10-1-12.5C5-11 6-4 0 2Z" fill={GOLD} />
        </g>
      ))}
      <circle r="2" fill="#e09a2b" />
    </>
  );
}

/** Opens like a flower turning to the sun; src/bali.css gives every step its own delay. */
const Kamboja = ({ x, y, s = 1, step = 0 }: { x: number; y: number; s?: number; step?: number }) => (
  <At x={x} y={y}><g class={`kamboja step-${step % 8}`}><g transform={`scale(${s})`}><Frangipani /></g></g></At>
);

/** The checkered cloth that wraps what is honoured, as dashes so that it needs no pattern id. */
function Poleng({ x, y, width, rows, size }: { x: number; y: number; width: number; rows: number; size: number }) {
  return (
    <>
      <rect x={x} y={y} width={width} height={rows * size} fill="#fdfaf4" />
      {range(rows).map((row) => <path d={`M${x} ${y + (row + 0.5) * size}h${width}`} fill="none" stroke="#2a2320" stroke-width={size} stroke-dasharray={`${size} ${size}`} stroke-dashoffset={(row % 2) * size} />)}
    </>
  );
}

/** One flame-shaped scroll of Balinese carving, rising to the right from 0,0. About 36 wide and 40 high. */
export const Scroll = ({ fill = PARAS, line = SHADE }: { fill?: string; line?: string }) => (
  <>
    <path d="M0 0C-4-18 6-36 30-42C22-34 20-28 24-22C32-28 42-22 38-10C33-16 26-14 26-7C26-2 30 0 34 0Z" fill={fill} stroke={line} stroke-width="1.2" />
    <path d="M6-3C5-14 10-24 19-30M14-3C14-10 18-15 24-17" fill="none" stroke={line} stroke-width="1.8" stroke-linecap="round" />
  </>
);

/** A carved stone panel: a flower between leaves. */
const Carving = ({ width, height }: { width: number; height: number }) => (
  <>
    <rect x={-width / 2} y={-height / 2} width={width} height={height} fill={PARAS} stroke={SHADE} stroke-width="1.5" />
    <Both>
      <path d={`M4 0C${width * 0.12} ${-height * 0.42} ${width * 0.3} ${-height * 0.42} ${width * 0.42} ${-height * 0.1}C${width * 0.34} ${-height * 0.16} ${width * 0.28} 0 ${width * 0.36} ${height * 0.12}C${width * 0.22} ${height * 0.42} ${width * 0.1} ${height * 0.3} 4 0Z`} fill={SHADE} />
    </Both>
    <circle r={height * 0.2} fill={CLAY} /><circle r={height * 0.09} fill={GOLD} />
  </>
);

const TIERS = [[150, 40], [132, 74], [116, 48], [98, 42], [80, 38], [62, 34], [46, 30]] as const;

/** One half of a candi bentar, its flat side on x = 0 and its foot on y = 0: brick, with carved stone at every ledge. */
function HalfGate() {
  let y = 0;
  return (
    <>
      {TIERS.map(([width, height], i) => {
        y -= height;
        const next = TIERS[i + 1]?.[0] ?? 26;
        return (
          <>
            <rect y={y} width={width} height={height} fill={i % 2 ? "#c0603f" : BRICK} />
            <path d={range(Math.floor(height / 8)).map((row) => `M0 ${y + 8 + row * 8}H${width}`).join("")} stroke={CLAY} stroke-width="1.4" opacity=".55" />
            <rect x={width - 13} y={y} width="13" height={height} fill={PARAS} />
            <path d={`M${width - 6.5} ${y + 6}V${y + height - 4}`} stroke={SHADE} stroke-width="3" stroke-dasharray="4 4" />
            {width > 60 && <At x={(width - 13) / 2} y={y + height / 2 + 3}><Carving width={width * 0.5} height={height - 18} /></At>}
            <path d={`M0 ${y - 9}H${width + 12}L${width + 6} ${y}H${width}V${y + 6}H0Z`} fill={PARAS} />
            <path d={`M0 ${y - 1}H${width + 7}`} stroke={SHADE} stroke-width="2" />
            <At x={next + 1} y={y - 8} s={(width - next + 16) / 38}><Scroll /></At>
          </>
        );
      })}
      <path d={`M0 ${y - 8}V${y - 82}C10 ${y - 60} 30 ${y - 40} 26 ${y - 8}Z`} fill={PARAS} stroke={SHADE} stroke-width="1.5" />
      <path d={`M0 ${y - 16}V${y - 58}C6 ${y - 44} 16 ${y - 32} 14 ${y - 16}Z`} fill={GOLD} />
    </>
  );
}

/** A gate guardian in a poleng skirt, a hibiscus behind the ear and a club on the shoulder. */
function Guardian() {
  return (
    <>
      <path d="M-26 0V-18H26V0Z" fill={SHADE} /><path d="M-22-18H22V-24H-22Z" fill={PARAS} />
      <path d="M-20-24C-24-46-20-62 0-64C20-62 24-46 20-24Z" fill="#a99c86" />
      <Poleng x={-20} y={-48} width={40} rows={4} size={6} />
      <path d="M-20-48H20" stroke={RED} stroke-width="5" />
      <path d="M-18-58C-32-52-32-40-20-38M18-58C32-54 34-70 28-80" fill="none" stroke="#a99c86" stroke-width="9" stroke-linecap="round" />
      <path d="M29-74L20-112L36-112Z" fill="#8a7d68" />
      <circle cy="-74" r="16" fill="#b7aa93" />
      <path d="M-18-80C-18-98-8-100 0-108C8-100 18-98 18-80Q0-90-18-80Z" fill={PARAS} stroke={SHADE} stroke-width="1.5" />
      <circle cx="-6" cy="-76" r="4.5" fill="#fff" /><circle cx="6" cy="-76" r="4.5" fill="#fff" /><circle cx="-6" cy="-76" r="2" fill={INK} /><circle cx="6" cy="-76" r="2" fill={INK} />
      <path d="M-8-66Q0-60 8-66" fill="none" stroke={INK} stroke-width="2" /><path d="M-6-65V-60M6-65V-60" stroke="#fff" stroke-width="2.5" />
      <circle cx="-17" cy="-76" r="5" fill={RED} />
    </>
  );
}

/** A Balinese dancer on bent knees, seen from the front, feet at 0,0. The joints are moved in src/bali.css. */
function Dancer({ holds }: { holds: "fan" | "bowl" }) {
  const arm = (d: string) => <><path d={d} fill="none" stroke={SKIN} stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" /></>;
  return (
    <g class="dancer">
      <path d="M-14-4H-30M12-4H28" stroke={SKIN} stroke-width="8" stroke-linecap="round" />
      <path d="M-20-84C-34-60-30-26-24-4H22C30-28 32-58 20-84Z" fill="#a3195b" />
      <path d="M-28-22H26M-30-32H28" stroke={GOLD} stroke-width="3.5" /><path d="M-26-5H24" stroke={GOLD} stroke-width="7" />
      {range(4).map((i) => <At x={-19 + i * 12} y={-50 - (i % 2) * 14} s={0.24}><Frangipani /></At>)}
      <path d="M-20-84L-17-128H17L20-84Z" fill={GREEN} />
      <path d="M-19.5-90H19.5M-19-98H19M-18.5-106H18.5M-18-114H18M-17.5-122H17.5" stroke={GOLD} stroke-width="3.4" />
      <path d="M-9-96H9L12-30L0-20L-12-30Z" fill={GOLD} /><path d="M-5-90H5L7-36L0-30L-7-36Z" fill={RED} /><path d="M0-82L4-74L0-66L-4-74ZM0-62L4-54L0-46L-4-54Z" fill={GOLD} />
      <path d="M-22-84H22" stroke={GOLD} stroke-width="8" stroke-linecap="round" />
      <path d="M22-84C40-70 34-44 44-22" fill="none" stroke="#f4a3c0" stroke-width="7" stroke-linecap="round" />
      <g transform="translate(-17 -124)">
        <g class="dancer-low">
          {arm("M0 0L-32 8L-34-18")}
          <path d="M-34-18L-42-31M-34-18L-36-34M-34-18L-29-33M-34-18L-24-27" stroke={SKIN} stroke-width="3" stroke-linecap="round" />
          <path d="M-14 0L-12 8M-38-10H-30" stroke={GOLD} stroke-width="6" />
        </g>
      </g>
      <g transform="translate(17 -124)">
        <g class="dancer-high">
          {arm("M0 0L34 4L52-22")}
          <path d="M15-4V8M44-20L53-14" stroke={GOLD} stroke-width="6" />
          <g transform="translate(54 -27) scale(.86)">
            {holds === "fan" ? (
              <g class="fan">
                <path d="M0 0L-32-24A40 40 0 0 1 34-20Z" fill={RED} /><path d="M-25-19A31 31 0 0 1 27-16" fill="none" stroke={GOLD} stroke-width="8" />
                {[-30, -14, 2, 18, 33].map((x) => <path d={`M0 0L${x} ${-39 + Math.abs(x) * 0.5}`} stroke={GOLD} stroke-width="1.5" />)}
              </g>
            ) : (
              <><path d="M-22-14H22C20 2 8 6 0 6S-20 2-22-14Z" fill={GOLD} stroke="#c98f1e" stroke-width="1.5" />{[-15, -5, 5, 15].map((x, i) => <circle cx={x} cy={-18 - (i % 3) * 3} r="7" fill={[RED, CREAM, "#f4a3c0", GOLD][i]} />)}</>
            )}
          </g>
        </g>
      </g>
      <path d="M-25-122Q0-94 25-122Q12-134 0-134Q-12-134-25-122Z" fill={RED} stroke={GOLD} stroke-width="3.5" />
      <path d="M-14-119Q0-106 14-119" fill="none" stroke={GOLD} stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round" />
      <g transform="translate(0 -134)">
        <g class="dancer-head">
          <path d="M-5 4V-10H5V4Z" fill={SKIN} />
          <path d="M-17-20C-20-2-14 6-12 8L-9-10H9L12 8C14 6 20-2 17-20Z" fill="#241815" />
          <path d="M-14-28C-14-8-7-4 0-3C7-4 14-8 14-28Z" fill="#edb88c" />
          <path d="M-21-26C-32-46-22-62-12-66L-9-76L-4-70L0-86L4-70L9-76L12-66C22-62 32-46 21-26Q0-36-21-26Z" fill={GOLD} stroke="#c98f1e" stroke-width="1.5" />
          <path d="M-18-32Q0-42 18-32" fill="none" stroke={RED} stroke-width="5" /><circle cy="-52" r="6" fill={RED} /><circle cx="-13" cy="-48" r="4" fill={GREEN} /><circle cx="13" cy="-48" r="4" fill={GREEN} />
          {[-62, -36, 36, 62].map((r) => <g transform={`rotate(${r} 0 -34) translate(0 -72)`}><g transform="scale(.36)"><Frangipani /></g></g>)}
          <circle cx="-17" cy="-15" r="4.5" fill={GOLD} /><circle cx="17" cy="-15" r="4.5" fill={GOLD} />
          <path d="M-11-23Q-6-27-2-23M11-23Q6-27 2-23" fill="none" stroke="#241815" stroke-width="1.8" stroke-linecap="round" />
          <ellipse cx="-6" cy="-18" rx="4" ry="2.7" fill="#fff" /><ellipse cx="6" cy="-18" rx="4" ry="2.7" fill="#fff" />
          <g class="glance"><circle cx="-6" cy="-18" r="2.1" fill="#241815" /><circle cx="6" cy="-18" r="2.1" fill="#241815" /></g>
          <circle cy="-26" r="1.7" fill="#fff" /><path d="M-4-9Q0-6 4-9Q0-10.5-4-9Z" fill={RED} />
        </g>
      </g>
    </g>
  );
}

/** Barong Ket, the shaggy guardian: gold crown, red mask and a jaw that claps. Feet at 0,0. */
function Barong() {
  const tuft = (x: number, y: number, r: number, fill: string) => <path d="M-13 0C-15 20-8 34 0 46C8 34 15 20 13 0Z" fill={fill} transform={`translate(${x} ${y}) rotate(${r})`} />;
  return (
    <g class="barong">
      {[-46, 46].map((x) => <><path d={`M${x - 13} 0V-34H${x + 13}V0Z`} fill={RED} /><path d={`M${x - 13}-10H${x + 13}M${x - 13}-22H${x + 13}`} stroke={GOLD} stroke-width="4" /><path d={`M${x - 16} 0H${x + 16}`} stroke={SKIN} stroke-width="8" stroke-linecap="round" /></>)}
      <ellipse cy="-84" rx="86" ry="58" fill="#efe6d4" />
      {range(9).map((i) => tuft(-80 + i * 20, -70 + (i % 2) * 8, (4 - i) * 5, i % 2 ? "#fffaf0" : "#e2d5bd"))}
      {range(8).map((i) => tuft(-70 + i * 20, -98, (3.5 - i) * 6, i % 2 ? "#f6eddc" : "#fffdf8"))}
      <Both>
        <path d="M40-92C64-86 88-98 96-122C86-116 80-118 80-126C94-130 100-146 94-162C88-150 80-148 74-154C82-166 80-182 68-190C66-176 58-172 50-176L30-130Z" fill={GOLD} stroke="#c98f1e" stroke-width="2" />
        <path d="M52-108C66-108 78-114 84-122M54-128C66-130 78-138 84-148M50-146C58-150 66-160 68-172" fill="none" stroke={RED} stroke-width="4" stroke-linecap="round" />
      </Both>
      <path d="M-52-138C-52-172-32-178-26-196L-14-186L0-216L14-186L26-196C32-178 52-172 52-138Z" fill={GOLD} stroke="#c98f1e" stroke-width="2" />
      <circle cy="-172" r="10" fill="#bfe6ee" stroke={RED} stroke-width="4" /><circle cx="-26" cy="-158" r="6" fill="#bfe6ee" stroke={RED} stroke-width="3" /><circle cx="26" cy="-158" r="6" fill="#bfe6ee" stroke={RED} stroke-width="3" />
      <g class="barong-jaw"><path d="M-34-84C-34-58-18-50 0-50S34-58 34-84Z" fill="#8f1f1c" /><path d="M-26-78H26V-70H-26Z" fill="#fff" /><path d="M-19-78V-70M-11-78V-70M-3-78V-70M5-78V-70M13-78V-70M21-78V-70" stroke="#8f1f1c" stroke-width="1.5" /><path d="M-20-56C-16-36-8-26 0-14C8-26 16-36 20-56Q0-46-20-56Z" fill="#241815" /><At x={0} y={-36} s={0.45}><Frangipani /></At></g>
      <path d="M-46-140C-54-112-46-88-36-82H36C46-88 54-112 46-140Q0-154-46-140Z" fill={RED} stroke="#8f1f1c" stroke-width="2" />
      <path d="M-34-90H34V-81H-34Z" fill="#fff" /><path d="M-26-90V-81M-17-90V-81M-8-90V-81M1-90V-81M10-90V-81M19-90V-81M27-90V-81" stroke="#8f1f1c" stroke-width="1.5" />
      <path d="M-33-88C-42-92-42-104-36-108C-35-98-31-94-27-90ZM33-88C42-92 42-104 36-108C35-98 31-94 27-90Z" fill="#fff" />
      <path d="M-14-100C-14-112-6-114 0-114S14-112 14-100Q0-92-14-100Z" fill="#8f1f1c" /><path d="M-12-94Q0-88 12-94" stroke="#241815" stroke-width="4" fill="none" />
      <path d="M-42-132Q-24-146-6-128M42-132Q24-146 6-128" fill="none" stroke="#241815" stroke-width="6" stroke-linecap="round" />
      <circle cx="-22" cy="-118" r="12" fill="#fff" stroke={GOLD} stroke-width="3" /><circle cx="22" cy="-118" r="12" fill="#fff" stroke={GOLD} stroke-width="3" />
      <g class="glance"><circle cx="-22" cy="-118" r="5.5" fill="#241815" /><circle cx="22" cy="-118" r="5.5" fill="#241815" /></g>
    </g>
  );
}

export function Coconut({ lean }: { lean: number }) {
  return (
    <>
      <path d={`M-6 0Q${lean * 0.2} -120 ${lean} -210`} fill="none" stroke="#8a6547" stroke-width="10" stroke-linecap="round" />
      <At x={lean} y={-210}>
        <g class="palm">
          {[-160, -125, -90, -55, -20, 15, 165].map((r, i) => <path d="M0 0C24-22 62-22 92 8C66-2 34 0 0 6Z" fill={i % 2 ? PALM : "#46935f"} transform={`rotate(${r + 20})`} />)}
          <circle cx="-7" cy="6" r="7" fill="#c98f3e" /><circle cx="7" cy="8" r="7" fill="#b57c30" />
        </g>
      </At>
    </>
  );
}

/** A bent bamboo pole with its woven pendant, planted at 0,0. */
function Penjor({ step }: { step: number }) {
  return (
    <g class={`penjor step-${step}`}>
      <path d="M0 0C-4-150 0-270 34-322C54-352 84-346 92-310" fill="none" stroke="#e9c46a" stroke-width="6" stroke-linecap="round" />
      {range(13).map((i) => <At x={-2 + i} y={-34 - i * 21} r={i % 2 ? 58 : -58} s={0.78}><Leaf fill={[YOUNG, "#fff4cf", "#8fae5a"][i % 3] ?? YOUNG} /></At>)}
      <path d="M-14-96H12L8-54L-1-42L-10-54Z" fill={GOLD} /><path d="M-9-90H7L4-60L-1-52L-6-60Z" fill={RED} />
      <At x={92} y={-312}>
        <g class="sampian">
          <path d="M0 0V30" stroke="#e9c46a" stroke-width="3" />
          <path d="M0 24L13 46L0 88L-13 46Z" fill="#f7e3a8" />
          <path d="M-13 46L-22 74M13 46L22 74M0 88V108" stroke={YOUNG} stroke-width="4" stroke-linecap="round" />
          <circle cy="50" r="6" fill="#c8453a" />
        </g>
      </At>
    </g>
  );
}

/** The canopy of a ceremonial umbrella; it opens from the pole at 0,0. */
function Canopy({ fill, trim }: { fill: string; trim: string }) {
  return (
        <g class="tedung">
          <path d="M-58 0C-50-26-20-40 0-46C20-40 50-26 58 0Z" fill={fill} />
          <path d="M-20 0C-18-20-8-38 0-46C8-38 18-20 20 0Z" fill="#ffffff" opacity=".28" />
          <path d="M-58 0H58V16H-58Z" fill={trim} />
          <path d="M-58 5H58" stroke={GOLD} stroke-width="2.5" />
          {range(9).map((i) => <path d={`M${-56 + i * 14} 15V27`} stroke={GOLD} stroke-width="3.5" stroke-linecap="round" />)}
          <path d="M-7-44H7L4-50C10-56 6-64 0-72C-6-64-10-56-4-50Z" fill={GOLD} />
    </g>
  );
}

const Tedung = ({ height, ...colors }: { fill: string; trim: string; height: number }) => (
  <>
    <path d={`M0 0V${-height - 40}`} stroke="#7a4a22" stroke-width="5" stroke-linecap="round" />
    <At x={0} y={-height}><Canopy {...colors} /></At>
  </>
);

/** A palm-leaf tray of flowers on a shrine wrapped in poleng, with incense. */
function Offering() {
  return (
    <>
      <path d="M-24 0L-19-44H19L24 0Z" fill={CLAY} />
      <Poleng x={-20} y={-40} width={40} rows={3} size={8} />
      <path d="M-30-44H30L24-54H-24Z" fill={STONE} />
      <path d="M-26-54L-32-66H32L26-54Z" fill="#8fae5a" />
      {[-18, -6, 6, 18].map((x, i) => <circle cx={x} cy="-68" r="7" fill={["#e4475b", CREAM, GOLD, "#a35bb0"][i]} />)}
      <path d="M12-70L18-104" stroke="#7a4a22" stroke-width="2" />
      <circle cx="18" cy="-105" r="2.2" fill="#ff7a3c" />
      <path class="smoke" pathLength="1" d="M18-108Q4-132 18-156T18-204T20-250" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" opacity=".7" />
    </>
  );
}

/** Days merry enough for the Barong. He guards against ill luck, so he stays away from weddings and other faiths' holidays. */
const MERRY: readonly string[] = ["birthday", "graduation", "congratulations", "new_year", "baby_shower", "housewarming"];
const COUPLES: readonly string[] = ["wedding", "anniversary", "engagement", "valentine"];

/** Who receives the guest: the Barong, or two dancers with bowls of flowers for a couple and fans on any other day. */
export const baliProps = (occasion: string): Child =>
  MERRY.includes(occasion) ? (
    <><At x={0} y={486} s={1.12}><Barong /></At><Both><At x={172} y={486} s={0.86}><Dancer holds="fan" /></At></Both></>
  ) : (
    <Both>
      <At x={92} y={488} s={1.12}><Dancer holds={!occasion || COUPLES.includes(occasion) ? "bowl" : "fan"} /></At>
      {(!occasion || COUPLES.includes(occasion)) && <At x={166} y={490}><Offering /></At>}
    </Both>
  );

/** A rice terrace: the pale edge of its dike, then the young rice. */
const Terrace = ({ y, height, step, fill }: { y: number; height: number; step: number; fill: string }) => <><Ridge y={y - 5} height={height} step={step} fill="#dbe39a" /><Ridge y={y} height={height} step={step} fill={fill} /></>;

/** Bali: a carved split gate opens on Mount Agung at sunrise, above rice terraces, palms and meru shrines. */
export const bali: Sheet[] = [
  { depth: 0, art: <g class="surya"><circle cy="196" r="168" fill="#ffd98a" /><circle cy="196" r="126" fill="#fff0b8" /></g> },
  { depth: 1, art: <><path d="M-520 440L-70 172Q-34 152-14 164Q8 176 38 158Q58 152 88 178L520 440Z" fill="#b87a96" /><path d="M-70 172Q-34 152-14 164Q8 176 38 158Q58 152 88 178L120 198Q90 190 74 206Q50 190 26 208Q0 192-22 208Q-50 192-100 190Z" fill="#d8a9b4" /><Both>{range(3).map((i) => <At x={330 + i * 330} y={420} s={1.25}><Meru roofs={i % 2 ? 5 : 7} /></At>)}</Both></> },
  {
    depth: 2,
    art: (
      <>
        <Terrace y={356} height={40} step={620} fill="#a3c063" /><Terrace y={380} height={34} step={520} fill="#86ad58" />
        <Both>{range(5).map((i) => <At x={262 + i * 190} y={420} s={i % 2 ? 0.95 : 1.15}><Coconut lean={i % 2 ? -34 : 30} /></At>)}</Both>
        <Terrace y={404} height={30} step={440} fill="#6b9c50" /><Terrace y={428} height={26} step={360} fill="#4b8449" />
        <Both>{range(4).map((i) => <At x={216 + i * 300} y={446} s={1.12}><Penjor step={i} /></At>)}</Both>
      </>
    ),
  },
  { depth: 3, art: <Both><g class="gate-half"><At x={36} y={444} s={0.98}><HalfGate /></At></g></Both> },
  {
    depth: 4,
    art: (
      <>
        <Ground y={440} fill="#7a3226" /><path d="M-1200 446H1200" stroke={SHADE} stroke-width="5" /><path d="M-40 440H40L104 700H-104Z" fill={PARAS} /><path d="M-46 456H46M-52 476H52M-58 498H58" stroke={SHADE} stroke-width="3" />
        <Both>{range(4).map((i) => <At x={248 + i * 250} y={478}><Tedung fill={i % 2 ? CREAM : GOLD} trim={i % 2 ? GOLD : CREAM} height={i % 2 ? 190 : 168} /><At x={56} y={4} s={0.92}><Guardian /></At></At>)}</Both>
      </>
    ),
  },
  {
    depth: 5,
    art: (
      <Both>
        {range(10).map((i) => (
          <At x={192 + i * 84} y={504 - (i % 3) * 8}>
            <At x={0} y={6} r={-110} s={1.1}><Leaf fill={PALM} /></At>
            <At x={0} y={6} r={105} s={1.1}><Leaf fill="#3f8f6b" /></At>
            <Kamboja x={0} y={0} s={i % 2 ? 1.1 : 1.4} step={i} />
          </At>
        ))}
      </Both>
    ),
  },
];

/** Prada cloth hung over the top of a cover: gold leaf on red, with poleng and woven pendants. */
export const baliValance = (
  <svg viewBox="-1200 0 2400 84" preserveAspectRatio="xMidYMin slice">
    <rect x="-1200" width="2400" height="34" fill={RED} />
    {range(61).map((i) => <At x={(i - 30) * 40} y={17} s={0.36}><Both><Scroll fill={GOLD} line="#c98f1e" /></Both><circle cy="6" r="9" fill={CREAM} /></At>)}
    <path d="M-1200 2H1200M-1200 34H1200" stroke={GOLD} stroke-width="4" />
    <Poleng x={-1200} y={36} width={2400} rows={2} size={8} />
    {range(41).map((i) => <At x={(i - 20) * 60} y={52}><g class={`sampian step-${i % 8}`}><path d="M-16 0H16L9 18L0 30L-9 18Z" fill={i % 2 ? GREEN : GOLD} /><circle cy="9" r="4.5" fill={i % 2 ? GOLD : RED} /></g></At>)}
  </svg>
);

/** A frangipani between two carved, gilded wings. */
const heading = (
  <svg viewBox="-130 0 260 56" class="h-14">
    <Both>
      {([[14, 48, 0.92], [44, 48, 0.74], [68, 48, 0.58], [88, 48, 0.44]] as const).map(([x, y, s], i) => <At x={x} y={y}><g class={`wing-piece step-${i}`}><g transform={`scale(${s})`}><Scroll fill={i % 2 ? "#c98f1e" : "#e2ab36"} line="#8f5a12" /></g></g></At>)}
      <path class="janur" pathLength="1" d="M10 51H112Q122 51 120 43" fill="none" stroke="#c98f1e" stroke-width="3" stroke-linecap="round" />
    </Both>
    <Kamboja x={0} y={30} s={1.2} />
  </svg>
);

const seal = (
  <svg viewBox="-24 -24 48 48">
    <g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
      {range(5).map((i) => <path d="M0 0C-10-4-11-17-2-19.5C7-20 11-8 0 0Z" transform={`rotate(${i * 72})`} />)}
    </g>
  </svg>
);

/** Poleng cloth with a gold hem and palm-leaf pendants. */
const band = (
  <svg viewBox="-1200 0 2400 78" preserveAspectRatio="xMidYMin slice" class="h-19 w-full">
    <Poleng x={-1200} y={0} width={2400} rows={2} size={20} />
    <path d="M-1200 43H1200" stroke={GOLD} stroke-width="6" />
    {range(41).map((i) => <At x={(i - 20) * 60} y={46}><g class={`sampian step-${i % 8}`}><path d="M-13 0H13L0 28Z" fill={i % 2 ? "#c8453a" : YOUNG} /><circle cy="9" r="3.5" fill={i % 2 ? GOLD : PALM} /></g></At>)}
  </svg>
);

/** A meru shrine with its foot at 0,0: always an odd number of thatched roofs. */
function Meru({ roofs }: { roofs: number }) {
  return (
    <>
      <path d="M-44 0L-38-20H38L44 0Z" fill={CLAY} />
      <rect x="-26" y="-50" width="52" height="30" fill={BRICK} />
      <rect x="-8" y="-46" width="16" height="26" fill={GOLD} />
      {range(roofs).map((i) => {
        const w = 52 - i * 5;
        return <At x={0} y={-50 - i * 19}><rect x={-w * 0.4} y="-19" width={w * 0.8} height="19" fill={BRICK} /><path d={`M${-w} 0Q${-w * 0.6} -6 ${-w * 0.45} -14H${w * 0.45}Q${w * 0.6} -6 ${w} 0L${w - 4} 5H${4 - w}Z`} fill="#3a2a28" /></At>;
      })}
      <path d={`M0 ${-46 - roofs * 19}V${-66 - roofs * 19}`} stroke={GOLD} stroke-width="4" stroke-linecap="round" />
    </>
  );
}

/** The lake temple at dusk. */
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <circle cx="96" cy="112" r="56" fill="#ffd98a" />
    <path d="M-1200 144L-420 130Q-300 60-250 74Q-190 60-90 144H140Q260 84 330 100Q420 112 1200 144Z" fill="#c99bab" />
    <rect x="-1200" y="142" width="2400" height="60" fill="#e9a27f" />
    {range(4).map((i) => <path class={`ripple step-${i * 2}`} d="M-1200 0q15-5 30 0t30 0h90q15-5 30 0t30 0h120q15-5 30 0t30 0h160q15-5 30 0t30 0h100q15-5 30 0t30 0h130q15-5 30 0t30 0h170q15-5 30 0t30 0h110q15-5 30 0t30 0h150q15-5 30 0t30 0h120q15-5 30 0t30 0h160q15-5 30 0t30 0h100" transform={`translate(${i * 47} ${152 + i * 10})`} fill="none" stroke="#fff0d8" stroke-width="2" opacity=".8" />)}
    <path d="M-120 152Q-90 140-40 141H70Q120 141 140 152Z" fill={PALM} />
    <At x={-22} y={144} s={0.76}><Meru roofs={5} /></At>
    <At x={66} y={144} s={0.6}><Meru roofs={3} /></At>
    <g transform="translate(-150 166) scale(.8)"><g class="jukung"><path d="M-40-4Q0 12 44-8Q24 10-24 8Z" fill={CREAM} stroke="#c8453a" stroke-width="2" /><path d="M0 2L4-62L36-8Z" fill="#d8392f" /><path d="M-28 12H30" stroke={INK} stroke-width="2" /></g></g>
    <Both><ellipse cx="232" cy="180" rx="56" ry="9" fill={PALM} /><At x={232} y={180} s={0.62}><Dancer holds="bowl" /></At></Both>
    <Both>{range(3).map((i) => <Kamboja x={308 + i * 52} y={178 - (i % 2) * 6} s={i % 2 ? 0.8 : 1.05} step={i} />)}</Both>
  </svg>
);

/** The photo stands in a carved gateway, under a gilded crown. */
const gate = {
  name: "bali-gate",
  box: "0 0 300 400",
  over: (
    <>
      <g transform="translate(150 0)">
        <Both>
          <rect x="93" y="104" width="40" height="264" fill={BRICK} /><path d={range(32).map((i) => `M93 ${112 + i * 8}h40`).join("")} stroke={CLAY} stroke-width="1.3" opacity=".6" />
          <rect x="93" y="104" width="9" height="264" fill={PARAS} /><rect x="125" y="104" width="9" height="264" fill={PARAS} />
          {[142, 236, 326].map((y) => <At x={113.5} y={y}><Carving width={24} height={46} /></At>)}
          {[132, 218, 304].map((y) => <At x={131} y={y + 24} s={0.72}><Scroll /></At>)}
          <path d="M84 398V384H88V370H142V384H148V398Z" fill={PARAS} /><path d="M86 384H146" stroke={SHADE} stroke-width="3" />
          <At x={96} y={88} s={1.25}><Scroll /></At><At x={64} y={62} s={1.1}><Scroll /></At><At x={34} y={38} s={0.95}><Scroll fill={GOLD} line="#c98f1e" /></At>
        </Both>
        <path d="M-142 88H142L136 106H-136Z" fill={PARAS} /><path d="M-138 97H138" stroke={SHADE} stroke-width="4" stroke-dasharray="6 5" />
        <path d="M-104 64H104V88H-104Z" fill={BRICK} /><path d="M-108 60H108V68H-108Z" fill={PARAS} />
        <path d="M-68 38H68V60H-68Z" fill="#c0603f" /><path d="M-72 34H72V42H-72Z" fill={PARAS} />
        <path d="M-32 34C-32 10-12 6 0-24C12 6 32 10 32 34Z" fill={GOLD} stroke="#c98f1e" stroke-width="2" /><circle cy="20" r="8" fill={RED} />
      </g>
      <Poleng x={60} y={376} width={180} rows={2} size={12} />
      <Kamboja x={150} y={77} s={1.05} step={1} />
      {[[30, 382, 1.1], [62, 392, 0.8], [270, 382, 1.1], [238, 392, 0.8]].map(([x = 0, y = 0, s = 1], i) => <Kamboja x={x} y={y} s={s} step={i + 2} />)}
    </>
  ),
};

/** Set in a round offering tray of folded palm leaf. */
const canang = {
  name: "bali-canang",
  box: "-150 -150 300 300",
  art: (
    <>
      {range(24).map((i) => <path d="M-19-104L0-148L19-104Z" fill={i % 2 ? YOUNG : "#8fae5a"} transform={`rotate(${i * 15})`} />)}
      <circle r="116" fill={CLAY} /><circle r="110" fill={GOLD} />
    </>
  ),
  over: <>{range(8).map((i) => <g transform={`rotate(${i * 45 + 22.5}) translate(0 -112)`}><Kamboja x={0} y={0} s={i % 2 ? 0.72 : 1.05} step={i} /></g>)}</>,
};

/** Honoured with an umbrella held over it. */
const umbrella = {
  name: "bali-tedung",
  box: "0 0 300 460",
  art: <><path d="M150 40V150" stroke="#7a4a22" stroke-width="7" /><rect x="22" y="112" width="256" height="340" fill={CLAY} /><rect x="29" y="119" width="242" height="326" fill={GOLD} /></>,
  over: <><g transform="translate(150 93) scale(2.3)"><Canopy fill={GOLD} trim={CREAM} /></g><Kamboja x={28} y={444} s={1.3} step={3} /><Kamboja x={64} y={452} s={0.9} step={4} /><Kamboja x={272} y={444} s={1.3} step={5} /></>,
};

/** Bordered with poleng cloth. */
const cloth = {
  name: "bali-poleng",
  box: "0 0 300 300",
  art: <><Poleng x={0} y={0} width={300} rows={20} size={15} /><rect x="27" y="27" width="246" height="246" fill={GOLD} /></>,
  over: <><Kamboja x={272} y={262} s={1.9} step={2} /><Kamboja x={232} y={284} s={1.2} step={3} /><Kamboja x={284} y={218} s={1.1} step={4} /></>,
};

/** A bale: thatched roof on four carved posts. */
const bale = {
  name: "bali-bale",
  box: "0 0 300 230",
  art: (
    <>
      <rect x="24" y="66" width="252" height="146" fill={INK} />
      <path d="M150 0L292 62Q298 70 288 74H12Q2 70 8 62Z" fill="#a88350" />
      {range(15).map((i) => <path d={`M${150 + (i - 7) * 5} 12L${150 + (i - 7) * 19} 72`} stroke="#8a6638" stroke-width="2.5" />)}
      <path d="M134 6L150-10L166 6Z" fill={CLAY} />
      {[24, 264].map((x) => <><rect x={x} y="74" width="12" height="138" fill={BRICK} /><path d={`M${x - 3} 82h18M${x - 3} 204h18`} stroke={GOLD} stroke-width="5" /></>)}
      <rect x="6" y="210" width="288" height="18" fill={CLAY} /><path d="M6 210H294" stroke={STONE} stroke-width="4" />
    </>
  ),
  over: <><Kamboja x={24} y={212} s={1.1} step={2} /><Kamboja x={276} y={212} s={1.1} step={3} /></>,
};

/** Inside of the Balinese gate, as src/views/scenes/body.tsx asks of every theme. */
export const BALI_BODY = { heading, seal, band, ending, frames: { arch: gate, circle: canang, portrait: umbrella, polaroid: cloth, wide: bale } };
