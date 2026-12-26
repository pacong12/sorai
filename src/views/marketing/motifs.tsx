import type { Child } from "hono/jsx";
import type { SiteMessages } from "../../i18n/site-messages";

export type OccasionKey = keyof SiteMessages["occasions"];
/** Palettes in src/themes.css that only color these drawings; they are not themes a page can have. */
type ArtPalette = "wedding" | "birthday" | "eid" | "festive" | "garden" | "midnight" | "blush";
type Look = { theme: ArtPalette; ground: string; art: () => Child };

// Flat drawings on a 240×160 stage. Colors are theme tokens, so each drawing follows its theme.
const range = (count: number) => Array.from({ length: count }, (_, index) => index);

type Move = "swing" | "sway" | "bob" | "beat" | "blink" | "turn" | "burst" | "flutter" | "hop" | "rock" | "toss" | "flicker" | "peek";
/** A piece that comes alive when the reader points at the drawing (src/styles.css). A wrapper of its own, because CSS would replace a transform on the piece itself. */
const Lively = ({ by, step = 0, children }: { by: Move; step?: number; children: Child }) => <g class={`lively lively-${by}${step ? ` lively-late-${step}` : ""}`}>{children}</g>;

function Flower({ x, y, r, petal, heart }: { x: number; y: number; r: number; petal: string; heart: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {range(5).map((i) => (
        <ellipse cx="0" cy={-r * 0.62} rx={r * 0.42} ry={r * 0.6} class={petal} transform={`rotate(${i * 72})`} />
      ))}
      <circle r={r * 0.28} class={heart} />
    </g>
  );
}

function Sprig({ x, y, angle, scale = 1, leaf }: { x: number; y: number; angle: number; scale?: number; leaf: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} class={leaf}>
      <rect x="-0.8" y="-78" width="1.6" height="78" />
      {range(6).map((i) => (
        <>
          <path d="M0 0C6-10 18-12 24-8C18 0 8 4 0 0Z" transform={`translate(0 ${-10 - i * 12})`} />
          <path d="M0 0C-6-10-18-12-24-8C-18 0-8 4 0 0Z" transform={`translate(0 ${-10 - i * 12})`} />
        </>
      ))}
      <path d="M0-74C7-82 5-94 0-100C-5-94-7-82 0-74Z" />
    </g>
  );
}

const STAR = "M0-10L2.6-3.2L10-3.1L4.2 1.4L6.2 8.4L0 4.3L-6.2 8.4L-4.2 1.4L-10-3.1L-2.6-3.2Z";
const HEART = "M0 9C-14-1-11-12-5-12C-2-12 0-9 0-7C0-9 2-12 5-12C11-12 14-1 0 9Z";

function Shape({ d, x, y, scale = 1, angle = 0, fill }: { d: string; x: number; y: number; scale?: number; angle?: number; fill: string }) {
  return <path d={d} class={fill} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} />;
}

const CONFETTI = [
  [22, 30, 20], [58, 18, 70], [96, 34, 130], [150, 20, 40], [188, 36, 100], [220, 22, 10],
  [16, 84, 60], [226, 80, 150], [34, 128, 30], [208, 130, 80],
] as const;

function Confetti({ fills }: { fills: readonly string[] }) {
  return (
    <>
      {CONFETTI.map(([x, y, angle], i) => (
        <Lively by="flutter" step={i % 8}><rect x="-5" y="-2" width="10" height="4" rx="1" class={fills[i % fills.length]} transform={`translate(${x} ${y}) rotate(${angle})`} /></Lively>
      ))}
    </>
  );
}

function Wedding() {
  return (
    <>
      <Sprig x={34} y={166} angle={-8} scale={1.25} leaf="fill-base-100/25" />
      <Sprig x={206} y={166} angle={8} scale={1.25} leaf="fill-base-100/25" />
      <Sprig x={104} y={136} angle={-72} scale={0.85} leaf="fill-secondary" />
      <Sprig x={136} y={136} angle={72} scale={0.85} leaf="fill-secondary" />
      <Lively by="turn"><Flower x={120} y={92} r={38} petal="fill-base-100" heart="fill-secondary" /></Lively>
      <Lively by="turn" step={2}><Flower x={76} y={116} r={24} petal="fill-accent" heart="fill-base-100" /></Lively>
      <Lively by="turn" step={4}><Flower x={164} y={116} r={24} petal="fill-accent" heart="fill-base-100" /></Lively>
    </>
  );
}

