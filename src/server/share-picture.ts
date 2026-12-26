import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import satori from "satori";
import { SHARE_SIZE, type ShareCard } from "../domain/share-card";

/** Rows of the sky above the drawing. */
const SKY_PX = 235;
const KEPT = 80;
/** Font size by length, so a long title still fits in two lines. */
const TITLE_SIZES = [
  [16, 104],
  [26, 80],
  [40, 62],
  [Number.POSITIVE_INFINITY, 50],
] as const;

type Node = { type: string; props: Record<string, unknown> };
const node = (type: string, style: Record<string, unknown>, children?: unknown, more: Record<string, unknown> = {}): Node => ({ type, props: { ...more, style: { display: "flex", ...style }, children } });

/** T-083: draws link previews with Satori and resvg, from the files of scripts/render-share.ts. null when they are not there. */
export function sharePictures(folder: string): ((card: ShareCard) => Promise<Uint8Array>) | null {
  if (!existsSync(join(folder, "colors.json"))) return null;
  const colors = JSON.parse(readFileSync(join(folder, "colors.json"), "utf8")) as Record<string, string>;
  const read = (name: string) => readFileSync(join(folder, name));
  const kept = new Map<string, Uint8Array>();
  let engine: Promise<void> | undefined;
  // One at a time: the server has one processor, and guests' pages come first.
  let queue: Promise<unknown> = Promise.resolve();

  async function draw({ theme, picture, nameFont, title, line }: ShareCard): Promise<Uint8Array> {
    engine ??= initWasm(read("resvg.wasm"));
    await engine;
    const size = TITLE_SIZES.find(([length]) => title.length <= length)?.[1] ?? 50;
    const words = [title && node("div", { fontFamily: nameFont, fontSize: size, lineHeight: 1.1, textAlign: "center", justifyContent: "center" }, title), line && node("div", { fontFamily: "modern", fontSize: 34, marginTop: 14 }, line)].filter(Boolean);
    const background = `data:image/png;base64,${read(`${picture}.png`).toString("base64")}`;
    const card = node("div", { width: "100%", height: "100%", color: colors[theme] }, [
      node("img", { position: "absolute", left: 0, top: 0, ...SHARE_SIZE }, undefined, { src: background, ...SHARE_SIZE }),
      node("div", { position: "relative", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", height: SKY_PX, padding: "16px 80px 0" }, words),
    ]);
    const fonts = [...new Set([nameFont, "modern"])].map((name) => ({ name, data: read(`${name}.woff`), weight: 400 as const, style: "normal" as const }));
    const svg = await satori(card as unknown as Parameters<typeof satori>[0], { ...SHARE_SIZE, fonts });
    const drawing = new Resvg(svg);
    const image = drawing.render();
    const png = image.asPng();
    image.free();
    drawing.free();
    return png;
  }

  return (card) => {
    const key = JSON.stringify(card);
    const next = queue.then(async () => {
      const png = kept.get(key) ?? (await draw(card));
      // The newest stay; Map keeps the order they came in.
      kept.delete(key);
      kept.set(key, png);
      const oldest = kept.keys().next().value;
      if (kept.size > KEPT && oldest !== undefined) kept.delete(oldest);
      return png;
    });
    queue = next.catch(() => undefined);
    return next;
  };
}
