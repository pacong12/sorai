import { useState } from "react"
import { GALLERY_LAYOUTS, isGalleryLayout, type GalleryLayout } from "@domain/gallery"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { usePage } from "./page-kit"

/** Boxes on a stage of 48 by 36: x, y, width, height. */
const PICTURES: Record<GalleryLayout, readonly (readonly [number, number, number, number])[]> = {
  grid: [[4, 3, 18, 14], [26, 3, 18, 14], [4, 20, 18, 14], [26, 20, 18, 14]],
  mosaic: [[3, 3, 23, 30], [29, 3, 7, 14], [39, 3, 6, 14], [29, 20, 16, 13]],
  reel: [[-4, 10, 12, 16], [11, 10, 20, 16], [34, 10, 12, 16]],
  spotlight: [[5, 3, 38, 26]],
  stack: [[12, 7, 24, 24]],
}

function LayoutPicture({ layout }: { layout: GalleryLayout }) {
  return (
    <svg viewBox="0 0 48 36" aria-hidden="true" className="h-12 w-16 text-muted-foreground" fill="currentColor">
      {layout === "reel" && (
        <>
          <rect y="4" width="48" height="28" opacity=".25" />
          <path d="M2 7H48M2 29H48" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3" />
        </>
      )}
      {layout === "stack" && (
        <>
          <rect x="12" y="7" width="24" height="24" rx="1.5" opacity=".25" transform="rotate(14 24 19)" />
          <rect x="12" y="7" width="24" height="24" rx="1.5" opacity=".4" transform="rotate(-9 24 19)" />
        </>
      )}
      {PICTURES[layout].map(([x, y, width, height]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} rx="1.5" opacity={layout === "stack" ? 1 : 0.75} />
      ))}
      {layout === "spotlight" && [19, 24, 29].map((x) => <circle key={x} cx={x} cy="33" r="1.5" />)}
    </svg>
  )
}

/** T-040: saved as soon as it is picked, like the switches of the page's parts. */
export function GalleryLayoutChoices() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const saved = data.page.galleryLayout
  const [picked, setPicked] = useState<GalleryLayout>(saved)
  const pick = async (next: unknown) => {
    if (typeof next !== "string" || !isGalleryLayout(next)) return
    setPicked(next)
    if (!(await send(`${base}/gallery-layout`, { method: "PUT", body: { layout: next } }))) setPicked(saved)
  }
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="font-medium">{m.galleryLayout}</h3>
        <p className="text-sm text-muted-foreground">{m.galleryLayoutIntro}</p>
      </div>
      <RadioGroup value={picked} onValueChange={(next) => void pick(next)} disabled={busy} aria-label={m.galleryLayout} className="sm:grid-cols-2 xl:grid-cols-3">
        {GALLERY_LAYOUTS.map((layout) => (
          <Item key={layout} variant="outline" className="flex-nowrap p-0 has-data-checked:border-primary">
            <Label className="min-h-14 min-w-0 flex-1 cursor-pointer gap-3 px-3 py-2 leading-normal">
              <RadioGroupItem value={layout} />
              <ItemMedia>
                <LayoutPicture layout={layout} />
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle>{m.galleryLayouts[layout].name}</ItemTitle>
                <ItemDescription className="line-clamp-none text-start">{m.galleryLayouts[layout].hint}</ItemDescription>
              </ItemContent>
            </Label>
          </Item>
        ))}
      </RadioGroup>
    </div>
  )
}
