// Writes src/theme-tints.css from src/domain/theme-tints.ts: a daisyUI palette for every theme that comes in several colors, and what each color changes.
import { join } from "node:path";
import { isPageTheme, PAGE_THEME_NAMES } from "../src/domain/themes";
import { tintSpec, tintsOf } from "../src/domain/theme-tints";
import { contrast } from "../src/domain/design/checks";

const [LIGHT, DARK] = ["#fffaf0", "#1f1a1c"];
const readableOn = (ground: string) => (contrast(ground, LIGHT) >= contrast(ground, DARK) ? LIGHT : DARK);

type Spec = NonNullable<ReturnType<typeof tintSpec>>;

const colors = (t: Spec) => [
  ["base-100", t.paper], ["base-200", t.sky], ["base-300", t.edge], ["base-content", t.ink],
  ["primary", t.main], ["primary-content", readableOn(t.main)], ["secondary", t.second], ["secondary-content", readableOn(t.second)],
  ["accent", t.accent], ["accent-content", readableOn(t.accent)], ["neutral", t.deep], ["neutral-content", "#fffaf0"],
].map(([name, value]) => `  --color-${name}: ${value};`);
const drawn = (t: Spec) => Object.entries(t.draw).map(([name, value]) => `  --d-${name}: ${value};`);
const FIXED = `  --color-info: oklch(65% 0.12 240);
  --color-info-content: oklch(98% 0.01 240);
  --color-success: oklch(62% 0.13 155);
  --color-success-content: oklch(98% 0.01 155);
  --color-warning: oklch(80% 0.14 75);
  --color-warning-content: oklch(28% 0.05 70);
  --color-error: oklch(58% 0.2 27);
  --color-error-content: oklch(98% 0.01 27);
  --radius-selector: 1rem;
  --radius-field: 0.5rem;
  --radius-box: 0.75rem;
  --size-selector: 0.25rem;
  --size-field: 0.25rem;
  --border: 1px;
  --depth: 0;
  --noise: 0;`;

const parts = ["/* Written by scripts/render-tints.ts from src/domain/theme-tints.ts. Change that file, not this one. */"];
for (const theme of PAGE_THEME_NAMES.filter(isPageTheme)) {
  const [own, ...others] = tintsOf(theme);
  const first = tintSpec(theme, own);
  if (!first) continue;
  parts.push(`@plugin "daisyui/theme" {\n  name: "${theme}";\n  color-scheme: light;\n${colors(first).join("\n")}\n${FIXED}\n}`, `[data-theme="${theme}"] {\n${drawn(first).join("\n")}\n}`);
  for (const name of others) {
    const spec = tintSpec(theme, name);
    if (spec) parts.push(`[data-theme="${theme}"][data-tint="${name}"] {\n${[...colors(spec), ...drawn(spec)].join("\n")}\n}`);
  }
}
await Bun.write(join(import.meta.dir, "../src/theme-tints.css"), `${parts.join("\n\n")}\n`);
