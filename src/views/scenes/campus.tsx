import type { Child } from "hono/jsx";
import { At, Both, Ground, range, Ridge, type Sheet } from "./kit";

const NAVY = "#27457f";
const INK = "#22304f";
const SKY = "#5a86c4";
const HAZE = "#bcd5ea";
const GOLD = "#f3b83f";
const AMBER = "#c98a1f";
const RED = "#c8443f";
const BRICK = "#b9583f";
const DARK_BRICK = "#8f3f2e";
const TEAL = "#2f8f83";
const PAPER = "#fffaf0";
const PAGE = "#efe3cc";
const LINE = "#d3c3a4";
const LEAF = "#5d9a70";
const LIGHT_LEAF = "#7fbb8d";
const WOOD = "#8a6547";
const SKIN = "#e2ab80";
const TAN = "#c98d62";
const BATIK = "#7a4a2a";
const BLUSH = "#d9796a";
const COVERS = [NAVY, RED, GOLD, TEAL, SKY, "#7c5aa6"] as const;
const cover = (i: number): string => COVERS[i % COVERS.length] ?? NAVY;

/** The square cap; its tassel swings. */
export const MortarBoard = ({ fill = INK, top = "#31446e", tassel = GOLD }: { fill?: string; top?: string; tassel?: string }) => (
  <>
    <path d="M-20-2V14Q0 26 20 14V-2Z" fill={fill} />
    <path d="M0-18L42 0L0 18L-42 0Z" fill={top} />
    <circle r="3" fill={tassel} />
    <path d="M0 0L30 6" stroke={tassel} stroke-width="3" />
    <g transform="translate(30 6)"><g class="jumbai-toga"><path d="M0 0V18" stroke={tassel} stroke-width="3" /><path d="M-4 16H4L7 34H-7Z" fill={tassel} /></g></g>
  </>
);
/** A small open book, 84 wide like the cap. */
const OpenBook = ({ fill = NAVY, page = PAPER, line = LINE }: { fill?: string; page?: string; line?: string }) => <><path d="M-42-14L-44 20Q-20 12 0 24Q20 12 44 20L42-14L0-4Z" fill={fill} /><path d="M0-8C-12-20-28-20-38-16V12C-26 9-10 10 0 18C10 10 26 9 38 12V-16C28-20 12-20 0-8Z" fill={page} /><path d="M0-8V18M-31-9Q-18-12-8-4M-31-1Q-18-4-8 4M31-9Q18-12 8-4M31-1Q18-4 8 4" fill="none" stroke={line} stroke-width="2" /></>;
/** The cap on graduation cards, a book on every other one; src/campus.css picks which. */
export const Emblem = () => <><g class="lambang-toga"><MortarBoard top={NAVY} /></g><g class="lambang-buku" display="none"><OpenBook /></g></>;
/** A tied diploma, 60 wide. */
const Diploma = () => <><rect x="-30" y="-8" width="60" height="16" rx="3" fill={PAPER} stroke={LINE} stroke-width="1.5" /><ellipse cx="30" rx="4" ry="8" fill={PAGE} stroke={LINE} stroke-width="1.5" /><path d="M-5-9H5V9H-5Z" fill={RED} /><path d="M0 4L-9 20L-2 17L0 22L3 17L10 20Z" fill={RED} /></>;
/** One laurel branch; grows from 0,0 to the right and up. */
const Laurel = ({ fill = GOLD, leaves = 6 }: { fill?: string; leaves?: number }) => (
  <>{range(leaves).map((i) => { const a = (i + 0.6) * 0.27; const x = (64 * Math.sin(a)).toFixed(1); const y = (64 * Math.cos(a) - 64).toFixed(1); return <g transform={`translate(${x} ${y}) rotate(${(-a * 57.3).toFixed(0)})`}><g class={`daun-salam step-${i + 1}`}><path d="M0 0C2-12 14-16 24-13C20-4 11 2 0 0Z" fill={fill} /><path d="M0 0C6 9 17 10 25 5C18-2 8-4 0 0Z" fill={fill} opacity=".8" /></g></g>; })}</>
);