function Balloons() {
  const balloons = [
    [70, 66, "fill-secondary"], [120, 48, "fill-base-100"], [170, 66, "fill-accent"],
  ] as const;
  return (
    <>
      <Confetti fills={["fill-secondary", "fill-base-100", "fill-accent"]} />
      {balloons.map(([x, y, fill], i) => (
        <Lively by="bob" step={i * 3}>
          <path d={`M${x} ${y + 36}Q${x} 130 120 164`} fill="none" class="stroke-base-100" stroke-width="1.5" />
          <ellipse cx={x} cy={y} rx="27" ry="33" class={fill} />
          <path d={`M${x - 5} ${y + 39}L${x} ${y + 31}L${x + 5} ${y + 39}Z`} class={fill} />
        </Lively>
      ))}
    </>
  );
}

function Sheep() {
  const wool = [[92, 82], [112, 70], [136, 70], [154, 84], [148, 104], [124, 110], [98, 104], [122, 88]] as const;
  return (
    <>
      <path d="M0 160V136Q60 116 120 132T240 128V160Z" class="fill-primary" />
      <Lively by="hop">
      <rect x="100" y="112" width="8" height="28" rx="3" class="fill-base-content" />
      <rect x="140" y="112" width="8" height="28" rx="3" class="fill-base-content" />
      {wool.map(([cx, cy]) => <circle cx={cx} cy={cy} r="19" class="fill-base-100" />)}
      <ellipse cx="76" cy="84" rx="14" ry="18" class="fill-base-content" />
      <ellipse cx="92" cy="74" rx="10" ry="5" class="fill-base-content" transform="rotate(20 92 74)" />
      <circle cx="72" cy="80" r="2.2" class="fill-base-100" />
      </Lively>
      <Lively by="blink"><Shape d={STAR} x={196} y={38} scale={1.3} fill="fill-base-100" /></Lively>
      <Lively by="blink" step={4}><Shape d={STAR} x={38} y={34} scale={0.8} fill="fill-base-100" /></Lively>
    </>
  );
}

function Mosque() {
  return (
    <>
      <Lively by="beat"><circle cx="120" cy="92" r="68" class="fill-base-100/50" /></Lively>
      <path d="M74 112C70 78 104 70 120 44C136 70 170 78 166 112Z" class="fill-primary" />
      <rect x="66" y="110" width="108" height="50" class="fill-neutral" />
      <path d="M106 160V136Q106 122 120 116Q134 122 134 136V160Z" class="fill-secondary" />
      {[36, 192].map((x) => (
        <>
          <rect x={x} y="78" width="12" height="82" class="fill-neutral" />
          <path d={`M${x - 3} 78Q${x + 6} 66 ${x + 6} 54Q${x + 6} 66 ${x + 15} 78Z`} class="fill-primary" />
        </>
      ))}
      <Lively by="bob"><path d="M125 22A11 11 0 1 0 125 42A9 9 0 1 1 125 22Z" class="fill-primary" /></Lively>
    </>
  );
}

function Tumpeng() {
  return (
    <>
      <circle cx="120" cy="92" r="66" class="fill-base-100/15" />
      <ellipse cx="120" cy="134" rx="86" ry="16" class="fill-base-100" />
      <ellipse cx="120" cy="130" rx="74" ry="11" class="fill-primary" />
      <Lively by="rock">
      <path d="M120 26Q126 26 128 34L158 128Q120 140 82 128L112 34Q114 26 120 26Z" class="fill-secondary" />
      <path d="M120 14L129 42Q120 47 111 42Z" class="fill-primary" />
      </Lively>
      {[60, 180].map((x) => <ellipse cx={x} cy="126" rx="13" ry="9" class="fill-secondary" />)}
      {[76, 98, 142, 164].map((x) => <circle cx={x} cy="132" r="7" class="fill-base-100" />)}
    </>
  );
}

function Graduation() {
  return (
    <>
      <Confetti fills={["fill-primary", "fill-base-100"]} />
      <path d="M78 86V116Q120 140 162 116V86L120 104Z" class="fill-neutral" />
      <Lively by="toss">
      <path d="M120 40L200 74L120 108L40 74Z" class="fill-primary" />
      <path d="M120 74L186 84V116" fill="none" class="stroke-base-100" stroke-width="3" />
      <path d="M186 112L194 138H178Z" class="fill-base-100" />
      <circle cx="120" cy="74" r="4" class="fill-base-100" />
      </Lively>
    </>
  );
}

