import { type PageTheme, PAGE_THEME_NAMES } from "../../../domain/themes";
import { SCENE_LOOKS, SceneStage } from "../../scenes";
import { At, range } from "../../scenes/kit";
import { SceneMotion } from "../../scenes/motion";
import { CoverFrame } from "../scene-cover";
import { type FormatProps, Greeting, Replies, Title } from "./kit";

type Layer = { y: number; width: number; height: number; fill: string };
type Trim = "drips" | "pearls" | "scallops" | "stripes";
type Look = { layers: readonly Layer[]; trim: Trim };

const [PRIMARY, SECONDARY, ACCENT] = ["var(--color-primary)", "var(--color-secondary)", "var(--color-accent)"] as const;
const ICING = "var(--cake-icing)";
const TRIMS: readonly Trim[] = ["drips", "pearls", "scallops", "stripes"];
/** The table is at 0; every cake stands on it. */
const SHAPES: readonly (readonly Layer[])[] = [
  [{ y: -104, width: 230, height: 104, fill: PRIMARY }],
  [{ y: -84, width: 240, height: 84, fill: PRIMARY }, { y: -158, width: 160, height: 74, fill: SECONDARY }],
  [{ y: -66, width: 250, height: 66, fill: SECONDARY }, { y: -126, width: 186, height: 60, fill: PRIMARY }, { y: -180, width: 122, height: 54, fill: ACCENT }],
];
/** Half the width of the slice that comes out. */
const SLICE = 34;

/** Each theme has its own cake: the number of layers and the icing differ, and the colors are the theme's. */
export function cakeOf(theme: PageTheme): Look {
  const index = PAGE_THEME_NAMES.indexOf(theme);
  return { layers: SHAPES[(index + 1) % SHAPES.length] ?? [], trim: TRIMS[index % TRIMS.length] ?? "drips" };
}

function Icing({ layer: { y, width, height }, trim }: { layer: Layer; trim: Trim }) {
  const count = Math.round(width / 24);
  const step = width / count;
  const left = -width / 2;
  const top = <rect x={left} y={y} width={width} height="14" rx="7" fill={ICING} />;
  const points = range(count);
  if (trim === "drips") return <>{top}{points.map((i) => <rect x={left + i * step + 2} y={y + 4} width={step - 4} height={[22, 34, 26, 40][i % 4] ?? 24} rx={(step - 4) / 2} fill={ICING} />)}</>;
  if (trim === "pearls") return <>{top}{points.map((i) => <><circle cx={left + (i + 0.5) * step} cy={y + 14} r="7" fill={ICING} /><circle cx={left + (i + 0.5) * step} cy={y + height - 7} r="6" fill={ICING} /></>)}</>;
  if (trim === "scallops") return <>{top}{points.map((i) => <path d={`M${left + i * step} ${y + 8}a${step / 2} ${step / 1.6} 0 0 0 ${step} 0Z`} fill={ICING} />)}</>;
  return <>{top}{points.map((i) => <rect x={left + (i + 0.36) * step} y={y + 12} width={step * 0.28} height={height - 12} fill={ICING} opacity="0.7" />)}</>;
}

const Outside = ({ look }: { look: Look }) => (
  <>
    {look.layers.map((layer) => (
      <>
        <rect x={-layer.width / 2} y={layer.y} width={layer.width} height={layer.height} rx="9" fill={layer.fill} />
        <Icing layer={layer} trim={look.trim} />
      </>
    ))}
  </>
);

/** What the slice leaves open: two walls of sponge that meet at the back. */
const Inside = ({ look }: { look: Look }) => (
  <>
    {look.layers.map(({ y, height }) => (
      <>
        <path d={`M${-SLICE} ${y + 2}L0 ${y + 14}V${y + height - 10}L${-SLICE} ${y + height}Z`} fill="var(--cake-shade)" />
        <path d={`M${SLICE} ${y + 2}L0 ${y + 14}V${y + height - 10}L${SLICE} ${y + height}Z`} fill="var(--cake-sponge)" />
        <path d={`M${-SLICE} ${y + height * 0.5}L0 ${y + height * 0.52}L${SLICE} ${y + height * 0.5}v9L0 ${y + height * 0.52 + 7}L${-SLICE} ${y + height * 0.5 + 9}Z`} fill={ICING} />
      </>
    ))}
  </>
);