/** A book lying flat: 0,0 is the middle of its lower edge. */
const Lying = ({ w, h = 20, fill }: { w: number; h?: number; fill: string }) => <><rect x={-w / 2} y={-h} width={w} height={h} rx="4" fill={fill} /><path d={`M${w / 2 + 1} ${-h + 4}H${-w / 2 + 16}Q${-w / 2 + 9} ${-h / 2} ${-w / 2 + 16} -4H${w / 2 + 1}Z`} fill={PAPER} /><path d={`M${-w / 2 + 16} ${-h / 2}H${w / 2}`} stroke={LINE} stroke-width="1.5" /></>;
const Stack = ({ seed, count = 4 }: { seed: number; count?: number }) => <>{range(count).map((i) => <At x={((i * 7 + seed * 5) % 15) - 7} y={-i * 20}><Lying w={104 - ((i * 13 + seed * 9) % 30)} fill={cover(i + seed)} /></At>)}</>;
/** A book that stands like a building, with lit windows in its cover. */
const Block = ({ w, h, seed }: { w: number; h: number; seed: number }) => (
  <>
    <rect x={w - 4} y={-h + 7} width="16" height={h - 7} fill={PAPER} /><path d={`M${w + 2} ${-h + 7}V0M${w + 7} ${-h + 7}V0`} stroke={LINE} stroke-width="1.2" />
    <rect y={-h} width={w} height={h} rx="5" fill={cover(seed)} /><path d={`M12 ${-h}V0`} stroke={INK} stroke-width="3" opacity=".25" />
    <path d={`M22 ${-h + 18}H${w - 10}M22 ${-h + 25}H${w - 26}`} stroke={PAPER} stroke-width="4" opacity=".85" />
    {range(Math.floor((h - 50) / 34)).map((r) => range(Math.floor((w - 22) / 24)).map((c) => <path d={`M${24 + c * 24} ${-h + 66 + r * 34}v-14q7-9 14 0v14z`} fill={(r * 3 + c + seed) % 4 ? PAPER : "#ffe08a"} opacity=".9" />))}
  </>
);
const Tree = ({ tall = false }: { tall?: boolean }) => <><path d={tall ? "M-5 0V-86H5V0Z" : "M-6 0V-54H6V0Z"} fill={WOOD} /><g class="pohon-kampus">{tall ? <><ellipse cy="-112" rx="30" ry="58" fill={LEAF} /><ellipse cx="-8" cy="-122" rx="15" ry="38" fill={LIGHT_LEAF} /></> : <><circle cy="-82" r="38" fill={LEAF} /><circle cx="-25" cy="-62" r="22" fill={LEAF} /><circle cx="26" cy="-64" r="24" fill={LEAF} /><circle cx="-8" cy="-90" r="22" fill={LIGHT_LEAF} /></>}</g></>;
const Cloud = () => <path d="M-46 0A17 17 0 0 1-32-26A24 24 0 0 1 12-32A19 19 0 0 1 40-16A10 10 0 0 1 42 0Z" fill={PAPER} opacity=".92" />;
const Pencil = ({ fill = GOLD }: { fill?: string }) => <><path d="M-9 0V-84H9V0Z" fill={fill} /><path d="M-3 0V-84H3V0Z" fill={PAPER} opacity=".35" /><path d="M-9-84L0-108L9-84Z" fill="#f3d3a8" /><path d="M-3.4-99L0-108L3.4-99Z" fill={INK} /></>;

/** The university hall under its wide tiled roofs; stands on y = 0, 236 high. */
const Hall = () => (
  <>
    <Both>
      <rect x="96" y="-104" width="96" height="104" fill={PAGE} />
      <path d="M84-104L104-134H186L206-104Z" fill={BRICK} /><path d="M84-104H206" stroke={DARK_BRICK} stroke-width="5" />
      {range(3).map((i) => <path d={`M${110 + i * 28}-20V-68q8-13 16 0V-20Z`} fill={SKY} stroke={PAPER} stroke-width="3" />)}
      <rect x="96" y="-10" width="100" height="10" fill={LINE} />
    </Both>
    <rect x="-100" y="-122" width="200" height="122" fill={PAPER} />
    <path d="M-124-120L-82-160H82L124-120Z" fill={BRICK} /><path d="M-124-120H124" stroke={DARK_BRICK} stroke-width="6" stroke-linecap="round" />
    <rect x="-56" y="-184" width="112" height="26" fill={PAGE} />
    <path d="M-78-182L-40-222H40L78-182Z" fill={BRICK} /><path d="M-78-182H78" stroke={DARK_BRICK} stroke-width="6" stroke-linecap="round" />
    {range(9).map((i) => <path d={`M${-80 + i * 20}-158L${-112 + i * 28}-124`} stroke={DARK_BRICK} stroke-width="1.6" opacity=".55" />)}
    <path d="M0-222V-246" stroke={AMBER} stroke-width="4" /><circle cy="-246" r="5" fill={GOLD} />
    <circle cy="-140" r="17" fill={PAPER} stroke={GOLD} stroke-width="4" /><path class="jam-kampus" d="M0 0V-11" transform="translate(0 -140)" stroke={INK} stroke-width="2.6" stroke-linecap="round" /><path d="M0-140H8" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
    <path d="M-28 0V-62C-28-98 28-98 28-62V0Z" fill={INK} /><path d="M-20 0V-60C-20-86 20-86 20-60V0Z" fill="#ffe08a" opacity=".85" /><path d="M0 0V-82" stroke={INK} stroke-width="3" />
    {[-86, -52, 52, 86].map((x) => <><rect x={x - 9} y="-116" width="18" height="116" fill={PAGE} /><path d={`M${x - 3}-108V-6M${x + 4}-108V-6`} stroke={LINE} stroke-width="2" /><rect x={x - 13} y="-118" width="26" height="8" fill={GOLD} /><rect x={x - 13} y="-8" width="26" height="8" fill={LINE} /></>)}
  </>
);

