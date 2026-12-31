import type { Child } from "hono/jsx";
import { hasSign, type PageTheme } from "../../domain/themes";
import { Frangipani } from "./bali";
import { MortarBoard } from "./campus";
import { At, Flower, Leaf, Marigold, range, tone as shade } from "./kit";
import { Jasmine } from "./gebyok";
import { PixelBloom, PixelCoin, PixelHeart } from "./pixel";
import { coin, fleck, paint, papilio, spark8, swallow } from "./tinted-pieces";
import { NoteOne, NoteTwo } from "./vinyl";
import { Balloon, tone } from "./party";

/** How the pieces move; the paths, places and delays are in styles.css because the page's CSP forbids style attributes. */
type Move = "fall" | "rise" | "fly" | "glow" | "burst";
type MotionLook = { move: Move; /** Drawn around 0,0 within a radius of 20, taken in turn. */ pieces: readonly Child[]; /** Joins the pieces on the theme's own occasions. */ sign?: Child };

const petal = (fill: string, vein: string) => (
  <>
    <path d="M0-16C15-10 14 10 0 17C-14 10-15-10 0-16Z" fill={fill} />
    <path d="M0-10V12" stroke={vein} stroke-width="1.6" />
  </>
);
const paper = (fill: string) => <rect x="-6" y="-11" width="12" height="22" rx="2" fill={fill} />;
const glow = (fill: string) => (
  <>
    <circle r="16" fill={fill} opacity="0.25" />
    <circle r="7" fill={fill} />
  </>
);
const star = (fill: string) => <path d="M0-19L4-4L19 0L4 4L0 19L-4 4L-19 0L-4-4Z" fill={fill} />;
const snow = (r: number) => <circle r={r} fill="#ffffff" />;
const maple = (fill: string) => <path d="M0-18L5-9L13-13L11-4L19-1L11 5L13 11L2 9V18H-2V9L-13 11L-11 5L-19-1L-11-4L-13-13L-5-9Z" fill={fill} />;
const skyLantern = (
  <>
    <path d="M-12-14Q0-22 12-14L15 10Q0 16-15 10Z" fill="#ffb347" />
    <path d="M-7-13L-8 11M7-13L8 11" stroke="#e8752e" stroke-width="1.8" />
    <ellipse cy="11" rx="9" ry="3" fill="#fff3c4" />
  </>
);
const gull = <path d="M-19-5Q-9-13 0 0Q9-13 19-5Q8-7 0 6Q-8-7-19-5Z" fill="#ffffff" stroke="#8fa9c2" stroke-width="1" />;
const balloon = (fill: string) => (
  <>
    <path d="M0 4Q4 11 0 19" fill="none" stroke="var(--party-ink, #8d7fb5)" stroke-width="1" />
    <At x={0} y={4} s={0.2}><Balloon fill={fill} /></At>
  </>
);
const spark = (fill: string, tip: string) => (
  <>
    {range(16).map((i) => (
      <g transform={`rotate(${i * 22.5})`}>
        <path d={i % 2 ? "M0-7V-13" : "M0-9V-17"} stroke={fill} stroke-width="0.5" stroke-linecap="round" />
        <circle cy={i % 2 ? -14.5 : -19} r="0.6" fill={tip} />
      </g>
    ))}
    {range(8).map((i) => <circle cy="-4.5" r="0.5" fill={tip} transform={`rotate(${i * 45})`} />)}
  </>
);

