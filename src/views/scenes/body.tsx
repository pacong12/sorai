import type { Child } from "hono/jsx";
import type { CoverPhoto } from "../../domain/occasion-content";
import type { PageTheme } from "../../domain/themes";
import { ALPINE_BODY } from "./alpine";
import { ARAB_BODY } from "./arab";
import { FIREWORKS_BODY } from "./fireworks";
import { CAMPUS_BODY } from "./campus";
import { At, Both, Leaf, range } from "./kit";
import { BALI_BODY } from "./bali";
import { CHINA_BODY } from "./china";
import { INDIA_BODY } from "./india";
import { JAPAN_BODY } from "./japan";
import { KOREA_BODY } from "./korea";
import { MELAYU_BODY } from "./melayu";
import { PARTY_BODY } from "./party";
import { FRANCE_BODY } from "./france";
import { MEXICO_BODY } from "./mexico";
import { PORTUGAL_BODY } from "./portugal";
import { ROSE_BODY } from "./rose-garden";
import { GEBYOK_BODY } from "./gebyok";
import { LETTER_BODY } from "./letter";
import { MIHRAB_BODY } from "./mihrab";
import { BOUQUET_BODY } from "./bouquet";
import { PIXEL_BODY } from "./pixel";
import { VINYL_BODY } from "./vinyl";
import { MINANG_BODY } from "./minang";
import { BATAK_BODY } from "./batak";
import { VELVET_BODY } from "./velvet";
import { Puppets } from "./wayang";
import { GUNUNGAN, Gunungan, Kawung } from "./southeast-asia";

type Frame = { name: string; /** Drawn over a box of 300 by the frame's own height, under the photo. */ art?: Child; /** Drawn over the photo, in the same box. */ over?: Child; box?: string };

/** How a theme draws the inside of a page. The shapes that need no drawing are in src/bodies.css under the theme's name. */
type BodyLook = {
  /** Stands above every heading. */
  heading: Child;
  /** Small and round enough for a wax seal or a ticket stub. */
  seal: Child;
  /** Runs across the screen above and below the dark stage. */
  band: Child;
  /** Closes the page. */
  ending: Child;
  /** Flies over the page once, when the guest opens it. */
  burst?: Child;
  frames: Record<CoverPhoto["frame"], Frame>;
};

const kawungRing: Frame = {
  name: "kawung",
  box: "-150 -150 300 300",
  art: (
    <>
      <circle r="146" fill="#3b1a0e" />
      {range(20).map((i) => <ellipse cx="0" cy="-125" rx="13" ry="17" fill={i % 2 ? "#e5a93c" : "#c5542b"} transform={`rotate(${i * 18})`} />)}
      <circle r="110" fill="#e5a93c" />
    </>
  ),
};

const gunungan: Frame = { name: "gunungan" };

/** A pendopo: the photo hangs between the carved posts under its roof. */
const joglo: Frame = {
  name: "joglo",
  box: "-150 0 300 240",
  art: (
    <>
      <path d="M-46 10H46L64 46H-64Z" fill="#7a2f12" />
      <path d="M-68 46H68L148 88H-148Z" fill="#9c4a22" />
      <path d="M-50 10H50M-68 46H68M-148 88H148" stroke="#e5a93c" stroke-width="4" stroke-linecap="round" />
      <path d="M0 10V0M-7 3Q0-6 7 3" stroke="#e5a93c" stroke-width="3" fill="none" />
      <rect x="-126" y="88" width="252" height="138" fill="#3b1a0e" />
      <Both>
        <rect x="112" y="88" width="14" height="138" fill="#e5a93c" />
        <path d="M112 100h14M112 112h14M112 202h14M112 214h14" stroke="#7a2f12" stroke-width="3" />
      </Both>
      <rect x="-140" y="224" width="280" height="14" fill="#7a2f12" />
    </>
  ),
};

const jawaBand = (
  <svg viewBox="-1200 0 2400 44" preserveAspectRatio="xMidYMid slice" class="h-11 w-full">
    <rect x="-1200" width="2400" height="44" fill="#7a2f12" />
    <path d="M-1200 3H1200M-1200 41H1200" stroke="#e5a93c" stroke-width="2" />
    <g class="kawung-row">{range(63).map((i) => <At x={(i - 31) * 40} y={22} s={0.68}><Kawung /></At>)}</g>
  </svg>
);

