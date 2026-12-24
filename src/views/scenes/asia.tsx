import type { Child } from "hono/jsx";
import { At, Both, Flower, Ground, Leaf, Marigold, range, Ridge, type Sheet } from "./kit";

const sakura = <Flower petal="#f7a8bd" heart="#c93a5b" edge="#fde3ea" />;

function SakuraBranch() {
  return (
    <>
      <path d="M1500-420C900-190 480-20 214 22C290 26 322 42 340 68C340 40 380 26 470 10C900-70 1200-250 1500-340Z" fill="#6b3a3a" />
      {range(9).map((i) => <At x={480 + i * 84} y={-24 - i * 34 + (i % 2) * 40} s={1.4 + (i % 3) * 0.2} r={i * 40}>{sakura}</At>)}
      {[[214, 22, 1], [244, 6, 0.8], [262, 34, 1.15], [296, 8, 1], [318, 44, 0.9], [342, 66, 1.1], [338, -18, 1.2], [376, 18, 1.2], [404, -30, 1.1], [420, 30, 1.3]].map(([x = 0, y = 0, s = 1], i) => (
        <At x={x} y={y} s={s * 1.15} r={i * 31}>{sakura}</At>
      ))}
    </>
  );
}

/** Seigaiha: rows of overlapping wave scales. */
function Waves({ y, colors }: { y: number; colors: readonly [string, string] }) {
  return (
    <>
      {range(5).map((row) =>
        range(43).map((i) => {
          const x = (i - 21) * 84 + (row % 2) * 42;
          return (
            <>
              <circle cx={x} cy={y + row * 21} r="42" fill={colors[0]} />
              <circle cx={x} cy={y + row * 21} r="32" fill={colors[1]} />
              <circle cx={x} cy={y + row * 21} r="22" fill={colors[0]} />
              <circle cx={x} cy={y + row * 21} r="12" fill={colors[1]} />
            </>
          );
        }),
      )}
    </>
  );
}

/** Japan: Mount Fuji, a torii in the water and cherry branches. */
export const japan: Sheet[] = [
  { depth: 0, art: <circle cx="96" cy="140" r="78" fill="#e4475b" /> },
  { depth: 1, art: <><path d="M-430 440C-260 380-150 250-66 146Q-30 132 0 142Q30 130 66 146C150 250 260 380 430 440Z" fill="#5b7aa6" /><path d="M-66 146Q-30 132 0 142Q30 130 66 146L108 200L78 190L58 222L30 192L4 228L-26 194L-52 220L-76 190L-108 200Z" fill="#fff" /><Ridge y={420} height={40} step={380} fill="#8fb39a" /></> },
  {
    depth: 3,
    art: (
      <>
        <Both>
          <path d="M66 236H88L98 448H72Z" fill="#c9303f" />
          <rect x="66" y="424" width="38" height="24" fill="#2f2a33" />
        </Both>
        <path d="M-150 196C-80 214 80 214 150 196L156 220C90 234-90 234-156 220Z" fill="#c9303f" />
        <path d="M-158 184C-80 204 80 204 158 184L160 198C90 216-90 216-160 198Z" fill="#2f2a33" />
        <rect x="-122" y="266" width="244" height="18" fill="#c9303f" />
        <rect x="-13" y="222" width="26" height="46" fill="#e9b949" />
      </>
    ),
  },
  { depth: 4, art: <Waves y={468} colors={["#3d5a80", "#e8f0f8"]} /> },
  { depth: 5, art: <Both><g transform="translate(-34 96)"><SakuraBranch /></g></Both> },
];

/** Half of the joined 囍, built from bars so no font is needed. */
const HAPPINESS = ["M0 0H44V8H0Z", "M18-14H27V22H18Z", "M4 16H42V24H4Z", "M6 32H40V56H6ZM14 39V49H32V39Z", "M12 60H20L23 70H15ZM30 60H38L33 70H25Z", "M0 72H46V80H0Z", "M6 88H40V114H6ZM14 95V107H32V95Z"];

