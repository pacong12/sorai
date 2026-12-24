import type { SceneTheme } from "../../domain/themes";
import { SCENES } from "../../domain/themes";
import { arab, china, india, japan, korea } from "./asia";
import { alpine, france, mexico, portugal } from "./europe-americas";
import { Honeycomb, type Hanging, type Sheet } from "./kit";
import { bali, jawa, melayu } from "./southeast-asia";

type SceneLook = {
  sheets: Sheet[];
  /** Background and text of the cover; the sheets stand in front of it. */
  cover: string;
  title: string;
  hanging?: Hanging;
};

const LIGHT = { cover: "bg-base-200 text-base-content", title: "text-primary" };

export const SCENE_LOOKS: Record<SceneTheme, SceneLook> = {
  jawa: { ...LIGHT, sheets: jawa },
  bali: { ...LIGHT, sheets: bali, hanging: { shape: "ball", fills: ["#fff3d6", "#f6c445"], cap: "#8f3a2b" } },
  melayu: { ...LIGHT, sheets: melayu },
  japan: { ...LIGHT, sheets: japan, hanging: { shape: "lantern", fills: ["#e4475b", "#c9303f"], cap: "#2f2a33" } },
  china: { cover: "bg-primary text-primary-content", title: "text-secondary", sheets: china, hanging: { shape: "lantern", fills: ["#ff5a45", "#e23a2e"], cap: "#f2c14e" } },
  korea: { ...LIGHT, sheets: korea },
  india: { cover: "bg-primary text-primary-content", title: "text-secondary", sheets: india, hanging: { shape: "ball", fills: ["#ff8a1f", "#ffc233"], cap: "#f7b733" } },
  arab: { ...LIGHT, sheets: arab, hanging: { shape: "fanous", fills: ["#f6d98a", "#d69a35"], cap: "#fff3cf" } },
  portugal: { ...LIGHT, sheets: portugal },
  mexico: { ...LIGHT, sheets: mexico },
  france: { ...LIGHT, sheets: france },
  alpine: { ...LIGHT, sheets: alpine, hanging: { shape: "star", fills: ["#ffd66b", "#f0b63c"], cap: "#ffd66b" } },
};

const STAGE = "-450 0 900 520";

/** The standing part of a scene. Decorative: the names and the occasion are always text. */
export function SceneStage({ theme, class: extra = "" }: { theme: SceneTheme; class?: string }) {
  const { sheets } = SCENE_LOOKS[theme];
  return (
    <div aria-hidden="true" data-scene={SCENES[theme].depth} class={`scene ${extra}`}>
      <div class="scene-world">
        {sheets.map(({ depth, art }) => (
          <svg viewBox={STAGE} preserveAspectRatio="xMidYMax meet" data-depth={depth} class="scene-sheet">
            {art}
          </svg>
        ))}
      </div>
    </div>
  );
}

/** Two honeycomb paper decorations in the upper corners of a 3D cover. */
export function SceneHangings({ theme }: { theme: SceneTheme }) {
  const { hanging } = SCENE_LOOKS[theme];
  if (!hanging) return null;
  return (
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-[4%] md:px-[12%]">
      <div class="hanging h-28 md:h-52"><Honeycomb {...hanging} /></div>
      <div class="hanging h-24 md:h-36"><Honeycomb {...hanging} /></div>
    </div>
  );
}

/** All sheets in one still picture, for the template picker and the flat covers on the landing page. */
export function SceneThumbnail({ theme, background }: { theme: SceneTheme; background: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-260 -130 520 650">
      <rect x="-260" y="-130" width="520" height="650" fill={background} />
      {SCENE_LOOKS[theme].sheets.map(({ art }) => art)}
    </svg>
  );
}
