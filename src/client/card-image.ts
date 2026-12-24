import { IMAGE_SIZES, isImageShape, PAPER_SIZES, type ImageMessage } from "../domain/card-image";
import { BLEED_MM, picturePdf, rgbRows } from "../domain/pdf";

/** Paints the card on this page on a canvas and hands the file to the dashboard around it. The browser does the work, so a picture costs the server nothing. */
const SMALLEST_TEXT = 8;
/** Frames draw stars and flowers outside their own box. */
const BLEED = 0.4;
const PREVIEW_WIDTH = 840;

type Box = { x: number; y: number; width: number; height: number };
type Painter = { ctx: CanvasRenderingContext2D; scale: number };

const SHAPES = "path,circle,ellipse,rect,line,polyline,polygon,g,svg,stop,use";

/** A drawing on its own does not know the page's styles, so the colours they give it are written into it. */
function standalone(svg: SVGSVGElement): SVGSVGElement {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const copies = copy.querySelectorAll<SVGElement>("*");
  for (const [index, node] of svg.querySelectorAll<SVGElement>("*").entries()) {
    const target = copies[index];
    if (!target || !node.matches(SHAPES)) continue;
    const style = getComputedStyle(node);
    if (style.display === "none") target.setAttribute("display", "none");
    else target.removeAttribute("display");
    for (const name of ["fill", "stroke", "stop-color"]) {
      if (name === "stop-color" ? node.localName === "stop" : node.localName !== "stop") target.setAttribute(name, style.getPropertyValue(name).replaceAll('"', "'"));
    }
  }
  return copy;
}