function Lights() {
  const bulbs = [[28, 47, 0], [66, 64, 1], [104, 70, 2], [142, 69, 0], [180, 60, 1], [216, 44, 2]] as const;
  const fills = ["fill-secondary", "fill-primary", "fill-accent"];
  return (
    <>
      <path d="M-4 24Q120 104 244 20" fill="none" class="stroke-base-100" stroke-width="2" />
      {bulbs.map(([x, y, tone], i) => (
        <>
          <rect x={x - 4} y={y - 4} width="8" height="9" rx="1.5" class="fill-base-100" />
          <Lively by="blink" step={i}><circle cx={x} cy={y + 15} r="12" class={fills[tone]} /></Lively>
        </>
      ))}
      {[70, 120, 170].map((x, i) => (
        <Lively by="bob" step={i * 2}>
          <circle cx={x} cy="118" r="13" class={fills[i]} />
          <path d={`M${x - 24} 164Q${x - 24} 134 ${x} 134T${x + 24} 164Z`} class={fills[i]} />
        </Lively>
      ))}
    </>
  );
}

function Hearts() {
  return (
    <>
      <Lively by="beat" step={0}><Shape d={HEART} x={96} y={88} scale={4.4} angle={-12} fill="fill-base-100" /></Lively>
      <Lively by="beat" step={1}><Shape d={HEART} x={150} y={96} scale={3.6} angle={14} fill="fill-secondary" /></Lively>
      <Lively by="beat" step={2}><Shape d={HEART} x={34} y={42} scale={1.2} angle={-20} fill="fill-base-100/60" /></Lively>
      <Lively by="beat" step={3}><Shape d={HEART} x={206} y={40} scale={1.4} angle={18} fill="fill-base-100/60" /></Lively>
      <Lively by="beat" step={4}><Shape d={HEART} x={214} y={126} scale={1} angle={-10} fill="fill-base-100/60" /></Lively>
      <Lively by="beat" step={5}><Shape d={HEART} x={28} y={120} scale={1.1} angle={12} fill="fill-base-100/60" /></Lively>
    </>
  );
}

function Ketupat() {
  const hanging = [[56, 70, 0.78], [120, 88, 1.1], [184, 62, 0.78]] as const;
  return (
    <>
      <path d="M204 104A22 22 0 1 0 204 144A18 18 0 1 1 204 104Z" class="fill-secondary" />
      <Lively by="blink"><Shape d={STAR} x={28} y={132} scale={0.9} fill="fill-secondary" /></Lively>
      {hanging.map(([x, y, scale], i) => (
        <Lively by="swing" step={i * 2}>
          <rect x={x - 0.75} y="-4" width="1.5" height={y - 30 * scale} class="fill-secondary" />
          <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <path d="M-3 30L-12 62L-4 56L0 66L4 56L12 62L3 30Z" class="fill-secondary" />
            <g transform="rotate(45)">
              {range(16).map((i) => (
                <rect x={-24 + (i % 4) * 12} y={-24 + Math.floor(i / 4) * 12} width="12" height="12" class={(i + Math.floor(i / 4)) % 2 ? "fill-secondary" : "fill-base-100"} />
              ))}
            </g>
          </g>
        </Lively>
      ))}
    </>
  );
}

function ChristmasTree() {
  const snow = [[24, 28], [60, 58], [40, 104], [196, 30], [218, 72], [186, 108], [84, 22], [160, 54]] as const;
  return (
    <>
      {snow.map(([x, y], i) => <Lively by="flutter" step={i % 8}><circle cx={x} cy={y} r={i % 2 ? 3 : 4.5} class="fill-base-100/60" /></Lively>)}
      <path d="M0 160V146Q120 124 240 146V160Z" class="fill-base-100" />
      <rect x="113" y="128" width="14" height="18" class="fill-neutral" />
      <path d="M120 28L148 68H136L160 100H146L172 132H68L94 100H80L104 68H92Z" class="fill-base-100" />
      {[[112, 62], [130, 84], [104, 96], [92, 122], [122, 116], [148, 122]].map(([cx, cy], i) => (
        <Lively by="blink" step={i}><circle cx={cx} cy={cy} r="5" class={i % 2 ? "fill-accent" : "fill-primary"} /></Lively>
      ))}
      <Lively by="turn"><Shape d={STAR} x={120} y={26} scale={1.3} fill="fill-secondary" /></Lively>
    </>
  );
}

