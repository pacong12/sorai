/** Saves a square drawing as a PNG. */
export async function savePicture(drawing: Element, side: number, name: string): Promise<void> {
  const copy = drawing.cloneNode(true) as Element
  // Firefox does not draw a picture that has no size of its own.
  copy.setAttribute("width", String(side))
  copy.setAttribute("height", String(side))
  const image = new Image()
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = side
  canvas.height = side
  canvas.getContext("2d")?.drawImage(image, 0, 0, side, side)
  const link = document.createElement("a")
  link.href = canvas.toDataURL("image/png")
  link.download = name
  link.click()
}