/** The open book the hall stands in: pages first, leaves that turn over them while it opens. */
const PAGES = "M0 442C52 422 168 424 246 438L276 494C196 476 62 476 0 498Z";
const Book = () => (
  <>
    <path d="M-262 442L-296 506C-200 490-60 492 0 510C60 492 200 490 296 506L262 442Z" fill={NAVY} />
    <path d={PAGES} fill={PAPER} /><path d="M20 484C82 468 190 468 262 482M20 474C82 459 188 460 257 473" fill="none" stroke={LINE} stroke-width="1.6" />
    <g class="buka-buku"><g transform="scale(-1 1)"><path d={PAGES} fill={PAPER} /><path d="M20 484C82 468 190 468 262 482M20 474C82 459 188 460 257 473" fill="none" stroke={LINE} stroke-width="1.6" /></g></g>
    <path d="M0 442V498" stroke={LINE} stroke-width="3" />
    {range(3).map((i) => <g visibility="hidden" class={`balik-halaman step-${i * 2 + 1}`}><path d={PAGES} fill={i % 2 ? PAGE : PAPER} stroke={LINE} stroke-width="1.5" /></g>)}
  </>
);

export const campus: Sheet[] = [
  { depth: 0, art: <><circle cx="-128" cy="196" r="34" fill="#ffe08a" />{range(13).map((i) => <At x={-1860 + i * 310} y={150 + (i % 3) * 42} s={1 - (i % 2) * 0.3}><g class={`awan-kampus step-${(i % 6) + 1}`}><Cloud /></g></At>)}<Ridge y={356} height={64} step={760} fill="#c3dcf2" /></> },
  { depth: 1, art: <><Both>{range(17).map((i) => <At x={214 + i * 104} y={440}><g class={`berdiri-buku step-${(i % 6) + 1}`}><Block w={66 + ((i * 17) % 22)} h={124 + ((i * 53) % 96)} seed={i} /></g></At>)}</Both></> },
  { depth: 2, art: <><Ground y={432} fill="#8cc08f" /><Ridge y={446} height={10} step={280} fill="#7db483" /><Both>{range(14).map((i) => <At x={232 + i * 128} y={462 + (i % 2) * 8} s={i % 2 ? 0.8 : 1}><g class={`berdiri-buku step-${(i % 6) + 2}`}><Tree tall={i % 3 === 1} /></g></At>)}</Both></> },
  { depth: 3, art: <><Book /><g transform="translate(0 448)"><g class="gedung-pop"><At x={0} y={0} s={0.98}><Hall /></At></g></g></> },
  { depth: 5, art: <Both>{range(11).map((i) => <At x={330 + i * 158} y={512}>{i % 3 === 1 ? <><At x={-12} y={4} r={-12} s={0.62}><Pencil /></At><At x={10} y={4} r={9} s={0.72}><Pencil fill={RED} /></At></> : <At x={0} y={0} s={0.8}><Stack seed={i} count={3 + (i % 2)} /></At>}</At>)}</Both> },
];

const Face = ({ skin = SKIN }: { skin?: string }) => <><circle cy="-98" r="14" fill={skin} /><circle cx="-5" cy="-99" r="1.8" fill={INK} /><circle cx="5" cy="-99" r="1.8" fill={INK} /><path d="M-5-92Q0-87 5-92" fill="none" stroke={INK} stroke-width="1.8" stroke-linecap="round" /><circle cx="-9" cy="-94" r="2.4" fill={BLUSH} opacity=".6" /><circle cx="9" cy="-94" r="2.4" fill={BLUSH} opacity=".6" /></>;
const Skirt = ({ fill = BATIK }: { fill?: string }) => <><path d="M-17-30H17L14-3H-14Z" fill={fill} /><path d="M-13-22l6 6l6-6l6 6l6-6M-12-11l6 6l6-6l6 6l6-6" fill="none" stroke={GOLD} stroke-width="1.8" /><path d="M-12-3h10v3H-14ZM2-3h10l2 3H2Z" fill={INK} /></>;

