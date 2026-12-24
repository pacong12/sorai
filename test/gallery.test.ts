import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { GALLERY_LAYOUTS, mosaicTiles, type Tile } from "../src/domain/gallery";
import { PAGE_THEME_NAMES } from "../src/domain/themes";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const text = async (path: string) => (await h.request(path)).text();
const count = (html: string, part: RegExp) => html.match(part)?.length ?? 0;
const layoutOf = async (slug: string) => (await h.db.prepare("SELECT gallery_layout AS layout FROM pages WHERE slug = ?").bind(slug).first<{ layout: string }>())?.layout;

/** Places tiles the way CSS grid does by default, and returns the cells left empty before the last one. */
function holes(tiles: readonly Tile[], columns: number): number {
  const taken = new Set<string>();
  let row = 0;
  let column = 0;
  for (const tile of tiles) {
    const width = tile === "big" || tile === "wide" || (tile === "full" && columns === 2) ? 2 : tile === "full" ? columns : 1;
    const height = tile === "big" || (tile === "full" && columns === 4) ? 2 : 1;
    const cells = () => Array.from({ length: width * height }, (_, i) => `${row + Math.floor(i / width)}:${column + (i % width)}`);
    while (column + width > columns || cells().some((cell) => taken.has(cell))) {
      column++;
      if (column >= columns) [row, column] = [row + 1, 0];
    }
    for (const cell of cells()) taken.add(cell);
  }
  const rows = Math.max(...[...taken].map((cell) => Number(cell.split(":")[0]))) + 1;
  return rows * columns - taken.size;
}

describe("T-040 photo layouts", () => {
  test("a mosaic has a tile for every photo and no holes on a wide screen", () => {
    expect(mosaicTiles(0)).toEqual([]);
    for (let photos = 1; photos <= 200; photos++) {
      const tiles = mosaicTiles(photos);
      expect(tiles.length).toBe(photos);
      expect([photos, holes(tiles, 4)]).toEqual([photos, 0]);
      expect([photos, holes(tiles, 2)]).toEqual([photos, 0]);
    }
  });

  test("every theme mounts the photos in every layout, on a long page, in a story and in a book", async () => {
    for (const theme of PAGE_THEME_NAMES) {
      const html = await text(`/demo/wedding/${theme}/scroll?gallery=grid`);
      expect(count(html, /class="photo-card/g)).toBe(4);
      expect(count(html, /<svg viewBox="-50 -50 100 100"/g)).toBeGreaterThanOrEqual(8);
    }
    const marks = { grid: "gallery-grid", mosaic: "tile-big", reel: "data-reel", spotlight: 'data-turns="spotlight"', stack: 'data-turns="stack"' };
    for (const layout of GALLERY_LAYOUTS) expect(await text(`/demo/wedding/roses/scroll?gallery=${layout}`)).toContain(marks[layout]);
    for (const path of ["/demo/birthday/party/story", "/demo/wedding/roses/book"]) {
      expect(count(await text(`${path}?gallery=stack`), /photo-page-stack/g)).toBeGreaterThanOrEqual(3);
      expect(count(await text(`${path}?gallery=mosaic`), /class="photo-page /g)).toBe(1);
      expect(await text(`${path}?gallery=grid`)).toContain('class="photo-card');
    }
    expect((await h.request("/demo/wedding/roses/scroll?gallery=nope")).status).toBe(200);
  });

  test("the owner picks a layout, which is copied with the page and closed to strangers", async () => {
    const cookie = await h.signUp("susunan@example.com");
    const editor = await h.createPage(cookie, "wedding", "susunan-nikah");
    expect(await layoutOf("susunan-nikah")).toBe("spotlight");
    const pick = (layout: string, as = cookie) => h.request(`${editor}/gallery-layout`, { method: "PUT", cookie: as, json: { layout } });
    expect(await outcome(pick("collage"))).toBe("invalid_input");
    expect(await outcome(pick("reel"))).toBe("ok");
    expect(await layoutOf("susunan-nikah")).toBe("reel");
    await h.request(`${editor}/duplicate`, { cookie, json: { slug: "susunan-nikah-2" } });
    expect(await layoutOf("susunan-nikah-2")).toBe("reel");
    expect((await h.request(previewOf(editor), { cookie })).status).toBe(200);
    expect((await pick("grid", await h.signUp("susunan-lain@example.com"))).status).toBe(404);
    expect(await layoutOf("susunan-nikah")).toBe("reel");
  });
});
