// Writes the landing page drawings and the page theme pictures for the React app, which cannot use hono/jsx components or daisyUI themes.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PAGE_THEME_NAMES, scenePicture, signOccasion } from "../src/domain/themes";
import { inTint, tintOf, tintSpec, tintsOf } from "../src/domain/theme-tints";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "../src/views/marketing/motifs";
import { SCENE_LOOKS, SceneThumbnail } from "../src/views/scenes";

const OUT = join(import.meta.dir, "../web/src/assets/art");
const themes = ["themes.css", "styles.css"].map((file) => readFileSync(join(import.meta.dir, "../src", file), "utf8")).join("\n");

function themeColor(theme: string, token: string): string {
  const block = themes.split('name: "').find((part) => part.startsWith(`${theme}"`));
  const value = block?.match(new RegExp(`--color-${token}: ([^;]+);`))?.[1];
  if (!value) throw new Error(`No color ${token} in theme ${theme}`);
  return value;
}

/** Turns class="fill-primary/40" into fill="oklch(…)" fill-opacity="0.4". */
function inlineColors(svg: string, theme: string): string {
  return svg.replace(/class="([^"]*)"/g, (_, classes: string) =>
    [...classes.matchAll(/(fill|stroke)-([a-z][a-z0-9-]*)(?:\/(\d+))?/g)]
      .map(([, property, token = "", opacity]) => `${property}="${themeColor(theme, token)}"${opacity ? ` ${property}-opacity="${Number(opacity) / 100}"` : ""}`)
      .join(" "),
  );
}

mkdirSync(OUT, { recursive: true });
for (const occasion of Object.keys(OCCASION_LOOKS) as OccasionKey[]) {
  const { theme, ground } = OCCASION_LOOKS[occasion];
  const svg = inlineColors(String(OccasionArt({ occasion })), theme);
  const background = `<rect width="240" height="160" fill="${themeColor(theme, ground.replace("bg-", ""))}"/>`;
  await Bun.write(join(OUT, `${occasion}.svg`), svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"').replace(/(<svg[^>]*>)/, `$1${background}`));
}

const sceneFolders = [join(OUT, "../scenes"), join(import.meta.dir, "../public/assets/scenes")];
for (const folder of sceneFolders) mkdirSync(folder, { recursive: true });
for (const theme of PAGE_THEME_NAMES) {
  const dark = SCENE_LOOKS[theme].cover.includes("bg-primary");
  for (const tint of tintOf(theme, "") ? tintsOf(theme) : [undefined]) {
    const spec = tintSpec(theme, tint);
    const background = spec ? spec[dark ? "main" : "sky"] : themeColor(theme, dark ? "primary" : "base-200");
    for (const occasion of new Set(["", signOccasion(theme) ?? ""])) {
      const picture = inTint(String(SceneThumbnail({ theme, occasion, background })), theme, tint);
      for (const folder of sceneFolders) await Bun.write(join(folder, `${scenePicture(theme, occasion, tint)}.svg`), picture);
    }
  }
}