type GraduateProps = { hair: "veil" | "bun" | "short"; sash: string; skin?: string; step?: number; holds?: Child };
/** A graduate in a gown over batik, 116 high; one arm waves the cap goodbye. */
const Graduate = ({ hair, sash, skin = SKIN, step = 0, holds }: GraduateProps) => (
  <g class={`loncat-wisuda step-${step}`}>
    <Skirt fill={hair === "short" ? INK : BATIK} />
    <g class="lambai-wisuda"><path d="M8-80L30-110L42-102L24-62Z" fill={INK} /><circle cx="38" cy="-110" r="5.5" fill={skin} /></g>
    <path d="M-15-84C-26-72-30-34-32-16Q0-8 32-16C30-34 26-72 15-84Z" fill={INK} /><path d="M0-82V-13" stroke="#3a4c7a" stroke-width="2.5" />
    <path d="M-12-84L0-50L12-84L7-86L0-66L-7-86Z" fill={sash} /><path d="M-3-54H3V-30L0-24L-3-30Z" fill={sash} /><circle cy="-46" r="5" fill={GOLD} stroke={PAPER} stroke-width="1.4" />
    <path d="M-12-80L-32-50L-18-38L-8-52Z" fill="#31446e" /><circle cx="-19" cy="-42" r="5" fill={skin} />{holds && <At x={-18} y={-44} r={-24} s={0.62}>{holds}</At>}
    {hair === "veil" && <path d="M-18-100C-19-122 19-122 18-100C19-84 17-74 0-68C-17-74-19-84-18-100Z" fill={sash} />}
    {hair === "bun" && <><circle cx="0" cy="-116" r="8" fill="#2a1d18" /><path d="M-16-94C-18-118 18-118 16-94L12-104H-12Z" fill="#2a1d18" /></>}
    <Face skin={skin} />
    {hair !== "veil" && <path d="M-15-98C-16-117 16-117 15-98Q8-106 0-106T-15-98Z" fill="#2a1d18" />}
    {hair === "veil" && <path d="M-14-103Q0-115 14-103Q8-109 0-109T-14-103Z" fill={sash} />}
  </g>
);
const Bouquet = () => <><path d="M-10 0L0 30L10 0Z" fill={PAPER} stroke={LINE} stroke-width="1.5" /><circle cx="-9" cy="-4" r="9" fill={RED} /><circle cx="8" cy="-5" r="9" fill={GOLD} /><circle cy="-13" r="9" fill={BLUSH} /><circle cy="-13" r="3" fill={PAPER} /><circle cx="-9" cy="-4" r="3" fill={PAPER} /><circle cx="8" cy="-5" r="3" fill={PAPER} /></>;

/** Pages of a book folded into a heart; 150 wide around 0,0. */
const PaperHeart = () => <>{range(4).map((i) => <Both><g transform={`scale(${1 - i * 0.2})`}><g class={`hati-buku step-${i + 1}`}><path d="M0 66C44 34 80 0 74-34C68-66 18-72 0-32Z" fill={i === 0 ? RED : i % 2 ? PAPER : PAGE} stroke={i === 0 ? DARK_BRICK : LINE} stroke-width="1.6" /></g></g></Both>)}</>;
const Bride = () => (
  <>
    <Skirt /><path d="M-15-84C-24-70-20-54-18-46L-24-26Q0-18 24-26L18-46C20-54 24-70 15-84Q0-76-15-84Z" fill={PAPER} stroke={LINE} stroke-width="1.4" />
    {[-60, -48, -36].map((y) => <circle cy={y} r="1.8" fill={GOLD} />)}<path d="M-14-80L-28-52L-17-44L-8-58Z" fill={PAPER} stroke={LINE} stroke-width="1.4" />
    <circle cx="0" cy="-114" r="10" fill="#2a1d18" />{[-10, -4, 4, 10].map((x) => <circle cx={x} cy={-118 + Math.abs(x) * 0.5} r="3.6" fill={PAPER} stroke={LINE} stroke-width=".8" />)}
    <Face /><path d="M-15-97C-16-117 16-117 15-97Q8-108 0-108T-15-97Z" fill="#2a1d18" />
    <path d="M14-80L22-54L4-46L0-56Z" fill={PAPER} stroke={LINE} stroke-width="1.4" /><At x={2} y={-54} s={0.7}><Bouquet /></At>
  </>
);
const Groom = () => (
  <>
    <path d="M-14-36H14L13-2H2L0-26L-2-2H-13Z" fill={INK} /><path d="M-15-3H-1V0H-17ZM1-3H15L17 0H1Z" fill="#1a1a22" />
    <path d="M-15-84C-22-76-20-46-18-32H18C20-46 22-76 15-84Z" fill={NAVY} /><path d="M-7-86L0-60L7-86Z" fill={PAPER} /><path d="M-2.6-82H2.6L3-66L0-60L-3-66Z" fill={GOLD} /><circle cx="11" cy="-72" r="3.4" fill={RED} />
    <path d="M-14-81L-27-50L-19-44L-9-60Z" fill="#1f3a6d" /><circle cx="-22" cy="-44" r="4.6" fill={TAN} /><path d="M14-81L28-52L20-46L9-60Z" fill="#1f3a6d" /><circle cx="24" cy="-46" r="4.6" fill={TAN} />
    <Face skin={TAN} /><path d="M-15-98C-17-119 17-119 15-98Q10-108-2-107T-15-98Z" fill="#2a1d18" />
  </>
);

