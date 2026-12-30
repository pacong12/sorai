import type { Child } from "hono/jsx";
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

/** T-132: seen a little from above, so every layer is round: this deep for its width. */
const DEPTH = 0.115;
const deep = (width: number) => width * DEPTH;
const round = (value: number) => Math.round(value * 10) / 10;
/** How much lower than the middle the front edge is, this far to the side. */
const frontAt = (width: number, x: number) => deep(width) * Math.sqrt(Math.max(0, 1 - (x / (width / 2)) ** 2));
/** The side of a layer, from its upper to its lower edge. */
const sidePath = ({ y, width, height }: Layer) => {
  const [half, ry] = [width / 2, round(deep(width))];
  return `M${-half} ${y}A${half} ${ry} 0 0 0 ${half} ${y}V${y + height}A${half} ${ry} 0 0 1 ${-half} ${y + height}Z`;
};

/** Around the front of the layer: what is further to the side is narrower, as on anything round. */
function Icing({ layer: { y, width, height }, trim }: { layer: Layer; trim: Trim }) {
  const count = Math.round(width / 17);
  const [half, ry] = [width / 2, round(deep(width))];
  const spots = range(count).map((i) => {
    const angle = ((i + 0.5) / count - 0.5) * Math.PI;
    const x = Math.sin(angle) * half;
    return { i, x: round(x), front: round(frontAt(width, x)), wide: Math.max(2.5, ((Math.PI * half) / count) * Math.cos(angle)) };
  });
  const rim = <path d={`M${-half} ${y}A${half} ${ry} 0 0 0 ${half} ${y}v11A${half} ${ry} 0 0 1 ${-half} ${y + 11}Z`} fill={ICING} />;
  if (trim === "drips") return <>{rim}{spots.map(({ i, x, front, wide }) => <rect x={round(x - wide * 0.42)} y={round(y + front)} width={round(wide * 0.84)} height={[22, 36, 27, 42][i % 4] ?? 24} rx={round(wide * 0.42)} fill={ICING} />)}</>;
  if (trim === "pearls") return <>{rim}{spots.map(({ x, front, wide }) => <>{[y + front + 11, y + height + front - 5].map((cy) => <><ellipse cx={x} cy={round(cy)} rx={round(wide * 0.5)} ry="7" fill={ICING} /><ellipse cx={round(x - wide * 0.14)} cy={round(cy - 2.4)} rx={round(wide * 0.13)} ry="1.8" fill="#ffffff" /></>)}</>)}</>;
  if (trim === "scallops") return <>{rim}{spots.map(({ x, front, wide }) => <ellipse cx={x} cy={round(y + front + 10)} rx={round(wide * 0.52)} ry="13" fill={ICING} />)}</>;
  return <>{rim}{spots.map(({ x, front, wide }) => <rect x={round(x - wide * 0.16)} y={round(y + front + 6)} width={round(wide * 0.32)} height={height - 6} fill={ICING} opacity="0.7" />)}</>;
}

const Outside = ({ look }: { look: Look }) => (
  <>
    {look.layers.map((layer, index) => {
      const above = look.layers[index + 1];
      const [half, ry] = [layer.width / 2, round(deep(layer.width))];
      return (
        <>
          <path d={sidePath(layer)} fill={layer.fill} />
          <Icing layer={layer} trim={look.trim} />
          <path d={sidePath(layer)} fill="url(#cake-round)" />
          <ellipse cx="0" cy={layer.y} rx={half} ry={ry} fill={ICING} />
          <ellipse cx="0" cy={layer.y} rx={half - 5} ry={round(ry - 2.5)} fill="url(#cake-top)" />
          {above ? <ellipse cx="6" cy={layer.y + 5} rx={above.width / 2 + 9} ry={round(deep(above.width) + 5)} fill="#1b0f1f" opacity="0.2" /> : <ellipse class="cake-glow" cx="0" cy={layer.y} rx={half - 6} ry={round(ry - 3)} fill="url(#cake-light)" />}
        </>
      );
    })}
  </>
);