function Lanterns() {
  const lanterns = [[56, 58, 0.8], [120, 76, 1.15], [184, 58, 0.8]] as const;
  return (
    <>
      <path d="M-6 164A30 30 0 0 1 48 146A26 26 0 0 1 92 164ZM150 164A26 26 0 0 1 194 148A30 30 0 0 1 246 164Z" class="fill-secondary/40" />
      {lanterns.map(([x, y, scale], i) => (
        <Lively by="swing" step={i * 2}>
          <rect x={x - 0.75} y="-4" width="1.5" height={y - 24 * scale} class="fill-secondary" />
          <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <ellipse rx="33" ry="26" class="fill-secondary" />
            <ellipse rx="20" ry="26" class="fill-primary" />
            <ellipse rx="17" ry="26" class="fill-secondary" />
            <ellipse rx="5" ry="26" class="fill-primary" />
            <ellipse rx="3" ry="26" class="fill-secondary" />
            <rect x="-14" y="-31" width="28" height="7" rx="2" class="fill-base-100" />
            <rect x="-14" y="24" width="28" height="7" rx="2" class="fill-base-100" />
            {[-8, 0, 8].map((dx) => <rect x={dx - 1} y="31" width="2" height="22" class="fill-base-100" />)}
          </g>
        </Lively>
      ))}
    </>
  );
}

function Fireworks() {
  const bursts = [[120, 70, 1.25, "fill-secondary"], [48, 54, 0.75, "fill-base-100"], [194, 50, 0.8, "fill-accent"], [186, 124, 0.5, "fill-secondary"], [54, 128, 0.5, "fill-accent"]] as const;
  return (
    <>
      {bursts.map(([x, y, scale, fill], i) => (
        <Lively by="burst" step={i}><g transform={`translate(${x} ${y}) scale(${scale})`} class={fill}>
          {range(12).map((i) => (
            <g transform={`rotate(${i * 30})`}>
              <path d="M0-12L2-34L0-40L-2-34Z" />
              {i % 2 === 0 && <circle cy="-48" r="2.4" />}
            </g>
          ))}
          <circle r="4" />
        </g></Lively>
      ))}
    </>
  );
}

function Bouquet() {
  return (
    <>
      <Sprig x={112} y={112} angle={-42} scale={0.85} leaf="fill-accent" />
      <Sprig x={128} y={112} angle={42} scale={0.85} leaf="fill-accent" />
      <Lively by="sway" step={0}><Flower x={92} y={62} r={27} petal="fill-primary" heart="fill-base-100" /></Lively>
      <Lively by="sway" step={2}><Flower x={148} y={62} r={27} petal="fill-base-100" heart="fill-primary" /></Lively>
      <Lively by="sway" step={4}><Flower x={120} y={42} r={27} petal="fill-primary" heart="fill-secondary" /></Lively>
      <path d="M78 84Q120 104 162 84L128 150H112Z" class="fill-base-100" />
      <path d="M120 96L162 84L128 150H120Z" class="fill-base-300" />
      <rect x="106" y="126" width="28" height="8" rx="4" class="fill-primary" />
    </>
  );
}

function Trophy() {
  return (
    <>
      <Confetti fills={["fill-primary", "fill-base-100", "fill-secondary"]} />
      <Lively by="hop">
      <path d="M84 48H64Q62 86 98 88M156 48H176Q178 86 142 88" fill="none" class="stroke-secondary" stroke-width="8" />
      <path d="M82 36H158Q160 104 120 106Q80 104 82 36Z" class="fill-secondary" />
      <rect x="113" y="102" width="14" height="22" class="fill-secondary" />
      <rect x="90" y="122" width="60" height="18" rx="3" class="fill-neutral" />
      <Lively by="turn"><Shape d={STAR} x={120} y={66} scale={1.9} fill="fill-base-100" /></Lively>
      </Lively>
    </>
  );
}