/** A child, 84 high, in a paper hat. */
const Kid = ({ shirt, step = 0 }: { shirt: string; step?: number }) => (
  <g class={`loncat-wisuda step-${step}`}><g transform="scale(.76)">
    <path d="M-12-34H12L11-3H2L0-22L-2-3H-11Z" fill={RED} /><path d="M-13-3H-1V0H-15ZM1-3H13L15 0H1Z" fill={INK} />
    <g class="lambai-wisuda"><path d="M9-78L28-106L36-100L20-64Z" fill={shirt} /><circle cx="33" cy="-106" r="5.4" fill={SKIN} /></g>
    <path d="M-14-84C-19-70-17-46-16-32H16C17-46 19-70 14-84Z" fill={PAPER} stroke={LINE} stroke-width="1.4" /><path d="M-3-84H3L4-58L0-52L-4-58Z" fill={shirt} />
    <path d="M-13-80L-26-52L-18-46L-8-60Z" fill={PAPER} stroke={LINE} stroke-width="1.4" /><circle cx="-22" cy="-47" r="4.8" fill={SKIN} />
    <Face /><path d="M-15-98C-16-114 16-114 15-98Q0-108-15-98Z" fill="#2a1d18" /><path d="M-22-106L0-134L22-106Q0-112-22-106Z" fill={PAPER} stroke={LINE} stroke-width="1.5" /><path d="M-9-113H9M-6-119H6" stroke={HAZE} stroke-width="2" />
  </g></g>
);
/** A pencil that has become a rocket; its flame sits at 0,0. */
const Rocket = () => (
  <g class="roket-pensil">
    <g class="api-roket"><path d="M-15-6Q-18 22 0 40Q18 22 15-6Z" fill={RED} /><path d="M-9-6Q-10 14 0 25Q10 14 9-6Z" fill={GOLD} /></g>
    <path d="M-20-44L-44-8L-20-14ZM20-44L44-8L20-14Z" fill={RED} /><path d="M-20-6V-118H20V-6Z" fill={GOLD} /><path d="M-7-6V-118H7V-6Z" fill="#ffd36f" /><rect x="-21" y="-22" width="42" height="16" fill={HAZE} /><path d="M-21-17H21M-21-11H21" stroke={SKY} stroke-width="2" />
    <path d="M-20-118L0-166L20-118Q10-126 0-118Q-10-126-20-118Z" fill="#f3d3a8" /><path d="M-6-151L0-166L6-151Z" fill={INK} />
    <circle cy="-78" r="15" fill={PAPER} /><circle cy="-78" r="11" fill={SKY} /><path d="M-6-82Q-2-88 4-86" fill="none" stroke={PAPER} stroke-width="2.4" stroke-linecap="round" />
  </g>
);
const PaperPlane = () => <><path d="M-40-4L44-26L-8 14Z" fill={PAPER} stroke={LINE} stroke-width="1.4" /><path d="M-8 14L44-26L-2 30Z" fill={HAZE} /><path d="M-40-4L44-26L-18 6L-20 22Z" fill="#e4eef7" stroke={LINE} stroke-width="1.2" /></>;
/** A girl reading cross-legged, 78 high, with a cat beside her. */
const Reader = () => (
  <>
    <path d="M-34-6C-36-22 36-22 34-6Q0 8-34-6Z" fill={NAVY} /><path d="M-15-52C-22-40-20-22-18-14H18C20-22 22-40 15-52Z" fill={RED} />
    <g transform="translate(0 34)"><path d="M-18-100C-19-122 19-122 18-100C20-84 16-78 0-78S-20-84-18-100Z" fill={GOLD} /><Face /><path d="M-14-103Q0-115 14-103Q8-109 0-109T-14-103Z" fill={GOLD} /></g>
    <path d="M-15-46L-28-26L-12-18M15-46L28-26L12-18" fill="none" stroke={RED} stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M0-14L-27-22V-38L0-30L27-38V-22Z" fill={TEAL} /><path d="M0-30L-23-38V-41L0-34L23-41V-38Z" fill={PAPER} /><circle cx="-24" cy="-22" r="4.6" fill={SKIN} /><circle cx="24" cy="-22" r="4.6" fill={SKIN} />
  </>
);
const Cat = () => <><path class="ekor-kucing" d="M18-4C36-4 38-22 30-30" fill="none" stroke="#e08a3c" stroke-width="6" stroke-linecap="round" /><path d="M-16 0C-20-26 16-30 20 0Z" fill="#e08a3c" /><circle cx="-10" cy="-28" r="12" fill="#e08a3c" /><path d="M-21-32L-20-46L-11-39ZM-1-33L0-46L-9-39Z" fill="#e08a3c" /><path d="M-16-29q2 3 4 0M-8-29q2 3 4 0" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" /><circle cx="-10" cy="-24" r="1.6" fill={RED} /><path d="M-2-14q8 2 8 12M6-16q8 4 8 14" fill="none" stroke={PAPER} stroke-width="2.4" /></>;