/** Every theme has its own; the name staff see is `motion` in src/domain/themes.ts. */
export const MOTION_LOOKS: Record<PageTheme, MotionLook> = {
  velvet: { move: "fall", pieces: [fleck("gold", 0), fleck("shine", 30), fleck("gold", 60)] },
  gebyok: { move: "fall", pieces: [<At x={0} y={0} s={0.42}><Jasmine /></At>, <At x={0} y={0} s={0.3}><Jasmine /></At>, <ellipse rx="4" ry="8" fill={shade("red")} />] },
  letter: { move: "fly", pieces: [papilio("bloom", "lace"), papilio("wax", "lace")] },
  mihrab: { move: "glow", pieces: [spark8("gold")] },
  bouquet: { move: "fall", pieces: [paint("petal", "heart"), paint("second", "secondwash"), paint("wash", "petal")] },
  pixel: { move: "rise", pieces: [<At x={0} y={0} s={0.34}><PixelHeart /></At>, <At x={0} y={0} s={0.34}><PixelCoin /></At>, <At x={0} y={0} s={0.1}><PixelBloom /></At>] },
  vinyl: { move: "rise", pieces: [<NoteOne fill={shade("one")} />, <NoteTwo fill={shade("three")} />, <NoteTwo fill={shade("main")} />] },
  minang: { move: "fall", pieces: [coin(), fleck("gold", 20)] },
  batak: { move: "fly", pieces: [swallow()] },
  roses: { move: "fall", pieces: [petal("#f3a6b4", "#e08496"), petal("#fbe3df", "#efc3bf"), petal("#d9627b", "#b94560")] },
  party: { move: "rise", pieces: range(4).map((i) => balloon(tone(i))) },
  campus: { move: "fall", pieces: [paper("#f3b83f"), paper("#c8443f"), paper("#5a86c4")], sign: <At x={0} y={0} s={0.45}><MortarBoard /></At> },
  fireworks: { move: "burst", pieces: [spark("#ff7fa2", "#ffd5df"), spark("#7ad7f0", "#e3f8ff"), spark("#b79bff", "#ece4ff")] },
  jawa: { move: "glow", pieces: [glow("#fffbe3")] },
  bali: { move: "fall", pieces: [<At x={0} y={0} s={0.8}><Frangipani /></At>] },
  melayu: { move: "fall", pieces: [petal("#f58aa6", "#d95f82"), <At x={0} y={16} s={0.6}><Leaf fill="#4f8f5b" /></At>, petal("#e0566b", "#b93850")] },
  japan: { move: "fall", pieces: [petal("#ffc4d6", "#f49ab8"), <At x={0} y={0} s={0.8}><Flower petal="#ffd5e2" heart="#e4668c" /></At>] },
  china: { move: "rise", pieces: [skyLantern] },
  korea: { move: "fall", pieces: [maple("#d8573c"), maple("#eba13a")] },
  india: { move: "fall", pieces: [<At x={0} y={0} s={0.8}><Marigold outer="#ff9d2e" inner="#ffc94d" /></At>, petal("#ffb43d", "#f08a1c")] },
  arab: { move: "glow", pieces: [star("#f6d98a"), star("#fff3cf")] },
  portugal: { move: "fly", pieces: [gull] },
  mexico: { move: "fall", pieces: [paper("#e6317e"), paper("#f7a21b"), paper("#17a398"), paper("#6a3fa0")] },
  france: { move: "fall", pieces: [<At x={0} y={0} s={0.55}>{petal("#9b7fd1", "#7a5cb8")}</At>, <At x={0} y={0} s={0.7}>{petal("#c3aeea", "#9b7fd1")}</At>] },
  alpine: { move: "fall", pieces: [snow(6), snow(9), snow(4)] },
};

const PIECES: Record<Move, number> = { fall: 18, rise: 10, fly: 6, glow: 16, burst: 7 };

/** Jasmine is strewn over a Javanese wedding, where fireflies would be too playful. */
const JASMINE: MotionLook = { move: "fall", pieces: [<At x={0} y={0} s={0.8}><Flower petal="#fffdf4" heart="#f3e2a4" edge="#e8d9ae" /></At>, petal("#fffdf4", "#efe3bd")] };

/** The moving part of a cover. Decorative, behind the text, and gone for visitors who ask for less motion. */
export function SceneMotion({ theme, occasion }: { theme: PageTheme; occasion: string }) {
  const { move, pieces: common, sign } = theme === "jawa" && occasion === "wedding" ? JASMINE : MOTION_LOOKS[theme];
  const pieces = sign && hasSign(theme, occasion) ? [sign, ...common] : common;
  return (
    <div aria-hidden="true" data-motion={move} class="motion">
      {range(PIECES[move]).map((i) => (
        <svg viewBox="-20 -20 40 40">{pieces[i % pieces.length]}</svg>
      ))}
    </div>
  );
}

const CARD_PIECES: Record<Move, number> = { fall: 8, rise: 5, fly: 4, glow: 8, burst: 4 };

/** The same pieces over the small picture of a template, only while the reader points at it. */
export function CardMotion({ theme }: { theme: PageTheme }) {
  const { move, pieces } = MOTION_LOOKS[theme];
  return (
    <div aria-hidden="true" data-card-motion={move}>
      {range(CARD_PIECES[move]).map((i) => (
        <svg viewBox="-20 -20 40 40">{pieces[i % pieces.length]}</svg>
      ))}
    </div>
  );
}