function Cake() {
  return (
    <>
      <ellipse cx="120" cy="144" rx="82" ry="9" class="fill-base-100" />
      <rect x="58" y="94" width="124" height="48" rx="6" class="fill-primary" />
      <path d="M58 100Q58 88 70 88H170Q182 88 182 100V108Q172 120 161 108Q151 120 141 108Q130 120 120 108Q110 120 99 108Q89 120 79 108Q68 120 58 108Z" class="fill-base-100" />
      <rect x="82" y="58" width="76" height="32" rx="5" class="fill-accent" />
      {[100, 120, 140].map((x, i) => (
        <>
          <rect x={x - 2.5} y="36" width="5" height="23" class="fill-base-100" />
          <Lively by="flicker" step={i * 2}><path d={`M${x} 18Q${x + 7} 29 ${x} 34Q${x - 7} 29 ${x} 18Z`} class="fill-primary" /></Lively>
        </>
      ))}
    </>
  );
}

function Rings() {
  return (
    <>
      <Sprig x={52} y={158} angle={-24} leaf="fill-secondary" />
      <Sprig x={188} y={158} angle={24} leaf="fill-secondary" />
      <circle cx="102" cy="98" r="33" fill="none" class="stroke-accent" stroke-width="9" />
      <circle cx="140" cy="98" r="33" fill="none" class="stroke-base-100" stroke-width="9" />
      <path d="M102 65A33 33 0 0 1 135 98" fill="none" class="stroke-accent" stroke-width="9" />
      <Lively by="beat">
        <path d="M124 48L132 36H148L156 48L140 67Z" class="fill-base-100" />
        <path d="M124 48H156L140 67ZM132 36L140 48L148 36Z" class="fill-secondary/50" />
      </Lively>
      {[[140, 16, 0], [116, 24, -40], [164, 24, 40]].map(([x, y, angle], i) => (
        <Lively by="blink" step={i * 2}><rect x="-1.5" y="-7" width="3" height="12" rx="1.5" class="fill-accent" transform={`translate(${x} ${y}) rotate(${angle})`} /></Lively>
      ))}
    </>
  );
}

function Pram() {
  return (
    <>
      <Lively by="beat"><Shape d={HEART} x={42} y={42} scale={1.1} angle={-14} fill="fill-secondary" /></Lively>
      <Lively by="beat" step={3}><Shape d={HEART} x={200} y={34} scale={0.8} angle={12} fill="fill-primary" /></Lively>
      <Shape d={STAR} x={206} y={92} scale={0.9} fill="fill-base-100" />
      <Lively by="rock">
      <path d="M178 82H196Q206 82 206 70" fill="none" class="stroke-neutral" stroke-width="6" stroke-linecap="round" />
      <path d="M118 82V30A56 56 0 0 0 62 82Z" class="fill-secondary" />
      <path d="M118 30V82L80 42A56 56 0 0 1 118 30Z" class="fill-base-100/50" />
      <path d="M60 80H180Q178 122 136 122H104Q62 122 60 80Z" class="fill-primary" />
      <path d="M60 80H180L179 90Q169 100 159 90Q149 100 139 90Q130 100 120 90Q110 100 101 90Q91 100 81 90Q71 100 61 90Z" class="fill-base-100" />
      {[88, 152].map((x) => (
        <>
          <circle cx={x} cy="134" r="16" class="fill-neutral" />
          <circle cx={x} cy="134" r="8" class="fill-base-100" />
        </>
      ))}
      </Lively>
    </>
  );
}

function House() {
  return (
    <>
      <Lively by="bob"><circle cx="196" cy="36" r="17" class="fill-secondary" /></Lively>
      <rect y="138" width="240" height="22" class="fill-neutral" />
      <rect x="150" y="32" width="16" height="34" class="fill-neutral" />
      <rect x="72" y="74" width="96" height="66" class="fill-base-100" />
      <path d="M56 80L120 26L184 80L176 88L120 42L64 88Z" class="fill-primary" />
      <path d="M108 140V108A12 12 0 0 1 132 108V140Z" class="fill-primary" />
      <circle cx="127" cy="120" r="2" class="fill-secondary" />
      {[80, 142].map((x, i) => (
        <>
          <Lively by="blink" step={i * 3}><rect x={x} y="96" width="18" height="20" class="fill-secondary" /></Lively>
          <path d={`M${x + 9} 96V116M${x} 106H${x + 18}`} class="stroke-base-100" stroke-width="2" />
        </>
      ))}
      <Lively by="beat"><Shape d={HEART} x={120} y={74} scale={0.8} fill="fill-secondary" /></Lively>
      <Sprig x={42} y={142} angle={0} scale={0.6} leaf="fill-secondary" />
      <Sprig x={200} y={142} angle={0} scale={0.5} leaf="fill-secondary" />
    </>
  );
}