function DoubleHappiness({ fill }: { fill: string }) {
  return <Both>{HAPPINESS.map((d) => <path d={d} transform="translate(2 0)" fill={fill} fill-rule="evenodd" />)}</Both>;
}

function LuckyCloud({ fill, line }: { fill: string; line: string }) {
  return (
    <>
      <path d="M-86 30C-100 6-76-12-58-2C-54-34-10-40 0-14C14-34 52-28 50 0C74-8 96 10 84 30Z" fill={fill} />
      <path d="M-58 20C-66 6-46 0-42 12M-12 20C-24-4 12-18 16 4C18 16 2 18 2 8M44 20C38 6 58 2 60 14" fill="none" stroke={line} stroke-width="4" stroke-linecap="round" />
    </>
  );
}

function Pagoda() {
  const floors = [[78, 440], [64, 374], [50, 314], [36, 260]];
  return (
    <>
      {floors.map(([half = 0, y = 0]) => (
        <>
          <rect x={-half + 14} y={y - 48} width={half * 2 - 28} height="48" fill="#8f0f18" />
          {range(3).map((i) => <rect x={(i - 1) * (half * 0.5) - 6} y={y - 36} width="12" height="28" rx="6" fill="#f2c14e" />)}
          <path d={`M${-half - 20} ${y - 40}C${-half} ${y - 46} ${-half + 14} ${y - 58} ${-half + 22} ${y - 68}H${half - 22}C${half - 14} ${y - 58} ${half} ${y - 46} ${half + 20} ${y - 40}Z`} fill="#f2c14e" />
        </>
      ))}
      <path d="M-4 194L0 150L4 194Z" fill="#f2c14e" />
    </>
  );
}

function Peony({ petal, inner }: { petal: string; inner: string }) {
  return (
    <>
      <At x={0} y={8} r={-105} s={1}><Leaf fill="#1f6b4f" /></At>
      <At x={0} y={8} r={105} s={1}><Leaf fill="#2b8562" /></At>
      {range(8).map((i) => <circle cx="0" cy="-19" r="12" fill={petal} transform={`rotate(${i * 45})`} />)}
      {range(6).map((i) => <circle cx="0" cy="-10" r="9" fill={inner} transform={`rotate(${i * 60})`} />)}
      <circle r="7" fill="#f2c14e" />
    </>
  );
}

/** China: pagodas, lucky clouds and a full moon holding double happiness for couples, a peony for everyone else. */
const chinaWith = (sign: Child): Sheet[] => [
  { depth: 0, art: <><circle cx="0" cy="206" r="148" fill="#f2c14e" /><circle cx="0" cy="206" r="134" fill="#fbdc8a" /></> },
  { depth: 1, art: <>{sign}<Both><At x={330} y={150} s={1.2}><LuckyCloud fill="#dd4a3c" line="#f2c14e" /></At></Both></> },
  { depth: 2, art: <><Both><At x={238} y={4} s={1}><Pagoda /></At></Both><Ridge y={440} height={46} step={420} fill="#8f0f18" /></> },
  { depth: 3, art: <Both><At x={104} y={410} s={1.3}><LuckyCloud fill="#f2c14e" line="#c8202b" /></At><At x={330} y={430} s={1.5}><LuckyCloud fill="#f2c14e" line="#c8202b" /></At><At x={600} y={420} s={1.6}><LuckyCloud fill="#f2c14e" line="#c8202b" /></At></Both> },
  {
    depth: 5,
    art: (
      <>
        <Ground y={478} fill="#7a0c14" />
        {[[0, 474, 1.7], [-84, 488, 1.4], [84, 488, 1.4], [-172, 470, 1.7], [172, 470, 1.7], [-268, 486, 1.5], [268, 486, 1.5], [-370, 472, 1.8], [370, 472, 1.8]].map(([x = 0, y = 0, s = 1], i) => (
          <At x={x} y={y} s={s}><Peony petal={i % 2 ? "#fde8dd" : "#ff8fa3"} inner={i % 2 ? "#ffb7c2" : "#e4506c"} /></At>
        ))}
      </>
    ),
  },
];
export const china = chinaWith(<At x={0} y={206} s={3}><Peony petal="#e4506c" inner="#c8202b" /></At>);
export const chinaSign = chinaWith(<g transform="translate(0 116) scale(1.55)"><DoubleHappiness fill="#c8202b" /></g>);

