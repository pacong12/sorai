import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contrast } from "../src/domain/design/checks";
import { inTint, TINT_NAMES, tintOf, tintSpec, tintsOf } from "../src/domain/theme-tints";
import { PAGE_THEME_NAMES, scenePicture } from "../src/domain/themes";
import { LOCALES, type Locale } from "../src/i18n/locales";
import { tintTexts } from "../src/i18n/tint-names";
import { SCENE_LOOKS, SceneThumbnail } from "../src/views/scenes";
import { createHarness, type Harness } from "./harness";

const SLOW_MS = 60_000;
const READABLE = 4.5;
setDefaultTimeout(SLOW_MS);
let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const TINTED = PAGE_THEME_NAMES.filter((theme) => tintsOf(theme).length > 0);
const looks = TINTED.flatMap((theme) => tintsOf(theme).map((tint) => [theme, tint] as const));
const templateId = async (code: string) => (await h.db.prepare("SELECT id FROM templates WHERE code = ?").bind(code).first<{ id: number }>())?.id ?? 0;

describe("T-121 themes in several colors", () => {
  test.each(looks)("%s in %s stays readable", (theme, tint) => {
    const spec = tintSpec(theme, tint);
    if (!spec) throw new Error("no such color");
    const onCover = SCENE_LOOKS[theme].cover.includes("bg-primary") ? contrast(spec.second, spec.main) : contrast(spec.main, spec.sky);
    for (const value of [onCover, contrast(spec.main, spec.paper), contrast(spec.ink, spec.paper)]) expect(value).toBeGreaterThanOrEqual(READABLE);
  });

  test("every color changes the drawing, leaves no name behind, and is in the stylesheet", () => {
    const css = readFileSync(join(import.meta.dir, "../src/theme-tints.css"), "utf8");
    for (const theme of TINTED) {
      const drawing = String(SceneThumbnail({ theme, occasion: "wedding", background: "#ffffff" }));
      const pictures = tintsOf(theme).map((tint) => inTint(drawing, theme, tint));
      expect(new Set(pictures).size).toBe(pictures.length);
      for (const picture of pictures) expect(picture).not.toContain("var(--d-");
      for (const tint of tintsOf(theme).slice(1)) expect(css).toContain(`[data-theme="${theme}"][data-tint="${tint}"]`);
      expect(css).toContain(tintSpec(theme, tintsOf(theme)[0])?.main ?? "missing");
    }
  });

  test("an unknown color falls back to the theme's own, and pictures are named after it", () => {
    expect([tintOf("velvet", "neon"), tintOf("velvet", "navy"), tintOf("roses", "navy")]).toEqual(["burgundy", "navy", undefined]);
    expect([scenePicture("velvet", "wedding", ""), scenePicture("velvet", "wedding", "navy"), scenePicture("roses", "wedding", "navy")]).toEqual(["velvet", "velvet-navy", "roses"]);
  });

  test("every color has its own name in every language", () => {
    for (const locale of Object.keys(LOCALES) as Locale[]) {
      const { label, names } = tintTexts(locale);
      expect(label).not.toBe("");
      expect(new Set(TINT_NAMES.map((name) => names[name])).size).toBe(TINT_NAMES.length);
    }
  });

  test("the demo and the template page show the color that was asked for", async () => {
    expect(await (await h.request("/demo/wedding/velvet/scroll?tint=navy")).text()).toContain('data-tint="navy"');
    expect(await (await h.request("/demo/wedding/velvet/scroll?tint=neon")).text()).toContain('data-tint="burgundy"');
    expect(await (await h.request("/demo/wedding/roses/scroll?tint=navy")).text()).not.toContain("data-tint=");
    const page = await (await h.request("/catalog/wedding/invitation-velvet?tint=navy")).text();
    expect(page).toContain('src="/demo/wedding/velvet/scroll?tint=navy"');
    expect(page).toMatch(/\/app\/pages\/new\?[^"]*tint=navy/);
  });

  test("an owner starts with a color, changes it, and a copy keeps it", async () => {
    const cookie = await h.signUp("warna@example.com");
    const id = await templateId("invitation-sealed-letter");
    const { id: pageId } = await (await h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug: "warna-surat", templateId: id, tint: "blue" } })).json<{ id: number }>();
    const saved = async (slug = "warna-surat") => (await h.db.prepare("SELECT tint FROM pages WHERE slug = ?").bind(slug).first<{ tint: string }>())?.tint;
    expect(await saved()).toBe("blue");
    const editor = `/api/v1/pages/${pageId}`;
    const change = (body: Record<string, unknown>) => h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: id, ...body } });
    expect((await change({ tint: "burgundy" })).status).toBe(200);
    expect(await saved()).toBe("burgundy");
    // A name from the browser never reaches the page unless the theme knows it.
    await change({ tint: '"><script>' });
    expect(await saved()).toBe("olive");
    await change({ tint: "black" });
    expect((await h.request(`${editor}/duplicate`, { cookie, json: { slug: "warna-salinan" } })).status).toBeLessThan(300);
    expect(await saved("warna-salinan")).toBe("black");
  });
});