function LoveLetter() {
  return (
    <>
      {[[36, 38, 1.1, -18], [204, 46, 1.3, 16], [30, 112, 0.8, 12], [212, 118, 0.9, -12]].map(([x = 0, y = 0, scale = 1, angle = 0], i) => (
        <Lively by="bob" step={i * 2}><Shape d={HEART} x={x} y={y} scale={scale} angle={angle} fill={i % 2 ? "fill-primary" : "fill-base-100"} /></Lively>
      ))}
      <path d="M62 74L120 32L178 74V142H62Z" class="fill-secondary" />
      <Lively by="peek">
        <rect x="76" y="26" width="88" height="82" rx="4" class="fill-base-100" />
        <Shape d={HEART} x={120} y={60} scale={2.1} fill="fill-primary" />
      </Lively>
      <path d="M62 74L120 116L178 74V142H62Z" class="fill-secondary" />
      <path d="M62 142L112 102H128L178 142" fill="none" class="stroke-base-100" stroke-width="3" />
    </>
  );
}

function Tulips() {
  const stems = [[82, 62, -18], [102, 44, -8], [122, 38, 2], [142, 46, 10], [160, 64, 20]] as const;
  return (
    <>
      <Lively by="sway">
      {stems.map(([x, y]) => <path d={`M${x} ${y}Q${(x + 120) / 2} 90 120 122`} fill="none" class="stroke-secondary" stroke-width="4" />)}
      <path d="M118 112Q70 108 58 76Q98 78 118 112ZM122 112Q170 108 184 78Q142 78 122 112Z" class="fill-secondary" />
      {stems.map(([x, y, angle], i) => (
        <path d="M0 14C-16 14-17-4-13-18L-5-8L0-21L5-8L13-18C17-4 16 14 0 14Z" class={i % 2 ? "fill-base-100" : "fill-accent"} transform={`translate(${x} ${y}) rotate(${angle})`} />
      ))}
      </Lively>
      <path d="M92 104H148L140 148Q120 154 100 148Z" class="fill-base-100" />
      <Shape d={HEART} x={120} y={130} scale={1} fill="fill-accent" />
    </>
  );
}

export const OCCASION_LOOKS: Record<OccasionKey, Look> = {
  wedding: { theme: "wedding", ground: "bg-primary", art: Wedding },
  birthday: { theme: "birthday", ground: "bg-primary", art: Balloons },
  aqiqah: { theme: "garden", ground: "bg-accent", art: Sheep },
  khitanan: { theme: "eid", ground: "bg-secondary", art: Mosque },
  syukuran: { theme: "festive", ground: "bg-accent", art: Tumpeng },
  graduation: { theme: "midnight", ground: "bg-secondary", art: Graduation },
  gathering: { theme: "birthday", ground: "bg-neutral", art: Lights },
  anniversary: { theme: "blush", ground: "bg-primary", art: Hearts },
  engagement: { theme: "wedding", ground: "bg-primary", art: Rings },
  baby_shower: { theme: "garden", ground: "bg-accent", art: Pram },
  housewarming: { theme: "festive", ground: "bg-accent", art: House },
  eid_fitr: { theme: "eid", ground: "bg-primary", art: Ketupat },
  christmas: { theme: "garden", ground: "bg-primary", art: ChristmasTree },
  lunar_new_year: { theme: "festive", ground: "bg-primary", art: Lanterns },
  new_year: { theme: "midnight", ground: "bg-primary", art: Fireworks },
  thank_you: { theme: "blush", ground: "bg-secondary", art: Bouquet },
  congratulations: { theme: "birthday", ground: "bg-accent", art: Trophy },
  birthday_card: { theme: "birthday", ground: "bg-secondary", art: Cake },
  valentine: { theme: "blush", ground: "bg-accent", art: LoveLetter },
  mothers_day: { theme: "garden", ground: "bg-primary", art: Tulips },
};

/** Decorative: the occasion is always named in text next to it. Colors come from the nearest data-theme. */
export function OccasionArt({ occasion, class: extra = "" }: { occasion: OccasionKey; class?: string }) {
  const { ground, art: Art } = OCCASION_LOOKS[occasion];
  return (
    <svg viewBox="0 0 240 160" aria-hidden="true" class={`block w-full ${ground} ${extra}`}>
      <Art />
    </svg>
  );
}