function HanokRoof({ half, y, tile }: { half: number; y: number; tile: string }) {
  return (
    <>
      <path d={`M${-half - 34} ${y - 14}C${-half * 0.7} ${y + 6} ${half * 0.7} ${y + 6} ${half + 34} ${y - 14}C${half * 0.86} ${y - 34} ${half * 0.7} ${y - 60} ${half * 0.62} ${y - 82}C${half * 0.3} ${y - 72} ${-half * 0.3} ${y - 72} ${-half * 0.62} ${y - 82}C${-half * 0.7} ${y - 60} ${-half * 0.86} ${y - 34} ${-half - 34} ${y - 14}Z`} fill={tile} />
      {range(13).map((i) => {
        const t = (i - 6) / 6;
        return <path d={`M${t * half * 0.58} ${y - 74}L${t * half * 0.98} ${y - 4}`} stroke="#5d6f86" stroke-width="3" />;
      })}
      <path d={`M${-half * 0.66} ${y - 90}C${-half * 0.3} ${y - 74} ${half * 0.3} ${y - 74} ${half * 0.66} ${y - 90}L${half * 0.62} ${y - 76}C${half * 0.3} ${y - 64} ${-half * 0.3} ${y - 64} ${-half * 0.62} ${y - 76}Z`} fill="#232f42" />
    </>
  );
}

function Hanok() {
  return (
    <>
      <rect x="-150" y="290" width="300" height="120" fill="#fbf5e6" />
      {[-150, -78, -8, 62, 134].map((x) => <rect x={x} y="282" width="16" height="128" fill="#a5432f" />)}
      <rect x="-170" y="276" width="340" height="16" fill="#1f7a6d" />
      {range(12).map((i) => <circle cx={-154 + i * 28} cy="284" r="5" fill={i % 2 ? "#f3c34b" : "#e86a58"} />)}
      {[-134, -62, 8, 78].map((x) => (
        <>
          <rect x={x + 6} y="312" width="44" height="98" fill="#8a5a3a" />
          <path d={`M${x + 12} 318H${x + 44}V404H${x + 12}Z`} fill="#fdf9ee" />
          <path d={`M${x + 22} 318V404M${x + 34} 318V404M${x + 12} 340H${x + 44}M${x + 12} 362H${x + 44}M${x + 12} 384H${x + 44}`} stroke="#8a5a3a" stroke-width="2" />
        </>
      ))}
      <HanokRoof half={186} y={280} tile="#34445c" />
      <path d="M-196 410H196L212 440H-212Z" fill="#c9c3b6" />
      <path d="M-44 418H44V428H-44ZM-54 430H54V440H-54Z" fill="#e6e1d5" />
    </>
  );
}

function Pine() {
  return (
    <>
      <path d="M-8 0C0-60-26-90 6-150L16-146C-6-90 18-60 12 0Z" fill="#6b4630" />
      {[[8, -160, 1.2], [-34, -120, 0.9], [40, -108, 1], [0, -84, 0.8]].map(([x = 0, y = 0, s = 1]) => (
        <At x={x} y={y} s={s}><path d="M-54 12C-58-8-34-16-24-8C-18-28 18-28 24-8C36-16 58-8 54 12Z" fill="#2c6b5a" /></At>
      ))}
    </>
  );
}