const BODIES: Partial<Record<PageTheme, BodyLook>> = {
  velvet: VELVET_BODY,
  gebyok: GEBYOK_BODY,
  letter: LETTER_BODY,
  mihrab: MIHRAB_BODY,
  bouquet: BOUQUET_BODY,
  pixel: PIXEL_BODY,
  vinyl: VINYL_BODY,
  minang: MINANG_BODY,
  batak: BATAK_BODY,
  roses: ROSE_BODY,
  party: PARTY_BODY,
  bali: BALI_BODY,
  melayu: MELAYU_BODY,
  japan: JAPAN_BODY,
  china: CHINA_BODY,
  korea: KOREA_BODY,
  india: INDIA_BODY,
  arab: ARAB_BODY,
  portugal: PORTUGAL_BODY,
  mexico: MEXICO_BODY,
  france: FRANCE_BODY,
  alpine: ALPINE_BODY,
  campus: CAMPUS_BODY,
  fireworks: FIREWORKS_BODY,
  jawa: {
    heading: (
      <svg viewBox="-120 0 240 56" class="h-14">
        <g transform="translate(0 56)"><g class="kayon-small"><At x={0} y={-60} s={0.135}><Gunungan /></At></g></g>
        <Both>
          <path pathLength="1" class="sulur" d="M24 44C44 44 48 26 62 28C74 30 70 44 61 40M58 29C78 14 104 24 116 38" fill="none" stroke="#c5862a" stroke-width="2.6" stroke-linecap="round" />
          <At x={84} y={25} r={-24} s={0.3}><Leaf fill="#c5542b" /></At>
          <At x={99} y={29} r={150} s={0.26}><Leaf fill="#c5862a" /></At>
        </Both>
      </svg>
    ),
    seal: (
      <svg viewBox="-130 30 260 420">
        <Gunungan />
      </svg>
    ),
    band: jawaBand,
    ending: (
      <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
        <Both>
          {[[196, 0.36, "#c67a3a"], [296, 0.28, "#dfa15a"], [384, 0.22, "#efc88a"]].map(([x, s, fill]) => (
            <g transform={`translate(${x} 184)`}><g class="ending-side"><g transform={`scale(${s}) translate(0 -440)`}><path d={GUNUNGAN} fill={String(fill)} /></g></g></g>
          ))}
        </Both>
        <Puppets who="nobles" x={104} y={182} s={0.52} />
        <g transform="translate(0 188)"><g class="ending-kayon"><g transform="scale(.42) translate(0 -440)"><Gunungan /></g></g></g>
        <rect x="-1200" y="182" width="2400" height="8" fill="#3b1a0e" />
      </svg>
    ),
    frames: { arch: gunungan, portrait: gunungan, polaroid: kawungRing, circle: kawungRing, wide: joglo },
  },
};

/** Below a drawing (T-112) nothing of a theme is left: "plain". */
export type Dress = PageTheme | "plain";
export const bodyOf = (theme: Dress): BodyLook | undefined => (theme === "plain" ? undefined : BODIES[theme]);

type FramedPhotoProps = { theme: Dress; shape: CoverPhoto["frame"]; src: string; alt: string; /** Size and, for themes without frames of their own, the plain shape. */ size: string; plain: string; lazy?: boolean };

/** A photo in the theme's own frame, or in a plain one when the theme has none. */
export function FramedPhoto({ theme, shape, src, alt, size, plain, lazy = false }: FramedPhotoProps) {
  const frame = bodyOf(theme)?.frames[shape];
  const loading = lazy ? "lazy" : undefined;
  if (!frame) return <img src={src} alt={alt} class={`object-cover ${plain}`} loading={loading} />;
  return (
    <span class={`framed-photo ${size}`} data-frame={frame.name} data-wide={shape === "wide" ? "" : undefined}>
      {frame.art && (
        <svg viewBox={frame.box} aria-hidden="true">
          {frame.art}
        </svg>
      )}
      <img src={src} alt={alt} loading={loading} />
      {frame.over && (
        <svg viewBox={frame.box} aria-hidden="true">
          {frame.over}
        </svg>
      )}
    </span>
  );
}
