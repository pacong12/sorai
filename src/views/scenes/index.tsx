import type { Child } from "hono/jsx";
import { hasSign, PAGE_THEMES, type PageTheme } from "../../domain/themes";
import { alpine, alpineProps, alpineValance } from "./alpine";
import { arab, arabProps, arabValance } from "./arab";
import { campus, campusProps, campusValance } from "./campus";
import { roses } from "./celebrations";
import { fireworks, fireworksProps, fireworksValance } from "./fireworks";
import type { Sheet } from "./kit";
import { bali, baliProps, baliValance } from "./bali";
import { party, partyProps } from "./party";
import { rosesProps } from "./rose-garden";
import { china, chinaProps, chinaSign, chinaValance } from "./china";
import { japan, japanProps, japanValance } from "./japan";
import { india, indiaProps, indiaValance } from "./india";
import { korea, koreaProps, koreaValance } from "./korea";
import { melayu, melayuProps } from "./melayu";
import { france, franceProps, franceValance } from "./france";
import { mexico, mexicoProps, mexicoValance } from "./mexico";
import { portugal, portugalProps, portugalValance } from "./portugal";
import { gebyok, gebyokProps, gebyokValance } from "./gebyok";
import { letter, letterProps, letterValance } from "./letter";
import { mihrab, mihrabProps, mihrabValance } from "./mihrab";
import { bouquet, bouquetProps, bouquetValance } from "./bouquet";
import { pixel, pixelProps, pixelValance } from "./pixel";
import { vinyl, vinylProps, vinylValance } from "./vinyl";
import { minang, minangProps, minangValance } from "./minang";
import { batak, batakProps, batakValance } from "./batak";
import { velvet, velvetProps, velvetValance } from "./velvet";
import { jawa, jawaProps } from "./southeast-asia";

type SceneLook = {
  sheets: Sheet[];
  /** Used instead for the theme's own occasions (hasSign in src/domain/themes.ts). */
  signSheets?: Sheet[];
  /** Things placed in front of the drawing for one occasion. */
  props?: (occasion: string) => Child;
  /** Where they stand; right in front of the reader unless told otherwise. */
  propsDepth?: Sheet["depth"];
  /** Background and text of the cover; the sheets stand in front of it. */
  cover: string;
  title: string;
  /** Cloth hung across the top of a cover. */
  valance?: Child;
};

const LIGHT = { cover: "bg-base-200 text-base-content", title: "text-primary" };

const DARK = { cover: "bg-primary text-primary-content", title: "text-secondary" };

