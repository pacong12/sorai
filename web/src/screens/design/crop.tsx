import type { PointerEvent } from "react"
import { CheckIcon } from "lucide-react"
import { cn } from "cn"
import { photoPlace, type PhotoSize } from "@domain/design/crop"
import type { PhotoElement } from "@domain/design/model"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { t } from "./texts"

/** The whole photo, faint where the frame hides it, so one can see what there is to move into view. */
export function CropGhost({ element, size, scale, onPointerDown }: { element: PhotoElement; size: PhotoSize; scale: number; onPointerDown: (event: PointerEvent) => void }) {
  const at = photoPlace(element, size)
  return (
    <div className="pointer-events-auto absolute cursor-grab touch-none border-2 border-primary active:cursor-grabbing" style={{ left: element.x * scale, top: element.y * scale, width: element.w * scale, height: element.h * scale, transform: `rotate(${element.rotate}deg)` }} onPointerDown={onPointerDown}>
      <img src={`/asset/${element.asset}`} alt="" draggable={false} className="absolute max-w-none opacity-35" style={{ left: at.x * scale - 2, top: at.y * scale - 2, width: at.w * scale, height: at.h * scale }} />
    </div>
  )
}

/** Takes the place of the toolbar, so it covers nothing. */
export function CropBar({ isLow, zoom, onZoom, onDone }: { /** Below the canvas. */ isLow: boolean; zoom: number; onZoom: (zoom: number) => void; onDone: () => void }) {
  return (
    <div role="group" aria-label={t.movePhoto} className={cn("flex shrink-0 items-center justify-center gap-3 bg-background px-3", isLow ? "h-14 border-t" : "h-12 border-b")}>
      <p className="truncate text-sm">{t.movePhotoHint}</p>
      <div className="w-28 shrink-0"><Slider aria-label={t.zoom} min={1} max={4} step={0.1} value={[zoom]} onValueChange={(next) => onZoom(Array.isArray(next) ? (next[0] ?? zoom) : next)} /></div>
      <Button size="icon" aria-label={`${t.movePhoto}: ${t.done}`} onClick={onDone}><CheckIcon /></Button>
    </div>
  )
}