/** What the slice leaves open: two walls of sponge that meet in the middle of the cake, and the plate between them. */
const Inside = ({ look }: { look: Look }) => (
  <>
    {look.layers.map(({ y, width, height }, index) => {
      const edge = round(frontAt(width, SLICE));
      return (
        <>
          {index === 0 && <path d={`M${-SLICE} ${edge}L0 0L${SLICE} ${edge}Q0 ${round(deep(width)) + 2} ${-SLICE} ${edge}Z`} fill="var(--cake-plate)" />}
          <path d={`M${-SLICE} ${y + edge}L0 ${y}V${y + height}L${-SLICE} ${y + height + edge}Z`} fill="var(--cake-shade)" />
          <path d={`M${SLICE} ${y + edge}L0 ${y}V${y + height}L${SLICE} ${y + height + edge}Z`} fill="var(--cake-sponge)" />
          {[0, 0.48].map((at) => <path d={`M${-SLICE} ${round(y + edge + height * at)}L0 ${round(y + height * at)}L${SLICE} ${round(y + edge + height * at)}v9L0 ${round(y + height * at + 9)}L${-SLICE} ${round(y + edge + height * at + 9)}Z`} fill={ICING} />)}
        </>
      );
    })}
  </>
);
/** From above a slice is a wedge: its point is in the middle of the cake. */
const wedgePath = ({ y, width, height }: Layer) => {
  const edge = round(frontAt(width, SLICE));
  return `M0 ${y}L${SLICE} ${y + edge}V${y + height + edge}Q0 ${round(y + height + 2 * deep(width) - edge)} ${-SLICE} ${y + height + edge}V${y + edge}Z`;
};

/** 0,0 is the wick. */
const Flame = ({ step }: { step: number }) => (
  <>
    <circle class="cake-glow" cy="-14" r="34" fill="url(#cake-light)" />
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
        <At x={(i - 2) * 22} y={y + (i % 2 ? -4 : 5)}>
          <ellipse cx="3" cy="3" rx="8" ry="2.6" fill="#1b0f1f" opacity="0.22" />
          <rect x="-4.5" y="-44" width="9" height="48" rx="3" fill={i % 2 ? SECONDARY : ACCENT} />
          <path d="M-4.5-30l9-7M-4.5-14l9-7" stroke={ICING} stroke-width="3.5" />
          <rect x="-4.5" y="-44" width="9" height="48" rx="3" fill="url(#cake-round)" />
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
    <svg viewBox="-180 -300 360 350" aria-hidden="true" class="cake" data-depth="cake">
      <clipPath id="cake-slice">{look.layers.map((layer) => <path d={wedgePath(layer)} />)}</clipPath>
      <linearGradient id="cake-round">
        <stop offset="0" stop-color="#1b0f1f" stop-opacity="0.34" />
        <stop offset="0.2" stop-color="#1b0f1f" stop-opacity="0.04" />
        <stop offset="0.34" stop-color="#ffffff" stop-opacity="0.26" />
        <stop offset="0.5" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="0.78" stop-color="#1b0f1f" stop-opacity="0.14" />
        <stop offset="1" stop-color="#1b0f1f" stop-opacity="0.46" />
      </linearGradient>
      <linearGradient id="cake-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.9" />
        <stop offset="1" stop-color="#8a6a5a" stop-opacity="0.22" />
      </linearGradient>
      <radialGradient id="cake-light">
        <stop offset="0" stop-color="#ffc766" stop-opacity="0.85" />
        <stop offset="1" stop-color="#ffc766" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="cake-shadow">
        <stop offset="0.55" stop-color="#0a0514" stop-opacity="0.4" />
        <stop offset="1" stop-color="#0a0514" stop-opacity="0" />
      </radialGradient>
      {/* Drawn, not a filter: that would be worked out again for every flicker of the candles. */}
      <ellipse cx="0" cy="30" rx="205" ry="46" fill="url(#cake-shadow)" />
      <ellipse cx="0" cy="14" rx="172" ry="32" fill="var(--cake-plate)" />
      <ellipse cx="0" cy="14" rx="172" ry="32" fill="url(#cake-round)" />
      <ellipse cx="0" cy="8" rx="170" ry="30" fill="var(--cake-plate)" />
      <ellipse cx="0" cy="7" rx="150" ry="24" fill="#ffffff" opacity="0.16" />
      <ellipse cx="8" cy="8" rx={(look.layers[0]?.width ?? 0) / 2 + 12} ry={deep(look.layers[0]?.width ?? 0) + 6} fill="#1b0f1f" opacity="0.28" />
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

/** The lit cake in a dark room that comes before a card. */
export function CakeStage({ theme, page, cover, viewer, m, flash, ground, title, scene }: Pick<FormatProps, "theme" | "page" | "cover" | "viewer" | "m" | "flash"> & { /** What is there once the light is on. */ ground: string; title: string; scene?: Child }) {
  const age = page.details.turning;
  return (
    <div class={`cake-stage relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-10 pb-8 ${ground}`} data-cake={flash ? "open" : "lit"}>
      {scene}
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
  );
}

/** T-110: a dark room and a lit cake. Holding the screen blows the candles out, a stroke cuts the cake, and the page is what the card says. */
export function CakeFormat(props: FormatProps) {
  const { theme, page, cover, parts, flash } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const scene = (
    <>
      <SceneMotion theme={theme} occasion={page.occasion} />
      <div class="absolute inset-x-0 bottom-0">
        <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:clamp(11rem,30svh,20rem)]" />
      </div>
    </>
  );
  return (
    <>
      <CakeStage {...props} ground={ground} title={title} scene={scene} />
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
