import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { DESIGN_FONTS, fontSheet } from "@domain/design/fonts"
import { withoutEmpty } from "@domain/design/edit"
import { type Design, type Names, sheetOf, SHEET_WIDTH, wordsOf } from "@domain/design/model"
import { Drawing } from "./drawing"

/** The size every app that shows links asks for. */
const PICTURE = { width: 1200, height: 630 }
const MARGIN = 28
const QUALITY = 0.86
/** Photos larger than this only make the picture slower. */
const PHOTO_SIDE = 900

async function textOf(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(url)
  return response.text()
}
async function dataUrl(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(url)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error(url))
    reader.readAsDataURL(blob)
  })
}
async function load(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
async function smallPhoto(url: string): Promise<string> {
  const image = await load(url)
  const scale = Math.min(1, PHOTO_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(image.naturalWidth * scale)), height: Math.max(1, Math.round(image.naturalHeight * scale)) })
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/webp", QUALITY)
}

/** Whether a rule for a slice of a font covers one of these letters. */
function isNeeded(rule: string, letters: readonly number[]): boolean {
  const ranges = /unicode-range:([^;}]+)/.exec(rule)?.[1]
  if (!ranges) return true
  return ranges.split(",").some((range) => {
    const [from = "", to = from] = range.trim().replace(/^U\+/i, "").split("-")
    const [low, high] = [Number.parseInt(from.replaceAll("?", "0"), 16), Number.parseInt(to.replaceAll("?", "f"), 16)]
    return letters.some((letter) => letter >= low && letter <= high)
  })
}

/** A picture inside a picture may not fetch anything, so the letters it needs go along. */
async function fontRules(design: Design, names: Names): Promise<string> {
  const texts = design.elements.flatMap((element) => ("font" in element ? [{ font: element.font, bold: element.bold, words: wordsOf(element, names) ?? "" }] : []))
  const rules = await Promise.all([...new Set(texts.map(({ font }) => font))].map(async (font) => {
    const mine = texts.filter((text) => text.font === font)
    const letters = [...new Set(mine.flatMap(({ words }) => [...words].map((letter) => letter.codePointAt(0) ?? 0)))]
    const weights = new Set<string>(mine.map(({ bold }) => (bold && DESIGN_FONTS[font].bold ? "700" : "400")))
    const faces = (await textOf(fontSheet(font))).match(/@font-face\s*\{[^}]*\}/g) ?? []
    const needed = faces.filter((face) => weights.has(/font-weight:\s*(\d+)/.exec(face)?.[1] ?? "400") && isNeeded(face, letters))
    return Promise.all(needed.map(async (face) => {
      const url = /url\(["']?([^"')]+)/.exec(face)?.[1]
      return url ? face.replace(url, await dataUrl(url)) : face
    }))
  }))
  return rules.flat().join("")
}

/** The card as it looks at rest, drawn by the browser itself. */
async function drawnCard(design: Design, names: Names): Promise<HTMLImageElement> {
  const { height } = sheetOf(design)
  const holder = document.createElement("div")
  const root = createRoot(holder)
  try {
    flushSync(() => root.render(<Drawing design={withoutEmpty(design)} names={names} />))
    const [css, fonts] = await Promise.all([
      textOf("/assets/design.css"),
      fontRules(design, names),
      ...[...holder.querySelectorAll("img")].map(async (image) => {
        const url = image.getAttribute("src") ?? ""
        image.setAttribute("src", image.closest("[data-type=photo]") ? await smallPhoto(url) : await dataUrl(url))
      }),
    ])
    const style = document.createElement("style")
    style.textContent = fonts + css
    holder.prepend(style)
    holder.style.width = `${SHEET_WIDTH}px`
    const inside = new XMLSerializer().serializeToString(holder)
    return await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_WIDTH}" height="${height}" viewBox="0 0 ${SHEET_WIDTH} ${height}"><foreignObject width="100%" height="100%">${inside}</foreignObject></svg>`)}`)
  } finally {
    root.unmount()
  }
}

/** What WhatsApp and others show with the link: the whole card, on its own background. */
export async function cardPicture(design: Design, names: Names): Promise<File | null> {
  const card = await drawnCard(design, names)
  const canvas = Object.assign(document.createElement("canvas"), PICTURE)
  const paper = canvas.getContext("2d")
  if (!paper) return null
  const ratio = card.height / card.width
  const ground = paper.createLinearGradient(0, 0, 0, canvas.height)
  const { background } = design
  const [from, to] = background.type === "solid" ? [background.color, background.color] : [background.from, background.to]
  ground.addColorStop(0, from)
  ground.addColorStop(1, to)
  paper.fillStyle = ground
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.imageSmoothingQuality = "high"
  const h = canvas.height - 2 * MARGIN
  const w = h / ratio
  paper.shadowColor = "rgb(0 0 0 / 0.35)"
  paper.shadowBlur = 28
  paper.drawImage(card, (canvas.width - w) / 2, MARGIN, w, h)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY))
  return blob && new File([blob], "card.jpg", { type: "image/jpeg" })
}