const COUPLES = ["wedding", "anniversary", "engagement", "valentine"];
const GRADUATES = ["graduation", "congratulations"];
const MERRY = ["birthday", "birthday_card", "new_year", "gathering", "baby_shower", "housewarming"];

/** Who stands on the pages of the book. */
export function campusProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return (
    <><g transform="translate(0 404)"><PaperHeart /></g><g class="tokoh-kampus"><At x={-25} y={482} s={1.04}><Groom /></At><At x={25} y={482}><Bride /></At></g></>
  );
  if (GRADUATES.includes(occasion)) return (
    <>
      <g class="tokoh-kampus">
        <At x={-96} y={474} s={0.94}><Graduate hair="short" sash={RED} skin={TAN} step={1} holds={<Diploma />} /></At><At x={96} y={474} s={0.94}><Graduate hair="bun" sash={TEAL} step={2} holds={<Diploma />} /></At><At x={0} y={486} s={1.12}><Graduate hair="veil" sash={GOLD} step={3} holds={<Bouquet />} /></At>
      </g>
      {[[-62, 322, -16, 0.62], [44, 300, 12, 0.72], [138, 326, 20, 0.6], [-142, 306, -8, 0.5]].map(([x = 0, y = 0, r = 0, s = 1], i) => <g transform={`translate(${x} ${y})`}><g class={`toga-lempar step-${i + 1}`}><g transform={`rotate(${r}) scale(${s})`}><MortarBoard /></g></g></g>)}
    </>
  );
  if (MERRY.includes(occasion)) return (
    <><g transform="translate(0 446)"><Rocket /></g><g class="tokoh-kampus"><At x={-92} y={482}><Kid shirt={TEAL} step={1} /></At><At x={90} y={484} s={1.06}><Kid shirt={RED} step={3} /></At></g><g transform="translate(0 210)"><g class="pesawat-kertas"><At x={118} y={10} s={0.8}><PaperPlane /></At></g></g></>
  );
  return <g class="tokoh-kampus"><At x={96} y={472} s={1.45}><Tree /></At><At x={0} y={488} s={1.35}><Reader /></At><At x={-86} y={486} s={1.05}><Cat /></At></g>;
}

/** Velvet swags with golden tassels, as on the stage of a graduation. */
export const campusValance = (
  <svg viewBox="-1200 0 2400 110" preserveAspectRatio="xMidYMin slice">
    {range(25).map((i) => <g transform={`translate(${(i - 12) * 100} 0)`}><g class={`tirai-wisuda step-${(i % 4) + 1}`}><path d="M-52 0H52V16C38 74-38 74-52 16Z" fill={i % 2 ? NAVY : "#21396b"} /><path d="M-34 0C-32 22-22 42-12 52M34 0C32 22 22 42 12 52M0 0V58" fill="none" stroke={INK} stroke-width="3" opacity=".4" /><path d="M-52 16C-38 74 38 74 52 16" fill="none" stroke={GOLD} stroke-width="6" /></g></g>)}
    <rect x="-1200" width="2400" height="9" fill={AMBER} />
    {range(26).map((i) => <g transform={`translate(${(i - 12.5) * 100} 14)`}><g class="jumbai-toga"><path d="M0-8V22" stroke={GOLD} stroke-width="4" /><circle cy="24" r="7" fill={AMBER} /><path d="M-7 28H7L11 62H-11Z" fill={GOLD} /><path d="M-4 32L-6 60M0 32V60M4 32L6 60" stroke={AMBER} stroke-width="1.8" /></g></g>)}
  </svg>
);

const spines = range(62).map((i) => { const w = 27 + ((i * 11) % 10); return { x: -1200 + i * 39.4, w, h: 36 + ((i * 7) % 12), fill: cover(i + Math.floor(i / 4)) }; });

