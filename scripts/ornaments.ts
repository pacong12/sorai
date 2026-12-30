import { FRAME_EDGE, type KitName, KITS, type OrnamentPart } from "../src/domain/design/ornaments";
import type { PageTheme } from "../src/domain/themes";
import { inTint, tintOf } from "../src/domain/theme-tints";
import { bodyOf } from "../src/views/scenes/body";

/** The middle of a template's drawing. Its heading, band and ending are whole pictures already. */
const cut = (drawing: string, box: string) => drawing.replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">`);

/** T-128: one ornament of a template as a picture by itself, in fixed colors. */
export function ornamentPicture(kit: KitName, part: OrnamentPart): string {
  const { theme, frame, ...rest } = KITS[kit];
  const name = theme as PageTheme;
  const body = bodyOf(name);
  if (!body) throw new Error(`No drawings for ${theme}`);
  const draw = () => {
    if (part === "frame") {
      const { art, over, box = "" } = body.frames[frame.of];
      const [x = 0, y = 0, w = 0] = box.split(" ").map(Number);
      // Some are drawn over another width than 300.
      const s = w / 300;
      const { window } = frame;
      const at = { x: x + (window.x / 100) * w, y: y + (window.y / 100) * frame.h * s, w: (window.w / 100) * w, h: (window.h / 100) * frame.h * s };
      // A little under the edge of the frame, or a thin line of the ground would show around the photo.
      const r = window.shape === "rect" ? 0 : at.w / 2;
      const hole = window.shape === "circle" ? `<circle cx="${at.x + r}" cy="${at.y + r}" r="${r - 1}"/>` : `<path d="M${at.x + 1} ${at.y + at.h - 1}V${at.y + r + 1}${r ? `A${r - 1} ${r - 1} 0 0 1 ${at.x + at.w - 1} ${at.y + r + 1}` : `H${at.x + at.w - 1}`}V${at.y + at.h - 1}Z"/>`;
      const edge = FRAME_EDGE * s;
      const [left, top, wide, tall] = [x - edge, y - edge, w + 2 * edge, frame.h * s + 2 * edge];
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${wide} ${tall}">${art ? `<mask id="opening" maskUnits="userSpaceOnUse" x="${left}" y="${top}" width="${wide}" height="${tall}"><rect x="${left}" y="${top}" width="${wide}" height="${tall}" fill="#fff"/>${hole}</mask><g mask="url(#opening)">${String(art)}</g>` : ""}${over ? String(over) : ""}</svg>`;
    }
    const drawing = String({ divider: body.heading, band: body.band, scene: body.ending }[part]);
    const [x = 0, y = 0, w = 0, h = 0] = (/viewBox="([^"]+)"/.exec(drawing)?.[1] ?? "").split(" ").map(Number);
    if (part === "divider") return cut(drawing, `${x + w / 2 - h / 0.48} ${y} ${h / 0.24} ${h}`);
    return cut(drawing, part === "scene" ? `${x} ${y} ${w} ${h}` : `${x + w / 2 - h / 0.14} ${y} ${h / 0.07} ${h}`);
  };
  const picture = inTint(draw(), name, tintOf(name, "tint" in rest ? rest.tint : null));
  const [unknown] = /var\(--[^,)]+\)|currentColor/.exec(picture) ?? [];
  if (unknown) throw new Error(`${kit}-${part} asks the page for a color: ${unknown}`);
  // Classes only mean something on a page.
  return picture.replace(/ class="[^"]*"/g, "").replace(/var\(--[^,)]+,\s*([^)]+)\)/g, "$1");
}
