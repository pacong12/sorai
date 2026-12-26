/** iPhones save HEIC, which only Apple's browsers show. */
const HEIC = /\.hei[cf]$/i
const QUALITY = 0.92

export const isHeicFile = (file: File) => HEIC.test(file.name) || /^image\/hei[cf]/.test(file.type)

async function readByBrowser(file: File): Promise<Blob | null> {
  const picture = await createImageBitmap(file).catch(() => null)
  if (!picture) return null
  const canvas = document.createElement("canvas")
  canvas.width = picture.width
  canvas.height = picture.height
  canvas.getContext("2d")?.drawImage(picture, 0, 0)
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY))
}

/** T-084: a HEIC photo as a JPEG, made on the owner's device. The reader (heic-to, LGPL) is a large file of its own and only fetched by browsers that need it. */
export async function readHeic(file: File): Promise<File> {
  const jpeg = (await readByBrowser(file)) ?? (await (await import("heic-to/csp")).heicTo({ blob: file, type: "image/jpeg", quality: QUALITY }))
  return new File([jpeg], file.name.replace(HEIC, "") + ".jpg", { type: "image/jpeg" })
}
