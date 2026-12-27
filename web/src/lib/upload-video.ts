import { z } from "zod"
import { isHevc, isMp4, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_MIME, VIDEO_SECONDS_SLACK } from "@domain/video"
import { api } from "@/lib/api"

/** Where the index of the file lies: near its start or its end. */
const INDEX_BYTES = 2 * 1024 * 1024
const HEAD_BYTES = 64
const startSchema = z.object({ key: z.string(), url: z.url() })

const bytesOf = async (part: Blob) => new Uint8Array(await part.arrayBuffer())

/** null when this browser cannot open the video. */
async function measure(file: File): Promise<{ seconds: number; width: number; height: number } | null> {
  const src = URL.createObjectURL(file)
  const video = document.createElement("video")
  video.preload = "metadata"
  try {
    return await new Promise((resolve) => {
      video.onloadedmetadata = () => resolve(video.videoWidth > 0 && Number.isFinite(video.duration) && video.duration > 0 ? { seconds: video.duration, width: video.videoWidth, height: video.videoHeight } : null)
      video.onerror = () => resolve(null)
      video.src = src
    })
  } finally {
    video.removeAttribute("src")
    URL.revokeObjectURL(src)
  }
}

/** fetch() does not tell how far an upload is. */
function put(url: string, file: File, onProgress: (percent: number) => void, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest()
    request.open("PUT", url)
    request.setRequestHeader("Content-Type", VIDEO_MIME)
    request.upload.onprogress = (event) => onProgress(Math.floor((event.loaded / event.total) * 100))
    request.onload = () => resolve(request.status >= 200 && request.status < 300)
    request.onerror = request.onabort = () => resolve(false)
    signal.addEventListener("abort", () => request.abort())
    if (signal.aborted) return resolve(false)
    request.send(file)
  })
}

/** T-113: checks the file, sends it straight to the video storage and puts it on the page. Resolves to an error code, or null. */
export async function uploadVideo(base: string, file: File, onProgress: (percent: number) => void, signal: AbortSignal): Promise<string | null> {
  if (file.size > MAX_VIDEO_BYTES) return "video_too_large"
  if (!isMp4(await bytesOf(file.slice(0, HEAD_BYTES)))) return "video_type"
  if (isHevc(await bytesOf(file.slice(0, INDEX_BYTES))) || isHevc(await bytesOf(file.slice(-INDEX_BYTES)))) return "video_hevc"
  const measured = await measure(file)
  if (!measured) return "video_type"
  if (measured.seconds > MAX_VIDEO_SECONDS + VIDEO_SECONDS_SLACK) return "video_too_long"
  const started = await api(`${base}/video/upload`, startSchema, { method: "POST", body: { bytes: file.size, ...measured } })
  if (!started.ok) return started.code
  if (!(await put(started.data.url, file, onProgress, signal))) return "video_failed"
  const saved = await api(`${base}/video/file`, z.unknown(), { method: "PUT", body: { key: started.data.key } })
  return saved.ok ? null : saved.code
}