/** Korea: a hanok under the full moon, with roses of Sharon. */
export const korea: Sheet[] = [
  { depth: 0, art: <circle cx="0" cy="126" r="112" fill="#fff6d8" /> },
  { depth: 1, art: <><Ridge y={300} height={130} step={620} fill="#9dbdd6" /><Ridge y={360} height={96} step={430} fill="#7ba3c0" /></> },
  { depth: 2, art: <><Both><At x={286} y={436} s={1.25}><Pine /></At><At x={440} y={440} s={1.6}><Pine /></At></Both></> },
  { depth: 3, art: <Hanok /> },
  {
    depth: 5,
    art: (
      <>
        <Ground y={440} fill="#5f9a7f" />
        <Ridge y={474} height={18} step={180} fill="#3d7a65" />
        <Both>
          {[[96, 470, 1.5], [150, 452, 1.2], [204, 478, 1.7], [280, 458, 1.4], [350, 480, 1.7], [450, 462, 1.6]].map(([x = 0, y = 0, s = 1], i) => (
            <At x={x} y={y} s={s} r={i * 25}>
              <At x={0} y={4} r={90} s={0.7}><Leaf fill="#2c6b5a" /></At>
              <Flower petal="#f6d3e2" heart="#c8315f" edge="#e39ab8" />
              <path d="M0 0L9-9" stroke="#f3c34b" stroke-width="3" stroke-linecap="round" />
            </At>
          ))}
        </Both>
      </>
    ),
  },
];

type WallProps = { half: number; top: number; width: number; fill: string; trim: string; children?: Child };

/** A Mughal palace front with a cusped opening; deeper sheets show through it. */
function CuspedWall({ half, top, width, fill, trim, children }: WallProps) {
  const x = (part: number) => part * half;
  const opening = `M${-half} 470V${top + 110}Q${x(-1)} ${top + 74} ${x(-0.72)} ${top + 76}Q${x(-0.7)} ${top + 40} ${x(-0.42)} ${top + 42}Q${x(-0.36)} ${top + 14} 0 ${top}Q${x(0.36)} ${top + 14} ${x(0.42)} ${top + 42}Q${x(0.7)} ${top + 40} ${x(0.72)} ${top + 76}Q${x(1)} ${top + 74} ${half} ${top + 110}V470`;
  return (
    <>
      <path d={`M${-width} ${top - 40}H${width}V470H${-width}Z${opening}Z`} fill={fill} fill-rule="evenodd" />
      <path d={`M${-width - 10} ${top - 46}H${width + 10}V${top - 34}H${-width - 10}Z`} fill={trim} />
      {range(Math.floor(width / 15) + 1).map((i) => <circle cx={-width + i * 30} cy={top - 48} r="9" fill={fill} />)}
      <path d={opening} fill="none" stroke={trim} stroke-width="7" />
      {children}
    </>
  );
}

/** Small domed pavilion on a palace roof. */
function Chhatri({ fill, trim }: { fill: string; trim: string }) {
  return (
    <>
      <path d="M-30 0V-34H-22V0ZM-4 0V-34H4V0ZM22 0V-34H30V0Z" fill={trim} />
      <path d="M-40-34H40L34-42H-34Z" fill={trim} />
      <path d="M-30-42C-38-72-12-82 0-100C12-82 38-72 30-42Z" fill={fill} />
      <path d="M-2-98V-116H2V-98Z" fill={trim} />
    </>
  );
}

