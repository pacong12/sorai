import { useState, type KeyboardEvent, type PointerEvent } from "react"
import { fromHsv, type Hsv, toHsv } from "@domain/design/color"
import { Slider } from "@/components/ui/slider"
import { t } from "./texts"

const STEP = 0.02
const within = (value: number) => Math.min(1, Math.max(0, value))
const HUES = "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"

/** Every color there is: how strong and how light in the square, which one on the bar below it. */
export function ColorArea({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  // White and black have no hue of their own, so the one last chosen is kept here.
  const [kept, setKept] = useState<Hsv>(() => toHsv(value))
  const now = fromHsv(kept) === value ? kept : { ...toHsv(value), ...(toHsv(value).s === 0 ? { h: kept.h } : {}) }
  const set = (next: Hsv) => {
    setKept(next)
    onChange(fromHsv(next))
  }
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    set({ ...now, s: within((event.clientX - box.left) / box.width), v: 1 - within((event.clientY - box.top) / box.height) })
  }
  const step = (event: KeyboardEvent) => {
    const [ds, dv] = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, STEP], ArrowDown: [0, -STEP] }[event.key] ?? []
    if (ds === undefined || dv === undefined) return
    event.preventDefault()
    set({ ...now, s: within(now.s + ds), v: within(now.v + dv) })
  }
  return (
    <div dir="ltr" className="flex flex-col gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={Math.round(now.v * 100)}
        aria-valuetext={value}
        className="relative h-32 cursor-crosshair touch-none rounded-lg border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${now.h} 100% 50%))` }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          point(event)
        }}
        onPointerMove={(event) => event.buttons > 0 && point(event)}
        onKeyDown={step}
      >
        <span className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" style={{ left: `${now.s * 100}%`, top: `${(1 - now.v) * 100}%`, background: value }} />
      </div>
      <div className="rounded-full p-0.5" style={{ background: HUES }}>
        <Slider aria-label={t.hue} min={0} max={359} value={[Math.round(now.h)]} onValueChange={(next) => set({ ...now, h: Array.isArray(next) ? (next[0] ?? now.h) : next })} className="[&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:bg-transparent" />
      </div>
    </div>
  )
}
