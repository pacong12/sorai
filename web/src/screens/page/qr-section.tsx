import { DownloadIcon } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { isQrShape, qrArt, QR_SHAPES, type QrShape } from "@domain/qr-art"
import { THEME_INK } from "@domain/theme-ink"
import { CopyLinkButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { Item } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m } from "@/lib/i18n"
import { savePicture } from "@/lib/save-picture"
import { Section, usePage } from "./page-kit"

/** Large enough for a sign at the entrance. */
const PRINT_PX = 1600

function QrPicture({ text, shape, color }: { text: string; shape: QrShape; color: string }) {
  const { size, transform, code, filling } = useMemo(() => qrArt(text, shape), [text, shape])
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="size-full">
      <rect width={size} height={size} fill="#ffffff" />
      <g transform={transform} fill={color}>
        <path d={code} />
        <path d={filling} />
      </g>
    </svg>
  )
}

/** T-081: the page's address as a QR code in the color of its template, for printed cards and signs. */
export function QrSection({ url, intro = m.qrIntro, name = "qr" }: { /** Another address than the page itself. */ url?: string; intro?: string; name?: string }) {
  const { page, templates } = usePage().data
  const [shape, setShape] = useState<QrShape>("classic")
  const choices = useRef<HTMLDivElement>(null)
  const theme = templates.find(({ id }) => id === page.templateId)?.theme
  const color = theme ? THEME_INK[theme] : "#000000"
  const download = () => {
    const drawing = choices.current?.querySelector(`[data-shape="${shape}"] svg`)
    if (drawing) void savePicture(drawing, PRINT_PX, `${page.slug}-${name}-${shape}.png`)
  }
  return (
    <Section title={m.qrTitle} description={intro} action={url && <CopyLinkButton value={url} />}>
      <RadioGroup ref={choices} value={shape} onValueChange={(next) => isQrShape(next) && setShape(next)} aria-label={m.qrTitle} className="grid-cols-2 sm:grid-cols-3">
        {QR_SHAPES.map((name) => (
          <Item key={name} variant="outline" className="p-0 has-data-checked:border-primary">
            <Label data-shape={name} className="flex min-w-0 flex-1 cursor-pointer flex-col items-stretch gap-2 p-2 leading-normal">
              <span className="aspect-square overflow-hidden rounded-md">
                <QrPicture text={url ?? page.publicUrl} shape={name} color={color} />
              </span>
              <span className="flex items-center gap-2">
                <RadioGroupItem value={name} />
                {m.qrShapes[name]}
              </span>
            </Label>
          </Item>
        ))}
      </RadioGroup>
      <Button variant="outline" className="self-start" onClick={download}>
        <DownloadIcon data-icon="inline-start" />
        {m.downloadImage}
      </Button>
    </Section>
  )
}
