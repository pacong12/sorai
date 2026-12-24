// Writes the landing page drawings as standalone SVG files for the React app, which cannot use hono/jsx components.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "../src/views/marketing/motifs";

const SHOWN: readonly OccasionKey[] = ["wedding", "eid_fitr", "birthday", "lunar_new_year", "graduation", "thank_you"];
const OUT = join(import.meta.dir, "../web/src/assets/art");
const themes = readFileSync(join(import.meta.dir, "../src/themes.css"), "utf8");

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
for (const occasion of SHOWN) {
  const { theme, ground } = OCCASION_LOOKS[occasion];
  const svg = inlineColors(String(OccasionArt({ occasion })), theme);
  const background = `<rect width="240" height="160" fill="${themeColor(theme, ground.replace("bg-", ""))}"/>`;
  await Bun.write(join(OUT, `${occasion}.svg`), svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"').replace(/(<svg[^>]*>)/, `$1${background}`));
}
