import { DownloadIcon, Share2Icon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { IMAGE_SHAPES, IMAGE_SIZES, isImageShape, PAPER_SIZES, type ImageMessage, type ImageShape } from "@domain/card-image"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { m } from "@/lib/i18n"
import { cn } from "cn"
import { Section, usePage } from "./page-kit"

const GIVE_UP_MS = 45_000
const PREVIEW: Record<ImageShape, string> = { story: "max-w-60", square: "max-w-80", a5: "max-w-72", a6: "max-w-72" }

type Picture = { file: File; url: string; preview: string }

/** Draws the card in a hidden frame of the same site (src/client/card-image.ts) and keeps the file it sends back. */
function CardPicture({ shape, onRetry }: { shape: ImageShape; onRetry: () => void }) {
  const { page } = usePage().data
  const frame = useRef<HTMLIFrameElement>(null)
  const [picture, setPicture] = useState<Picture | null>(null)
  const [failed, setFailed] = useState(false)
  const { width, height } = IMAGE_SIZES[shape]
  const paper = PAPER_SIZES[shape]
  const visible = paper ?? { width, height }

  useEffect(() => {
    let urls: string[] = []
    const giveUp = window.setTimeout(() => setFailed(true), GIVE_UP_MS)
    const receive = (event: MessageEvent<ImageMessage>) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin || event.data.type !== "card-image") return
      window.clearTimeout(giveUp)
      if (!event.data.file) return setFailed(true)
      const { file, preview } = event.data
      const [url, shown] = [URL.createObjectURL(file), URL.createObjectURL(preview)]
      urls = [url, shown]
      setFailed(false)
      setPicture({ file: new File([file], `${page.slug}-${shape}.${paper ? "pdf" : "png"}`, { type: file.type }), url, preview: shown })
    }
    window.addEventListener("message", receive)
    return () => {
      window.clearTimeout(giveUp)
      window.removeEventListener("message", receive)
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [page.slug, shape])

  const canShare = picture !== null && "canShare" in navigator && navigator.canShare({ files: [picture.file] })
  // Closing the share sheet rejects too, and needs no message.
  const share = () => picture && void navigator.share({ files: [picture.file] }).catch(() => undefined)
  if (failed) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert variant="destructive">
          <AlertTitle>{m.imageFailed}</AlertTitle>
        </Alert>
        <Button variant="outline" onClick={onRetry}>
          {m.retry}
        </Button>
      </div>
    )
  }
  return (
    <>
      <div className={cn("relative w-full overflow-hidden rounded-lg border", PREVIEW[shape])} style={{ aspectRatio: `${visible.width} / ${visible.height}` }}>
        {picture ? <img src={picture.preview} alt={page.title} className="size-full" /> : <Skeleton className="size-full rounded-none" />}
        <iframe ref={frame} src={`/dashboard/p/${page.id}/image?shape=${shape}`} title={m.imageTitle} aria-hidden="true" tabIndex={-1} width={width} height={height} className="pointer-events-none absolute start-0 top-0 max-w-none opacity-0" />
      </div>
      {paper && <p className="text-sm text-muted-foreground">{m.printHint}</p>}
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <Button onClick={share}>
            <Share2Icon data-icon="inline-start" />
            {paper ? m.sharePdf : m.shareImage}
          </Button>
        )}
        <Button variant={canShare ? "outline" : "default"} disabled={!picture} nativeButton={!picture} render={picture ? <a href={picture.url} download={picture.file.name} /> : undefined}>
          <DownloadIcon data-icon="inline-start" />
          {paper ? m.downloadPdf : m.downloadImage}
        </Button>
      </div>
    </>
  )
}

export function ImageSection() {
  const [shape, setShape] = useState<ImageShape>("story")
  const [attempt, setAttempt] = useState(0)
  return (
    <Section title={m.imageTitle} description={m.imageIntro}>
      <ToggleGroup variant="outline" aria-label={m.imageShape} value={[shape]} onValueChange={([next]) => isImageShape(next) && setShape(next)}>
        {IMAGE_SHAPES.map((choice) => (
          <ToggleGroupItem key={choice} value={choice}>
            {m.imageShapes[choice]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <CardPicture key={`${shape}-${attempt}`} shape={shape} onRetry={() => setAttempt((count) => count + 1)} />
    </Section>
  )
}
