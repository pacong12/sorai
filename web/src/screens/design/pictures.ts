import { MAX_IMAGE_BYTES } from "@domain/image-sniff"
import { isHeicFile, readHeic } from "@/lib/read-heic"

/** Twice the sheet, so a photo that fills it stays sharp on any phone. */
const MAX_SIDE = 2160
const QUALITY = 0.88

const toFile = (canvas: HTMLCanvasElement, type: "image/jpeg" | "image/png") => new Promise<File | null>((resolve) => canvas.toBlob((blob) => resolve(blob && new File([blob], type === "image/png" ? "picture.png" : "photo.jpg", { type })), type, QUALITY))

function hasHoles(paper: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = paper.getImageData(0, 0, width, height)
  for (let at = 3; at < data.length; at += 4) if ((data[at] ?? 255) < 250) return true
  return false
}

export type Picture = { file: File; width: number; height: number }

/** Made smaller on the owner's device. Drawing it again also leaves behind where the photo was taken. */
export async function preparePicture(source: File): Promise<Picture | null> {
  const file = isHeicFile(source) ? await readHeic(source).catch(() => null) : source
  const image = file && (await createImageBitmap(file).catch(() => null))
  if (!image) return null
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const paper = canvas.getContext("2d")
  if (!paper) return null
  paper.imageSmoothingQuality = "high"
  paper.drawImage(image, 0, 0, canvas.width, canvas.height)
  const isSeeThrough = file.type !== "image/jpeg" && hasHoles(paper, canvas.width, canvas.height)
  const result = await toFile(canvas, isSeeThrough ? "image/png" : "image/jpeg")
  return result && result.size <= MAX_IMAGE_BYTES ? { file: result, width: canvas.width, height: canvas.height } : null
}

const SAMPLE_SIDE = 48
const STEPS = 6
/** Colors closer than this look like the same one. */
const APART = 70
const PALETTE = 6

/** The colors that take up most of a photo, none of them alike. */
export async function colorsOf(url: string): Promise<string[]> {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = SAMPLE_SIDE
  const paper = canvas.getContext("2d")
  if (!paper) return []
  paper.drawImage(image, 0, 0, SAMPLE_SIDE, SAMPLE_SIDE)
  const { data } = paper.getImageData(0, 0, SAMPLE_SIDE, SAMPLE_SIDE)
  const heaps = new Map<string, { n: number; sum: [number, number, number] }>()
  for (let at = 0; at < data.length; at += 4) {
    const [r = 0, g = 0, b = 0, alpha = 0] = data.subarray(at, at + 4)
    if (alpha < 128) continue
    const key = [r, g, b].map((value) => Math.floor((value * STEPS) / 256)).join()
    const heap = heaps.get(key) ?? { n: 0, sum: [0, 0, 0] }
    heap.n += 1
    heap.sum = [heap.sum[0] + r, heap.sum[1] + g, heap.sum[2] + b]
    heaps.set(key, heap)
  }
  const found: number[][] = []
  for (const { n, sum } of [...heaps.values()].sort((a, b) => b.n - a.n)) {
    const color = sum.map((value) => Math.round(value / n))
    if (found.every((other) => Math.hypot(...color.map((value, index) => value - (other[index] ?? 0))) > APART)) found.push(color)
    if (found.length === PALETTE) break
  }
  return found.map((color) => `#${color.map((value) => value.toString(16).padStart(2, "0")).join("")}`)
}