function Elephant() {
  return (
    <>
      <path d="M-70 0V-60C-74-112-20-124 24-112C60-122 92-96 90-58C100-40 96-14 112-10C116-4 104 4 96-2C80-10 82-34 74-44C66-34 56-32 48-36V0H26V-34H-26V0H-48V-30Z" fill="#8d94b8" />
      <path d="M36-104C18-92 16-58 34-42C52-52 60-82 36-104Z" fill="#7078a3" />
      <circle cx="68" cy="-78" r="4" fill="#2a1f3d" />
      <path d="M78-46C92-44 104-52 108-62C108-46 96-34 80-36Z" fill="#fff6e0" />
      <path d="M-50-114H8L14-52H-54Z" fill="#c2185b" />
      <path d="M-54-60H15V-50H-55Z" fill="#f7b733" />
      <circle cx="-21" cy="-86" r="11" fill="#f7b733" />
      <path d="M52-116C66-120 80-110 84-96L58-92Z" fill="#f7b733" />
      <path d="M-68-70C-82-56-80-36-84-24" fill="none" stroke="#7078a3" stroke-width="5" stroke-linecap="round" />
      <path d="M-70-8H-48V0H-70ZM-48-8H-26V0H-48ZM26-8H48V0H26Z" fill="#f7b733" />
    </>
  );
}

function Garland({ from, to, drop, y }: { from: number; to: number; drop: number; y: number }) {
  const count = 9;
  return (
    <>
      {range(count).map((i) => {
        const t = i / (count - 1);
        return <At x={from + (to - from) * t} y={y + drop * 4 * t * (1 - t)} s={0.62}><Marigold outer={i % 2 ? "#ff8a1f" : "#ffc233"} inner={i % 2 ? "#ffb04d" : "#ffdc6b"} /></At>;
      })}
    </>
  );
}

/** India: palace arches one behind the other, elephants and marigold garlands. */
export const india: Sheet[] = [
  { depth: 0, art: <><circle cx="0" cy="250" r="100" fill="#ffd166" /><Ground y={440} fill="#e06a3b" /></> },
  {
    depth: 1,
    art: (
      <>
        <path d="M-50 440V330C-74 300-40 268 0 226C40 268 74 300 50 330V440Z" fill="#fff1da" />
        <path d="M-3 226V198H3V226Z" fill="#f7b733" />
        <Both><path d="M62 440V352C54 338 66 326 78 314C90 326 102 338 94 352V440Z" fill="#fff1da" /><rect x="112" y="300" width="14" height="140" fill="#fff1da" /><path d="M108 300C108 284 119 280 119 268C119 280 130 284 130 300Z" fill="#f7b733" /></Both>
        <path d="M-20 440V372C-20 354 0 350 0 342C0 350 20 354 20 372V440Z" fill="#c2185b" />
      </>
    ),
  },
  { depth: 2, art: <CuspedWall half={132} top={150} width={330} fill="#f28a5b" trim="#ffd166" /> },
  { depth: 3, art: <><CuspedWall half={166} top={112} width={280} fill="#7a1147" trim="#f7b733"><Both><At x={150} y={68} s={0.95}><Chhatri fill="#fff1da" trim="#f7b733" /></At><path d="M206 420V250C206 226 222 220 226 206C230 220 246 226 246 250V420Z" fill="#a3195b" stroke="#f7b733" stroke-width="4" /></Both></CuspedWall><Garland from={-166} to={0} drop={40} y={118} /><Garland from={0} to={166} drop={40} y={118} /></> },
  { depth: 4, art: <><Ground y={456} fill="#5a0c36" /><Both><At x={-122} y={466} s={1}><Elephant /></At></Both></> },
  {
    depth: 5,
    art: (
      <Both>
        {[[0, 482, 1.3], [46, 492, 1.1], [92, 484, 1.2], [220, 478, 1.5], [280, 490, 1.4], [350, 476, 1.7], [430, 490, 1.6]].map(([x = 0, y = 0, s = 1], i) => (
          <At x={x} y={y} s={s}><Marigold outer={i % 2 ? "#ffc233" : "#ff8a1f"} inner={i % 2 ? "#ffdc6b" : "#ffb04d"} /></At>
        ))}
      </Both>
    ),
  },
];

const STAR8 = "M0-10L2.9-7.1L7.1-7.1L7.1-2.9L10 0L7.1 2.9L7.1 7.1L2.9 7.1L0 10L-2.9 7.1L-7.1 7.1L-7.1 2.9L-10 0L-7.1-2.9L-7.1-7.1L-2.9-7.1Z";

