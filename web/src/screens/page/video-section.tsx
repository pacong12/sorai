import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { UploadIcon } from "lucide-react"
import { toast } from "sonner"
import { DRAFT_VIDEO_DAYS } from "@domain/video"
import { youtubeLink } from "@domain/youtube"
import { deletion, useConfirm } from "@/components/confirm"
import { formValues, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { formatPrice, m, messageText } from "@/lib/i18n"
import { uploadVideo } from "@/lib/upload-video"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { Hint, Section, usePage } from "./page-kit"

/** T-113: a video of the owner's own, sent straight to the storage. */
function VideoFile() {
  const { data, reload, base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const input = useRef<HTMLInputElement>(null)
  const [percent, setPercent] = useState<number | null>(null)
  const [upload, setUpload] = useState<AbortController | null>(null)
  const { video, prices } = data
  // Leaving the screen stops the upload.
  useEffect(() => () => upload?.abort(), [upload])

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    const started = new AbortController()
    setUpload(started)
    setPercent(0)
    const error = await uploadVideo(base, file, setPercent, started.signal)
    if (!started.signal.aborted) {
      if (error) toast.error(messageText(error))
      else {
        toast.success(messageText("ok_saved"))
        await reload()
      }
    }
    setUpload(null)
    setPercent(null)
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {video && <video src={`/video/${video.storageKey}`} controls playsInline preload="metadata" aria-label={m.video} className="max-h-80 max-w-full rounded-lg bg-muted" />}
      <Input ref={input} type="file" accept="video/mp4,video/quicktime" aria-label={m.uploadVideo} className="hidden" onChange={(event) => void pick(event)} />
      {percent === null ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => input.current?.click()}>
            <UploadIcon data-icon="inline-start" />
            {video ? m.replaceVideo : m.uploadVideo}
          </Button>
          {video && (
            <Button variant="ghost" onClick={() => confirm(deletion(m.video, () => send(`${base}/video/file`, { method: "DELETE", done: "ok_deleted" })))}>
              {m.delete}
            </Button>
          )}
        </div>
      ) : (
        <div className="flex w-full items-center gap-3">
          <Progress value={percent} aria-label={m.uploadVideo} className="flex-1" />
          <span className="text-sm tabular-nums">{percent}%</span>
          <Button size="sm" variant="ghost" onClick={() => upload?.abort()}>
            {m.cancel}
          </Button>
        </div>
      )}
      <Hint>{m.videoLimits(formatPrice(prices.video, prices.currency), DRAFT_VIDEO_DAYS)}</Hint>
    </div>
  )
}

/** T-075: a video the owner has on YouTube. An empty link takes it off the page. */
function VideoLink() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const form = useRef<HTMLFormElement>(null)
  const save = (element: HTMLFormElement) => send(`${base}/video`, { method: "PUT", body: { link: formValues(element).link ?? "" } })
  const inSteps = useStepForm(form, save)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  const { youtubeId } = data.page
  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
      <TextField label={m.youtubeLink} name="link" inputMode="url" maxLength={300} dir="ltr" placeholder="https://youtu.be/…" defaultValue={youtubeId ? youtubeLink(youtubeId) : ""} />
      {!inSteps && (
        <Button type="submit" disabled={busy} className="self-start">
          {m.save}
        </Button>
      )}
    </form>
  )
}

/** The uploaded video is the one guests see, so the link waits until it is gone. */
export function VideoSection() {
  const { canUploadVideo, video } = usePage().data
  return (
    <Section title={m.video} description={m.videoIntro}>
      {canUploadVideo && <VideoFile />}
      {!video && <VideoLink />}
    </Section>
  )
}
