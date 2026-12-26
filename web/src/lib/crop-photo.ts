import { MAX_IMAGE_BYTES } from "@domain/image-sniff"
import { cropFrame, type CropArea } from "@domain/crop-frame"

/** Sharp on any phone, and well under the upload limit. */
const MAX_SIDE = 2400
const QUALITIES = [0.9, 0.8, 0.65]

const toBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))

/** The chosen part of the photo as a JPEG. A photo that was not changed stays the file it was, unless it is too large to upload. */
export async function cropPhoto(file: File, url: string, area: CropArea, rotation: number, untouched: boolean): Promise<File> {
  if (untouched && file.size <= MAX_IMAGE_BYTES) return file
  const image = new Image()
  image.src = url
  await image.decode()
  const { width, height, scale, originX, originY } = cropFrame(image.naturalWidth, image.naturalHeight, area, rotation, MAX_SIDE)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const paper = canvas.getContext("2d")
  if (!paper) return file
  // JPEG has no transparency; it would come out black.
  paper.fillStyle = "#ffffff"
  paper.fillRect(0, 0, width, height)
  paper.imageSmoothingQuality = "high"
  paper.scale(scale, scale)
  paper.translate(originX, originY)
  paper.rotate((rotation * Math.PI) / 180)
  paper.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
  for (const quality of QUALITIES) {
    const blob = await toBlob(canvas, quality)
    if (blob && blob.size <= MAX_IMAGE_BYTES) return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" })
  }
  return file
}