/** 0,0 is the wick. */
const Flame = ({ step }: { step: number }) => (
  <>
    <g class={`cake-flame step-${step % 8}`}>
      <path d="M0 2C-13-6-9-20 0-36C9-20 13-6 0 2Z" fill="#ff9f1c" />
      <path d="M0 0C-7-5-5-13 0-22C5-13 7-5 0 0Z" fill="#fff3b0" />
    </g>
    <path class={`cake-smoke step-${step % 8}`} d="M0-4c-8-10 8-16 0-28s8-16 0-28" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" />
  </>
);

/** The age as candles when the owner filled it in, otherwise five of them. */
function Candles({ age, y }: { age: string | undefined; y: number }) {
  if (age) {
    const digits = [...age];
    return (
      <>
        {digits.map((digit, i) => (
          <At x={(i - (digits.length - 1) / 2) * 38} y={y}>
            <text y="4" text-anchor="middle" font-size="64" font-weight="800" font-family="Fredoka, ui-rounded, system-ui, sans-serif" fill={i % 2 ? SECONDARY : ACCENT} stroke={ICING} stroke-width="5" paint-order="stroke">
              {digit}
            </text>
            <path d="M0-46v-10" stroke="#4a3b2a" stroke-width="3" />
            <At x={0} y={-56}><Flame step={i * 3} /></At>
          </At>
        ))}
      </>
    );
  }
  return (
    <>
      {range(5).map((i) => (
        <At x={(i - 2) * 22} y={y}>
          <rect x="-4.5" y="-44" width="9" height="48" rx="3" fill={i % 2 ? SECONDARY : ACCENT} />
          <path d="M-4.5-30l9-7M-4.5-14l9-7" stroke={ICING} stroke-width="3.5" />
          <path d="M0-44v-7" stroke="#4a3b2a" stroke-width="2.5" />
          <At x={0} y={-51}><Flame step={i} /></At>
        </At>
      ))}
    </>
  );
}

function Cake({ theme, age }: { theme: PageTheme; age: string | undefined }) {
  const look = cakeOf(theme);
  const top = Math.min(...look.layers.map(({ y }) => y));
  return (
    <svg viewBox="-180 -300 360 350" aria-hidden="true" class="cake">
      <clipPath id="cake-slice">
        <rect x={-SLICE} y="-300" width={SLICE * 2} height="310" />
      </clipPath>
      <ellipse cx="0" cy="8" rx="160" ry="17" fill="var(--cake-plate)" />
      <ellipse cx="0" cy="3" rx="146" ry="11" fill={ICING} />
      <Outside look={look} />
      <g class="cake-inside">
        <Inside look={look} />
      </g>
      <g class="cake-piece">
        <g clip-path="url(#cake-slice)">
          <Outside look={look} />
        </g>
      </g>
      <g class="cake-candles">
        <Candles age={age} y={top} />
      </g>
    </svg>
  );
}

/** T-110: a dark room and a lit cake. Holding the screen blows the candles out, a stroke cuts the cake, and the page is what the card says. */
export function CakeFormat(props: FormatProps) {
  const { theme, page, cover, viewer, m, parts, flash } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const age = page.details.turning;
  return (
    <>
      <div class={`cake-stage relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-10 pb-8 ${ground}`} data-cake={flash ? "open" : "lit"}>
        <SceneMotion theme={theme} occasion={page.occasion} />
        <div class="absolute inset-x-0 bottom-0">
          <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:clamp(11rem,30svh,20rem)]" />
        </div>
        <div class="cake-night" aria-hidden="true" />
        <div class="cake-words relative z-10 flex flex-col items-center gap-3 text-center">
          <Greeting viewer={viewer} greeting={cover.greeting} />
          <Title cover={cover} class={`text-4xl sm:text-5xl ${title}`} />
        </div>
        <Cake theme={theme} age={age && /^\d{1,3}$/.test(age) ? age : undefined} />
        <div class="cake-words relative z-10 flex flex-col items-center gap-3 text-center">
          <p data-cake-hint data-keep={m.cakeKeep} aria-live="polite" class="min-h-6">{m.cakeWish}</p>
          <button type="button" data-opener data-cut={m.cakeCut} class="page-open btn h-12 rounded-full px-6 btn-secondary">
            {m.cakeBlow}
          </button>
        </div>
      </div>
      <div data-opened>
        <article id="inside" class="page-body mx-auto flex w-full max-w-xl flex-col gap-12 px-5 pt-14">
          {flash}
          <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
          {parts.map(({ node }) => node)}
          {page.senderName && <p class="text-center font-card text-3xl [overflow-wrap:anywhere]">{page.senderName}</p>}
        </article>
        <Replies {...props} />
      </div>
    </>
  );
}
