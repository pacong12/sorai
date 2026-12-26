import "react-easy-crop/react-easy-crop.css"
import { RotateCwIcon } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import Cropper, { type Area } from "react-easy-crop"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cropPhoto } from "@/lib/crop-photo"
import { m } from "@/lib/i18n"

const SHAPES = { "1:1": 1, "4:5": 4 / 5, "3:4": 3 / 4, "4:3": 4 / 3, "16:9": 16 / 9 } as const
const WHOLE = "whole"
const MAX_ZOOM = 4
const QUARTER = 90

type CropDialogProps = { file: File; startsSquare: boolean; onDone: (file: File) => void; onCancel: () => void }

/** T-082: the owner frames a photo before it is uploaded. The browser does it, so the original never leaves the device. */
export default function CropDialog({ file, startsSquare, onDone, onCancel }: CropDialogProps) {
  const [url, setUrl] = useState<string>()
  const [whole, setWhole] = useState<number>()
  const [shape, setShape] = useState<string>(startsSquare ? "1:1" : WHOLE)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [area, setArea] = useState<Area>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const address = URL.createObjectURL(file)
    setUrl(address)
    return () => URL.revokeObjectURL(address)
  }, [file])
  const sideways = rotation % (2 * QUARTER) !== 0
  const aspect = useMemo(() => {
    const chosen = (SHAPES as Record<string, number>)[shape]
    if (chosen) return chosen
    return whole ? (sideways ? 1 / whole : whole) : 1
  }, [shape, whole, sideways])
  const finish = async () => {
    if (!url || !area) return
    setBusy(true)
    const untouched = shape === WHOLE && zoom === 1 && rotation === 0
    onDone(await cropPhoto(file, url, area, rotation, untouched))
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{m.cropTitle}</DialogTitle>
        </DialogHeader>
        <div dir="ltr" className="relative h-72 overflow-hidden rounded-lg bg-muted sm:h-96">
          {url && (
            <Cropper
              image={url}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={aspect}
              maxZoom={MAX_ZOOM}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              onMediaLoaded={({ naturalWidth, naturalHeight }) => setWhole(naturalWidth / naturalHeight)}
              mediaProps={{ onError: () => onDone(file) }}
            />
          )}
        </div>
        <ToggleGroup variant="outline" size="sm" aria-label={m.cropShape} value={[shape]} onValueChange={([next]) => next && setShape(next)} className="flex-wrap">
          <ToggleGroupItem value={WHOLE}>{m.cropWhole}</ToggleGroupItem>
          {Object.keys(SHAPES).map((name) => (
            <ToggleGroupItem key={name} value={name}>
              <bdi dir="ltr">{name}</bdi>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center gap-4">
          <Slider aria-label={m.zoom} min={1} max={MAX_ZOOM} step={0.05} value={[zoom]} onValueChange={(next) => setZoom(Array.isArray(next) ? (next[0] ?? 1) : next)} />
          <Button variant="outline" size="icon" aria-label={m.rotate} onClick={() => setRotation((turned) => (turned + QUARTER) % (4 * QUARTER))}>
            <RotateCwIcon />
          </Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {m.cancel}
          </Button>
          <Button disabled={busy || !area} onClick={() => void finish()}>
            {busy ? m.processing : m.usePhoto}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
