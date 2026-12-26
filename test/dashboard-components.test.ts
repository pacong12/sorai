import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const WEB = join(import.meta.dir, "..", "web", "src");
// `render={<button …>}` hands the element to a shadcn component, which styles it.
const RAW_CONTROL = /(?<!render=\{)<(input|select|textarea|button|label|fieldset|legend|table|dialog|details|progress)[\s>]/g;

test("dashboard screens build controls from shadcn components, not raw HTML", () => {
  const found: string[] = [];
  for (const path of readdirSync(WEB, { recursive: true, encoding: "utf8" })) {
    if (!path.endsWith(".tsx") || path.startsWith(join("components", "ui"))) continue;
    for (const match of readFileSync(join(WEB, path), "utf8").matchAll(RAW_CONTROL)) found.push(`${path}: ${match[0]}`);
  }
  expect(found).toEqual([]);
});

test("dates, lists, files and sound do not open the browser's own controls", () => {
  const found: string[] = [];
  for (const path of readdirSync(WEB, { recursive: true, encoding: "utf8" })) {
    if (!path.endsWith(".tsx") || path.startsWith(join("components", "ui"))) continue;
    for (const match of readFileSync(join(WEB, path), "utf8").matchAll(/type="(date|datetime-local|color)"|ui\/native-select|<audio[^>]*\bcontrols\b/g)) found.push(`${path}: ${match[0]}`);
  }
  expect(found).toEqual([]);
});

test("T-073: the Google button shows its mark in Google's four colours", () => {
  const source = readFileSync(join(WEB, "components", "social-buttons.tsx"), "utf8");
  for (const color of ["#EA4335", "#4285F4", "#FBBC05", "#34A853"]) expect(source).toContain(color);
});
