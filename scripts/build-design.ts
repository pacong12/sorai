// Fonts and pictures for the cards people draw themselves (T-103), copied from packages so that nothing is fetched from another site.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EMOJI_NAMES } from "../src/domain/design/decor";
import { DESIGN_FONTS } from "../src/domain/design/fonts";
import { KIT_NAMES, ORNAMENT_PARTS } from "../src/domain/design/ornaments";
import { ornamentPicture } from "./ornaments";

const ROOT = join(import.meta.dir, "..");
const FONTS = join(ROOT, "public/assets/fonts");
const DECOR = join(ROOT, "public/assets/decor");
mkdirSync(FONTS, { recursive: true });
mkdirSync(DECOR, { recursive: true });

/** The package's own rules, with its slices per script, but only the modern file and at our address. */
function fontCss(name: string, weight: number): string {
  const folder = join(ROOT, "node_modules/@fontsource", name);
  const css = readFileSync(join(folder, `${weight}.css`), "utf8");
  for (const [, file = ""] of css.matchAll(/url\(\.\/files\/([\w-]+\.woff2)\)/g)) copyFileSync(join(folder, "files", file), join(FONTS, file));
  return css
    .replace(/, url\(\.\/files\/[\w-]+\.woff\) format\('woff'\)/g, "")
    .replaceAll("./files/", "/assets/fonts/")
    .replace(/\/\*.*?\*\/\s*/g, "")
    .replace(/\s*\n\s*/g, "");
}

// One style sheet per font: the slices of a Chinese font alone take 100 KB to list.
for (const { package: name, bold } of Object.values(DESIGN_FONTS)) {
  copyFileSync(join(ROOT, "node_modules/@fontsource", name, "LICENSE"), join(FONTS, `${name}.LICENSE.txt`));
  await Bun.write(join(FONTS, `${name}.css`), [fontCss(name, 400), ...(bold ? [fontCss(name, 700)] : [])].join("\n"));
}
copyFileSync(join(ROOT, "src/design.css"), join(ROOT, "public/assets/design.css"));

const { icons } = JSON.parse(readFileSync(join(ROOT, "node_modules/@iconify-json/fluent-emoji-flat/icons.json"), "utf8")) as { icons: Record<string, { body: string } | undefined> };
for (const name of EMOJI_NAMES) {
  const icon = icons[name];
  if (!icon) throw new Error(`No picture ${name}`);
  await Bun.write(join(DECOR, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${icon.body}</svg>`);
}
await Bun.write(join(DECOR, "LICENSE.txt"), "Fluent Emoji (flat), copyright Microsoft Corporation, MIT License: https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE\n");

// Our own, from the drawings of the templates.
for (const kit of KIT_NAMES) for (const part of ORNAMENT_PARTS) await Bun.write(join(DECOR, `${kit}-${part}.svg`), ornamentPicture(kit, part));
