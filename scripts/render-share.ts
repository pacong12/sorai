// Prepares what src/server/share-picture.ts needs to draw link previews: a wide picture of every template, the letters and the drawing engine.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { NAME_FONT_CODES, type NameFont } from "../src/domain/name-fonts";
import { SHARE_SIZE } from "../src/domain/share-card";
import { PAGE_THEME_NAMES, scenePicture, signOccasion } from "../src/domain/themes";
import { tintOf, tintSpec, tintsOf } from "../src/domain/theme-tints";
import { SCENE_LOOKS } from "../src/views/scenes";

const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "dist/share");
const FONT_FILES: Record<NameFont, string> = {
  classic: "dm-serif-display/files/dm-serif-display-latin-400-normal.woff",
  script: "great-vibes/files/great-vibes-latin-400-normal.woff",
  elegant: "playfair-display/files/playfair-display-latin-500-normal.woff",
  slender: "cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff",
  modern: "josefin-sans/files/josefin-sans-latin-500-normal.woff",
  playful: "fredoka/files/fredoka-latin-500-normal.woff",
};
/** The scene stands on the lower edge; the sky above it is for the names. */
const VIEW = { x: -762, y: -280, width: 1524, height: 800 };

mkdirSync(OUT, { recursive: true });
const engine = join(ROOT, "node_modules/@resvg/resvg-wasm/index_bg.wasm");
copyFileSync(engine, join(OUT, "resvg.wasm"));
for (const code of NAME_FONT_CODES) copyFileSync(join(ROOT, "node_modules/@fontsource", FONT_FILES[code]), join(OUT, `${code}.woff`));

const palettes = readFileSync(join(ROOT, "src/themes.css"), "utf8").split('name: "');
const colors: Record<string, string> = {};
await initWasm(readFileSync(engine));
for (const theme of PAGE_THEME_NAMES) {
  const token = SCENE_LOOKS[theme].title.replace("text-", "");
  for (const tint of tintOf(theme, "") ? tintsOf(theme) : [undefined]) {
    const spec = tintSpec(theme, tint);
    const color = spec ? spec[token === "secondary" ? "second" : "main"] : palettes.find((part) => part.startsWith(`${theme}"`))?.match(new RegExp(`--color-${token}: (#[0-9a-f]{6});`))?.[1];
    if (!color) throw new Error(`No hex color ${token} in theme ${theme}`);
    for (const picture of new Set([scenePicture(theme, "", tint), scenePicture(theme, signOccasion(theme) ?? "", tint)])) {
      colors[picture] = color;
      const svg = readFileSync(join(ROOT, `public/assets/scenes/${picture}.svg`), "utf8")
        .replace(/viewBox="[^"]*"/, `viewBox="${Object.values(VIEW).join(" ")}"`)
        .replace(/<rect x="-?\d+" y="-?\d+" width="\d+" height="\d+"/, `<rect x="${VIEW.x}" y="${VIEW.y}" width="${VIEW.width}" height="${VIEW.height}"`)
        // The engine knows no CSS variables; each one comes with its color.
        .replace(/var\(--[\w-]+, ([^()]+)\)/g, "$1");
      writeFileSync(join(OUT, `${picture}.png`), new Resvg(svg, { fitTo: { mode: "width", value: SHARE_SIZE.width } }).render().asPng());
    }
  }
}
writeFileSync(join(OUT, "colors.json"), JSON.stringify(colors));