/** A wall with an ogee arch cut out of it. */
function OgeeWall({ half, top, width, fill, trim, children }: WallProps) {
  const arch = `M${-half} 470V${top + 150}C${-half} ${top + 70} ${-half * 0.35} ${top + 62} 0 ${top}C${half * 0.35} ${top + 62} ${half} ${top + 70} ${half} ${top + 150}V470`;
  return (
    <>
      <path d={`M${-width} ${top - 16}H${width}V470H${-width}Z${arch}Z`} fill={fill} fill-rule="evenodd" />
      {range(Math.floor(width / 20)).map((i) => <path d={`M${-width + i * 40} ${top - 15}V${top - 30}L${-width + 20 + i * 40} ${top - 48}L${-width + 40 + i * 40} ${top - 30}V${top - 15}Z`} fill={fill} />)}
      <path d={arch} fill="none" stroke={trim} stroke-width="6" />
      {children}
    </>
  );
}

function Minaret() {
  return (
    <>
      <rect x="-11" y="-190" width="22" height="190" fill="#3f63a0" />
      <path d="M-18-150H18V-140H-18ZM-15-194H15V-186H-15Z" fill="#e0b354" />
      <path d="M-11-194C-11-212 0-216 0-234C0-216 11-212 11-194Z" fill="#e0b354" />
    </>
  );
}

/** Arab world: a mosque seen through ogee arches on a crescent night. */
export const arab: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <path d="M46 84A62 62 0 1 0 46 190A50 50 0 1 1 46 84Z" fill="#f6d98a" transform="translate(-10 14)" />
        {[[-96, 120, 0.8], [90, 96, 0.7], [104, 200, 0.5], [-80, 220, 0.5], [60, 250, 0.4], [-120, 60, 0.6]].map(([x = 0, y = 0, s = 1]) => <At x={x} y={y} s={s}><path d={STAR8} fill="#fff3cf" /></At>)}
      </>
    ),
  },
  {
    depth: 1,
    art: (
      <>
        <path d="M-74 460V352C-104 312-46 282 0 236C46 282 104 312 74 352V460Z" fill="#5b82c2" />
        <path d="M-78 350H78V362H-78Z" fill="#e0b354" />
        <path d="M-2 236V214H2V236Z" fill="#e0b354" />
        <Both><path d="M74 460V392C66 372 84 362 98 346C112 362 130 372 122 392V460Z" fill="#4a70b0" /><At x={142} y={460}><Minaret /></At></Both>
        <path d="M-20 460V404C-20 388 0 384 0 374C0 384 20 388 20 404V460Z" fill="#f6d98a" />
        <Both>{[40, 62].map((x) => <path d={`M${x - 7} 412V392C${x - 7} 384 ${x} 382 ${x} 378C${x} 382 ${x + 7} 384 ${x + 7} 392V412Z`} fill="#f6d98a" />)}</Both>
      </>
    ),
  },
  { depth: 2, art: <OgeeWall half={150} top={92} width={360} fill="#24487f" trim="#e0b354" /> },
  {
    depth: 4,
    art: (
      <OgeeWall half={188} top={48} width={300} fill="#1b3560" trim="#e0b354">
        <Both>
          {range(4).map((row) => (
            <At x={244} y={110 + row * 96} s={3}><path d={STAR8} fill="none" stroke="#3f63a0" stroke-width="1.4" /><path d={STAR8} fill="#e0b354" transform="scale(.38)" /></At>
          ))}
        </Both>
      </OgeeWall>
    ),
  },
  { depth: 5, art: <><Ground y={446} fill="#e0b354" /><Ground y={454} fill="#10203f" />{range(49).map((i) => <At x={(i - 24) * 60} y={478} s={1.5}><path d={STAR8} fill="#e0b354" /><circle r="3" fill="#10203f" /></At>)}</> },
];
