// Turns the carving of src/views/scenes/carving.ts into relief for the 3D tour (src/client/tours/gebyok.ts): one picture per panel in public/assets/gebyok.
// Red and green are the way a spot faces, blue is how high it stands; nothing (blue 0) is a hole. Run it after changing the carving; needs ffmpeg.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { border, crest, frieze, tree, type Wood } from "../src/views/scenes/carving";

const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "public/assets/gebyok");
const wood: Wood = { raised: "#fff", cut: "#000" };
/** `round` is how far in from its edge the wood is still sloping, in pixels. */
const PANELS: Record<string, { w: number; h: number; round: number; art: string }> = {
  door: { w: 512, h: 1024, round: 11, art: tree(wood, 512, 1024, 3) },
  foot: { w: 512, h: 384, round: 11, art: tree(wood, 512, 384, 1) },
  frieze: { w: 1280, h: 226, round: 8, art: frieze(wood, 1280, 226, 6) },
  crest: { w: 1152, h: 480, round: 10, art: crest(wood, 1152, 480, "crest") },
  frame: { w: 512, h: 666, round: 8, art: border(wood, 512, 666, 74) },
};
const FAR = 1e9;
const SLOPE = 2.6;

/** How far every spot is from the nearest hole (Felzenszwalb and Huttenlocher). */
function distances(solid: Uint8Array, w: number, h: number): Float32Array {
  const field = Float32Array.from(solid, (value) => (value ? FAR : 0));
  const size = Math.max(w, h);
  const [line, at, edge] = [new Float32Array(size), new Int32Array(size), new Float32Array(size + 1)];
  const pass = (from: number, stride: number, count: number) => {
    for (let i = 0; i < count; i++) line[i] = field[from + i * stride] ?? 0;
    let k = 0;
    at[0] = 0;
    edge[0] = -FAR;
    edge[1] = FAR;
    const meet = (q: number, p: number) => ((line[q] ?? 0) + q * q - (line[p] ?? 0) - p * p) / (2 * q - 2 * p);
    for (let q = 1; q < count; q++) {
      let s = meet(q, at[k] ?? 0);
      while (k > 0 && s <= (edge[k] ?? 0)) s = meet(q, at[--k] ?? 0);
      at[++k] = q;
      edge[k] = s;
      edge[k + 1] = FAR;
    }
    k = 0;
    for (let q = 0; q < count; q++) {
      while ((edge[k + 1] ?? FAR) < q) k++;
      const p = at[k] ?? 0;
      field[from + q * stride] = (q - p) ** 2 + (line[p] ?? 0);
    }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  return field.map(Math.sqrt);
}

await initWasm(readFileSync(join(ROOT, "node_modules/@resvg/resvg-wasm/index_bg.wasm")));
mkdirSync(OUT, { recursive: true });
for (const [name, { w, h, round, art }] of Object.entries(PANELS)) {
  const drawn = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#000"/>${art}</svg>`).render().pixels;
  const far = distances(Uint8Array.from({ length: w * h }, (_, i) => ((drawn[i * 4] ?? 0) > 127 ? 1 : 0)), w, h);
  const height = far.map((d) => Math.sqrt(1 - (1 - Math.min(1, d / round)) ** 2));
  const near = (x: number, y: number) => height[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))] ?? 0;
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [nx, ny] = [(near(x - 1, y) - near(x + 1, y)) * SLOPE, (near(x, y + 1) - near(x, y - 1)) * SLOPE];
      const long = Math.hypot(nx, ny, 1);
      out.set([(nx / long / 2 + 0.5) * 255, (ny / long / 2 + 0.5) * 255, near(x, y) * 255], (y * w + x) * 3);
    }
  const file = join(OUT, `${name}.jpg`);
  const ffmpeg = Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-i", "-", "-pix_fmt", "yuvj444p", "-q:v", "8", file], { stdin: out });
  if (!ffmpeg.success) throw new Error(ffmpeg.stderr.toString());
  console.log(name, Math.round(Bun.file(file).size / 1024), "KB");
}