const Ribbon = () => <><path d="M-12 0L-20 40L-8 32L0 44V0ZM12 0L20 40L8 32L0 44V0Z" fill={RED} /><g transform="scale(1)">{range(12).map((i) => <circle cx={(Math.cos((i * Math.PI) / 6) * 17).toFixed(1)} cy={(Math.sin((i * Math.PI) / 6) * 17).toFixed(1)} r="6" fill={GOLD} />)}<circle r="17" fill={GOLD} /><circle r="12" fill="none" stroke={AMBER} stroke-width="2" /><path d="M0-9L2.6-3L9-3L4 1.4L6 8L0 4L-6 8L-4 1.4L-9-3L-2.6-3Z" fill={PAPER} /></g></>;

/** The photo wears the cap. */
const cap = { name: "kampus-toga", box: "0 0 300 380", art: <><path d="M44 104H256V346Q150 372 44 346Z" fill={NAVY} /><path d="M54 104H246V338Q150 362 54 338Z" fill="none" stroke={GOLD} stroke-width="3" /><g transform="translate(40 352)"><g transform="rotate(-14) scale(1.5)"><Laurel /></g></g><g transform="translate(260 352) scale(-1 1)"><g transform="rotate(-14) scale(1.5)"><Laurel /></g></g></>, over: <><g class="lambang-toga"><g transform="translate(150 74) scale(2.7)"><MortarBoard /></g></g><g class="lambang-buku" display="none"><g transform="translate(150 78) scale(2.1)"><OpenBook /></g></g><At x={150} y={336} s={0.9}><Ribbon /></At></> };
const diploma = { name: "kampus-ijazah", box: "0 0 300 380", art: <><rect x="14" y="14" width="272" height="352" rx="4" fill={PAPER} stroke={LINE} stroke-width="2" /><rect x="26" y="26" width="248" height="328" fill="none" stroke={NAVY} stroke-width="8" /><rect x="26" y="26" width="248" height="328" fill="none" stroke={GOLD} stroke-width="8" stroke-dasharray="5 9" /><rect x="37" y="37" width="226" height="306" fill="none" stroke={GOLD} stroke-width="2.5" />{[[30, 30], [270, 30], [30, 350], [270, 350]].map(([x = 0, y = 0]) => <><circle cx={x} cy={y} r="17" fill={NAVY} /><circle cx={x} cy={y} r="11" fill="none" stroke={GOLD} stroke-width="2.5" /><path d={`M${x} ${y - 7}l2 5h5l-4 3l2 5l-5-3l-5 3l2-5l-4-3h5z`} fill={GOLD} /></>)}</>, over: <><path d="M66 316H128M66 328H110" stroke={NAVY} stroke-width="3" stroke-linecap="round" /><At x={226} y={318} s={1.05}><Ribbon /></At></> };
const wreath = { name: "kampus-laurel", box: "-150 -150 300 300", art: <><circle r="112" fill={NAVY} /><circle r="105" fill="none" stroke={GOLD} stroke-width="3" /><Both>{range(11).map((i) => <g transform={`rotate(${172 - i * 15.4}) translate(0 -118)`}><g class={`daun-salam step-${(i % 7) + 1}`}><path d="M0 0C-16-8-20-24-13-36C0-28 5-14 0 0Z" fill={i % 2 ? LEAF : LIGHT_LEAF} transform="rotate(36)" /><path d="M0 0C-14 2-26-6-29-18C-16-20-4-12 0 0Z" fill={LEAF} transform="rotate(96)" />{i % 3 === 1 && <circle cx="6" cy="-8" r="4.5" fill={GOLD} />}</g></g>)}</Both></>, over: <At x={0} y={114} s={1.1}><Ribbon /></At> };
const notebook = { name: "kampus-catatan", box: "0 0 300 300", art: <><g transform="rotate(-3 150 150)"><rect x="24" y="22" width="256" height="262" rx="8" fill={RED} /><rect x="32" y="16" width="246" height="258" rx="5" fill={PAPER} stroke={LINE} stroke-width="1.5" />{range(9).map((i) => <path d={`M34 ${48 + i * 26}H276`} stroke={HAZE} stroke-width="2" />)}<path d="M58 18V272" stroke={RED} stroke-width="2" opacity=".6" />{range(9).map((i) => <><circle cx="42" cy={36 + i * 27} r="5" fill={INK} /><path d={`M42 ${36 + i * 27}C20 ${26 + i * 27} 12 ${42 + i * 27} 30 ${44 + i * 27}`} fill="none" stroke="#8b98a8" stroke-width="4" stroke-linecap="round" /></>)}</g></>, over: <><g transform="translate(242 60) rotate(38)"><rect x="-34" y="-11" width="68" height="22" fill={GOLD} opacity=".85" /></g><g transform="translate(90 240) rotate(36)"><rect x="-34" y="-11" width="68" height="22" fill={SKY} opacity=".85" /></g><At x={272} y={292} r={-28} s={1.15}><Pencil /></At></> };
const board = { name: "kampus-papan", box: "0 0 300 230", art: <><rect x="8" y="22" width="284" height="180" rx="5" fill={WOOD} /><rect x="17" y="31" width="266" height="162" fill="#2c5148" /><path d="M8 26H292" stroke="#a88060" stroke-width="5" stroke-linecap="round" /></>, over: <><rect x="2" y="196" width="296" height="13" rx="4" fill="#a88060" /><rect x="204" y="190" width="34" height="7" rx="3" fill={PAPER} /><rect x="246" y="190" width="22" height="7" rx="3" fill={GOLD} /><At x={34} y={196} s={0.52}><Stack seed={1} count={2} /></At><At x={36} y={166} s={0.62}><Emblem /></At></> };