async function paintDrawing({ ctx, scale }: Painter, svg: SVGSVGElement, box: Box): Promise<void> {
  const bleed = getComputedStyle(svg).overflow === "visible" ? Math.max(box.width, box.height) * BLEED : 0;
  const inner = standalone(svg);
  for (const [name, value] of Object.entries({ x: bleed, y: bleed, width: box.width, height: box.height })) inner.setAttribute(name, String(value));
  if (bleed) inner.setAttribute("overflow", "visible");
  const width = box.width + bleed * 2;
  const height = box.height + bleed * 2;
  const sheet = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sheet.setAttribute("viewBox", `0 0 ${width} ${height}`);
  sheet.setAttribute("width", String(Math.ceil(width * scale)));
  sheet.setAttribute("height", String(Math.ceil(height * scale)));
  sheet.append(inner);
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(sheet))}`;
  await picture.decode();
  ctx.drawImage(picture, box.x - bleed, box.y - bleed, width, height);
}

/** "50%", "12px" or "calc(100% - 12px)" as pixels along a side. */
function length(text: string, side: number): number {
  let total = 0;
  for (const [, sign, value, unit] of text.matchAll(/([+-]?)\s*(\d*\.?\d+)(%|px)?/g)) total += (sign === "-" ? -1 : 1) * Number(value) * (unit === "%" ? side / 100 : 1);
  return total;
}

function outline(style: CSSStyleDeclaration, { x, y, width, height }: Box): Path2D {
  const path = new Path2D();
  const polygon = /^polygon\((.*)\)$/.exec(style.clipPath)?.[1];
  if (polygon) {
    for (const [index, point] of polygon.split(/,(?![^(]*\))/).entries()) {
      const [left = "0", top = "0"] = point.trim().match(/calc\([^)]*\)|\S+/g) ?? [];
      const at = [x + length(left, width), y + length(top, height)] as const;
      if (index === 0) path.moveTo(...at);
      else path.lineTo(...at);
    }
    path.closePath();
    return path;
  }
  const radius = (corner: string) => {
    const [across = "0", down = across] = corner.split(" ");
    return { x: length(across, width), y: length(down, height) };
  };
  path.roundRect(x, y, width, height, [radius(style.borderTopLeftRadius), radius(style.borderTopRightRadius), radius(style.borderBottomRightRadius), radius(style.borderBottomLeftRadius)]);
  return path;
}

async function paintPhoto({ ctx }: Painter, photo: HTMLImageElement, origin: DOMRect): Promise<void> {
  await photo.decode();
  const style = getComputedStyle(photo);
  // The box before it is turned; a turned photo's own rectangle is larger.
  const parent = (photo.offsetParent ?? document.body).getBoundingClientRect();
  const box = { x: parent.x - origin.x + photo.offsetLeft, y: parent.y - origin.y + photo.offsetTop, width: photo.offsetWidth, height: photo.offsetHeight };
  const border = Number.parseFloat(style.borderTopWidth) || 0;
  const turn = Number.parseFloat(style.rotate) || 0;
  ctx.save();
  ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.translate(-box.width / 2, -box.height / 2);
  ctx.clip(outline(style, { x: 0, y: 0, width: box.width, height: box.height }));
  if (border) {
    ctx.fillStyle = style.borderTopColor;
    ctx.fillRect(0, 0, box.width, box.height);
  }
  const width = box.width - border * 2;
  const height = box.height - border * 2;
  const cover = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
  const [across = "50%", down = "50%"] = style.objectPosition.split(" ");
  const cutWidth = width / cover;
  const cutHeight = height / cover;
  ctx.drawImage(photo, length(across, photo.naturalWidth - cutWidth), length(down, photo.naturalHeight - cutHeight), cutWidth, cutHeight, border, border, width, height);
  ctx.restore();
}

/** Every line as the browser broke it, so each language keeps its own rules. */
function linesOf(node: Text): { text: string; rect: DOMRect }[] {
  const range = document.createRange();
  const lines: { start: number; end: number; top: number }[] = [];
  for (const { segment, index } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(node.data)) {
    range.setStart(node, index);
    range.setEnd(node, index + segment.length);
    const rect = range.getClientRects()[0];
    if (!rect || rect.width === 0) continue;
    const line = lines.at(-1);
    if (line && Math.abs(line.top - rect.top) < rect.height / 2) line.end = index + segment.length;
    else lines.push({ start: index, end: index + segment.length, top: rect.top });
  }
  return lines.map(({ start, end }) => {
    range.setStart(node, start);
    range.setEnd(node, end);
    return { text: node.data.slice(start, end), rect: range.getBoundingClientRect() };
  });
}

function paintText({ ctx }: Painter, node: Text, origin: DOMRect): void {
  const owner = node.parentElement;
  if (!owner || !node.data.trim()) return;
  const style = getComputedStyle(owner);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.direction = style.direction === "rtl" ? "rtl" : "ltr";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const { text, rect } of linesOf(node)) {
    const line = text.trimEnd();
    ctx.fillText(line, rect.x - origin.x, rect.y - origin.y + ctx.measureText(line).fontBoundingBoxAscent);
  }
}

/** A plain coloured shape, as some frames have behind the photo. */
function paintGround({ ctx }: Painter, style: CSSStyleDeclaration, box: Box): void {
  if (/^rgba\(.*, 0\)$|^transparent$/.test(style.backgroundColor)) return;
  ctx.fillStyle = style.backgroundColor;
  ctx.fill(outline(style, box));
}

async function paint(painter: Painter, node: Node, origin: DOMRect): Promise<void> {
  if (node instanceof Text) return paintText(painter, node, origin);
  if (!(node instanceof HTMLElement || node instanceof SVGSVGElement)) return;
  const style = getComputedStyle(node);
  if (style.display === "none") return;
  const { ctx } = painter;
  const rect = node.getBoundingClientRect();
  const box = { x: rect.x - origin.x, y: rect.y - origin.y, width: rect.width, height: rect.height };
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * Number(style.opacity);
  if (node instanceof SVGSVGElement) await paintDrawing(painter, node, box);
  else if (node instanceof HTMLImageElement) await paintPhoto(painter, node, origin);
  else {
    paintGround(painter, style, box);
    const before = getComputedStyle(node, "::before");
    if (before.content !== "none" && before.position === "absolute") {
      paintGround(painter, before, { x: box.x + Number.parseFloat(before.left), y: box.y + Number.parseFloat(before.top), width: Number.parseFloat(before.width), height: Number.parseFloat(before.height) });
    }
    for (const child of node.childNodes) await paint(painter, child, origin);
  }
  ctx.globalAlpha = alpha;
}

/** Smaller and smaller until the words stay above the scene. */
function fitWords(words: HTMLElement): void {
  const isTooBig = () => words.scrollHeight > words.clientHeight + 1 || words.scrollWidth > words.clientWidth + 1 || [...words.children].some((child) => child.getBoundingClientRect().top < words.getBoundingClientRect().top - 1);
  for (let size = Number.parseFloat(getComputedStyle(words).fontSize); size > SMALLEST_TEXT && isTooBig(); size -= 0.5) words.style.fontSize = `${size}px`;
}

const pngOf = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser gave no picture"))), "image/png"));

async function pdfOf(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, paper: { width: number; height: number }): Promise<Blob> {
  const { width, height } = canvas;
  const rows = rgbRows(ctx.getImageData(0, 0, width, height).data, width, height);
  const packed = new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"));
  return picturePdf({ data: new Uint8Array(await new Response(packed).arrayBuffer()), width, height, paper });
}

/** The paper as it looks once cut, for the dashboard: an <img> cannot show a PDF. */
function trimmed(canvas: HTMLCanvasElement, paper: { width: number; height: number }): HTMLCanvasElement {
  const across = (canvas.width * BLEED_MM) / (paper.width + BLEED_MM * 2);
  const down = (canvas.height * BLEED_MM) / (paper.height + BLEED_MM * 2);
  const copy = document.createElement("canvas");
  copy.width = PREVIEW_WIDTH;
  copy.height = Math.round((PREVIEW_WIDTH * paper.height) / paper.width);
  copy.getContext("2d")?.drawImage(canvas, across, down, canvas.width - across * 2, canvas.height - down * 2, 0, 0, copy.width, copy.height);
  return copy;
}

async function draw(card: HTMLElement): Promise<{ file: Blob; preview: Blob } | null> {
  const { shape } = card.dataset;
  if (!isImageShape(shape)) return null;
  const { width, height, scale } = IMAGE_SIZES[shape];
  await document.fonts.ready;
  const words = card.querySelector<HTMLElement>(".card-image-words");
  if (words) fitWords(words);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(scale, scale);
  await paint({ ctx, scale }, card, card.getBoundingClientRect());
  const paper = PAPER_SIZES[shape];
  if (paper) return { file: await pdfOf(canvas, ctx, paper), preview: await pngOf(trimmed(canvas, paper)) };
  const file = await pngOf(canvas);
  return { file, preview: file };
}

const card = document.querySelector<HTMLElement>(".card-image");
const shape = card?.dataset.shape;
if (card && isImageShape(shape)) {
  const send = (files: { file: Blob; preview: Blob } | null) => window.parent.postMessage({ type: "card-image", shape, ...(files ?? { file: null }) } satisfies ImageMessage, window.location.origin);
  draw(card).then(send, (error: unknown) => {
    console.error("The card could not be drawn", error);
    send(null);
  });
}
