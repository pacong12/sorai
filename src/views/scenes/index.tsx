import type { Child } from "hono/jsx";
import { hasSign, PAGE_THEMES, type PageTheme } from "../../domain/themes";
import { arab, arabProps, arabValance } from "./arab";
import { campus, fireworks, roses } from "./celebrations";
import { alpine, alpineSign } from "./europe-americas";
import { Honeycomb, type Hanging, type Sheet } from "./kit";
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
  hanging?: Hanging;
  /** Cloth hung across the top of a cover. */
  valance?: Child;
};

const LIGHT = { cover: "bg-base-200 text-base-content", title: "text-primary" };

export const SCENE_LOOKS: Record<PageTheme, SceneLook> = {
  roses: { ...LIGHT, sheets: roses, props: rosesProps, propsDepth: 3 },
  party: { ...LIGHT, sheets: party, props: partyProps, propsDepth: 3 },
  campus: { ...LIGHT, sheets: campus },
  fireworks: { ...LIGHT, sheets: fireworks },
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
  alpine: { ...LIGHT, sheets: alpine, signSheets: alpineSign, hanging: { shape: "star", fills: ["#ffd66b", "#f0b63c"], cap: "#ffd66b" } },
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

/** What hangs over a cover: two honeycomb paper decorations, or a cloth. */
export function SceneHangings({ theme }: { theme: PageTheme }) {
  const { hanging, valance } = SCENE_LOOKS[theme];
  if (valance) return <div aria-hidden="true" class="valance">{valance}</div>;
  if (!hanging) return null;
  return (
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-[4%] md:px-[12%]">
      <div class="hanging h-28 md:h-52"><Honeycomb {...hanging} /></div>
      <div class="hanging h-24 md:h-36"><Honeycomb {...hanging} /></div>
    </div>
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