export const CAMPUS_BODY = {
  heading: (
    <svg viewBox="-130 0 260 62" class="h-14"><Both><path class="tangkai-salam" pathLength="1" d="M14 52C54 52 84 36 104 12" fill="none" stroke={AMBER} stroke-width="2.6" stroke-linecap="round" />{[[34, 50, -8], [54, 45, -20], [73, 36, -34], [90, 23, -48]].map(([x = 0, y = 0, r = 0], i) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(.72)`}><g class={`daun-salam step-${i + 1}`}><path d="M0 0C2-12 14-16 24-13C20-4 11 2 0 0Z" fill={GOLD} /><path d="M0 0C6 9 17 10 25 5C18-2 8-4 0 0Z" fill={AMBER} /></g></g>)}</Both><g transform="translate(0 26)"><g class="toga-tiba"><g transform="scale(.92)"><Emblem /></g></g></g></svg>
  ),
  seal: <svg viewBox="-48 -34 96 80"><g class="lambang-toga"><MortarBoard fill="currentColor" top="currentColor" tassel="currentColor" /></g><g class="lambang-buku" display="none"><path d="M-3-4C-14-16-30-17-42-12V20C-30 16-13 18-3 27ZM3-4C14-16 30-17 42-12V20C30 16 13 18 3 27Z" fill="currentColor" /></g></svg>,
  band: (
    <svg viewBox="-1200 0 2400 58" preserveAspectRatio="xMidYMid slice" class="h-14 w-full"><rect x="-1200" width="2400" height="58" fill="#4a3324" />{spines.map(({ x, w, h, fill }, i) => i % 13 === 6 ? <g transform={`translate(${x + 8} 52) rotate(-13)`}><rect y={-h} width={w - 6} height={h} rx="2" fill={fill} /><path d={`M0 ${-h + 9}H${w - 6}M0 -9H${w - 6}`} stroke={PAPER} stroke-width="2.5" /></g> : <><rect x={x} y={52 - h} width={w} height={h} rx="2" fill={fill} /><path d={`M${x} ${60 - h}H${x + w}M${x} 44H${x + w}`} stroke={i % 2 ? GOLD : PAPER} stroke-width="2.5" /><rect x={x + w / 2 - 5} y={66 - h} width="10" height={h - 28} rx="2" fill={PAPER} opacity=".75" /></>)}<rect x="-1200" y="51" width="2400" height="7" fill={WOOD} /><rect x="-1200" width="2400" height="4" fill={WOOD} /></svg>
  ),
  ending: (
    <svg viewBox="-450 0 900 200" preserveAspectRatio="xMidYMax slice" class="h-44 w-full md:aspect-[900/200] md:h-auto">
      {[-360, -196, 210, 372].map((x, i) => <At x={x} y={46 + (i % 2) * 24} s={0.62}><g class={`awan-kampus step-${i + 1}`}><Cloud /></g></At>)}<Ridge y={160} height={22} step={420} fill="#c3dcf2" />
      <Both>{range(5).map((i) => <At x={136 + i * 64} y={176}><g class={`berdiri-buku step-${i + 1}`}><g transform="scale(.56)"><Block w={70 + ((i * 17) % 20)} h={130 + ((i * 53) % 80)} seed={i + 1} /></g></g></At>)}</Both>
      <Ridge y={176} height={8} step={300} fill="#8cc08f" /><g transform="translate(0 178)"><g class="gedung-pop"><At x={0} y={0} s={0.58}><Hall /></At></g></g>
      <Both>{range(6).map((i) => <At x={140 + i * 58} y={186} s={i % 2 ? 0.42 : 0.52}><Tree tall={i % 2 === 1} /></At>)}</Both>
      <Ridge y={186} height={6} step={240} fill="#7db483" /><At x={-74} y={192} s={0.42}><Stack seed={2} count={3} /></At><At x={-76} y={161} s={0.42}><Emblem /></At><At x={76} y={193} s={0.62}><Cat /></At>
    </svg>
  ),
  frames: { arch: cap, portrait: diploma, circle: wreath, polaroid: notebook, wide: board },
};