export const SCENE_LOOKS: Record<PageTheme, SceneLook> = {
  velvet: { ...DARK, sheets: velvet, props: velvetProps, propsDepth: 3, valance: velvetValance },
  gebyok: { ...DARK, sheets: gebyok, props: gebyokProps, propsDepth: 4, valance: gebyokValance },
  letter: { ...LIGHT, sheets: letter, props: letterProps, propsDepth: 4, valance: letterValance },
  mihrab: { ...DARK, sheets: mihrab, props: mihrabProps, propsDepth: 4, valance: mihrabValance },
  bouquet: { ...LIGHT, sheets: bouquet, props: bouquetProps, propsDepth: 4, valance: bouquetValance },
  pixel: { ...LIGHT, sheets: pixel, props: pixelProps, propsDepth: 4, valance: pixelValance },
  vinyl: { ...LIGHT, sheets: vinyl, props: vinylProps, propsDepth: 4, valance: vinylValance },
  minang: { ...LIGHT, sheets: minang, props: minangProps, propsDepth: 4, valance: minangValance },
  batak: { ...LIGHT, sheets: batak, props: batakProps, propsDepth: 4, valance: batakValance },
  roses: { ...LIGHT, sheets: roses, props: rosesProps, propsDepth: 3 },
  party: { ...LIGHT, sheets: party, props: partyProps, propsDepth: 3 },
  campus: { ...LIGHT, sheets: campus, props: campusProps, propsDepth: 4, valance: campusValance },
  fireworks: { ...LIGHT, sheets: fireworks, props: fireworksProps, propsDepth: 4, valance: fireworksValance },
  jawa: { ...LIGHT, sheets: jawa, props: jawaProps },
  bali: { ...LIGHT, sheets: bali, props: baliProps, propsDepth: 5, valance: baliValance },
  melayu: { ...LIGHT, sheets: melayu, props: melayuProps, propsDepth: 3 },
  japan: { ...LIGHT, sheets: japan, props: japanProps, propsDepth: 3, valance: japanValance },
  china: { cover: "bg-primary text-primary-content", title: "text-secondary", sheets: china, signSheets: chinaSign, props: chinaProps, propsDepth: 4, valance: chinaValance },
  korea: { ...LIGHT, sheets: korea, props: koreaProps, propsDepth: 3, valance: koreaValance },
  india: { cover: "bg-primary text-primary-content", title: "text-secondary", sheets: india, props: indiaProps, propsDepth: 4, valance: indiaValance },
  arab: { ...LIGHT, sheets: arab, props: arabProps, propsDepth: 4, valance: arabValance },
  portugal: { ...LIGHT, sheets: portugal, props: portugalProps, propsDepth: 4, valance: portugalValance },
  mexico: { ...LIGHT, sheets: mexico, props: mexicoProps, propsDepth: 4, valance: mexicoValance },
  france: { ...LIGHT, sheets: france, props: franceProps, propsDepth: 4, valance: franceValance },
  alpine: { ...LIGHT, sheets: alpine, props: alpineProps, propsDepth: 4, valance: alpineValance },
};

const sheetsFor = (theme: PageTheme, occasion: string): Sheet[] => {
  const { sheets, signSheets, props, propsDepth = 5 } = SCENE_LOOKS[theme];
  const drawn = signSheets && hasSign(theme, occasion) ? signSheets : sheets;
  const extra = props?.(occasion);
  return extra ? [...drawn, { depth: propsDepth, art: extra }] : drawn;
};

const STAGE = "-450 0 900 520";

/** The standing part of a scene. Decorative: the names and the occasion are always text. */
export function SceneStage({ theme, occasion, class: extra = "" }: { theme: PageTheme; occasion: string; class?: string }) {
  return (
    <div aria-hidden="true" data-scene={PAGE_THEMES[theme].depth} class={`scene ${extra}`}>
      <div class="scene-world">
        {sheetsFor(theme, occasion).map(({ depth, art }) => (
          <svg viewBox={STAGE} preserveAspectRatio="xMidYMax meet" data-depth={depth} class="scene-sheet">
            {art}
          </svg>
        ))}
      </div>
    </div>
  );
}

/** Cloth, paper or wood that hangs over a cover. */
export function SceneHangings({ theme }: { theme: PageTheme }) {
  const { valance } = SCENE_LOOKS[theme];
  return valance ? <div aria-hidden="true" class="valance">{valance}</div> : null;
}

/** All sheets flat on one drawing that fills its box, for the picture an owner saves. */
export function SceneStill({ theme, occasion, view, class: extra }: { theme: PageTheme; occasion: string; view: string; class: string }) {
  return (
    <svg viewBox={view} preserveAspectRatio="xMidYMax slice" aria-hidden="true" class={extra}>
      {sheetsFor(theme, occasion).map(({ art }) => art)}
    </svg>
  );
}

/** All sheets in one still picture, for the template picker and the flat covers on the landing page. */
export function SceneThumbnail({ theme, occasion, background }: { theme: PageTheme; occasion: string; background: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-260 -130 520 650">
      <rect x="-260" y="-130" width="520" height="650" fill={background} />
      {sheetsFor(theme, occasion).map(({ art }) => art)}
    </svg>
  );
}
