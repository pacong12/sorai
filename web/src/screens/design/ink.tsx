import { useRef, useState, type PointerEvent } from "react"
import { type Pen, STROKE_STEP } from "@domain/design/ink"
import type { Point } from "@domain/design/geometry"
import { sheetOf, SHEET_WIDTH, type Design } from "@domain/design/model"
import { strokePath } from "@domain/design/style"
import { t } from "./texts"

type InkProps = { design: Design; pen: Pen; /** Before a line starts: the sheet it starts on is the one to draw on. */ onAim: (at: { clientX: number; clientY: number }) => void; onScroll: (by: { left: number; top: number }) => void; /** Where on the sheet something on the screen is. */ pointOn: (at: { clientX: number; clientY: number }) => Point; onStroke: (points: number[]) => void }

/** Lies over the sheet and its surroundings while drawing, so a line can start or end outside the card. */
export function Ink({ design, pen, onAim, onScroll, pointOn, onStroke }: InkProps) {
  const { height } = sheetOf(design)
  const points = useRef<number[] | null>(null)
  const [path, setPath] = useState("")
  const [corner, setCorner] = useState<{ left: number; top: number; width: number }>({ left: 0, top: 0, width: 0 })
  const lay = (event: { clientX: number; clientY: number }) => {
    const now = points.current
    if (!now) return
    const at = pointOn(event)
    const x = Math.round(Math.min(SHEET_WIDTH, Math.max(0, at.x)))
    const y = Math.round(Math.min(height, Math.max(0, at.y)))
    const [lastX, lastY] = now.slice(-2)
    if (lastX === undefined || lastY === undefined || Math.hypot(x - lastX, y - lastY) >= STROKE_STEP) now.push(x, y)
  }
  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) return
    onAim(event)
    event.currentTarget.setPointerCapture(event.pointerId)
    const room = event.currentTarget.getBoundingClientRect()
    const from = pointOn({ clientX: room.left, clientY: room.top })
    const to = pointOn({ clientX: room.right, clientY: room.top })
    const scale = room.width / (to.x - from.x)
    setCorner({ left: -from.x * scale, top: -from.y * scale, width: SHEET_WIDTH * scale })
    points.current = []
    lay(event)
    setPath(strokePath(points.current))
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!points.current || !event.isPrimary) return
    // A quick hand makes more points than there are frames.
    const between = event.nativeEvent.getCoalescedEvents()
    for (const each of between.length > 0 ? between : [event.nativeEvent]) lay(each)
    setPath(strokePath(points.current))
  }
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (!points.current || !event.isPrimary) return
    onStroke(points.current)
    points.current = null
    setPath("")
  }
  return (
    <div role="group" aria-label={t.drawHint} className="absolute inset-0 cursor-crosshair touch-none overflow-hidden select-none" onWheel={(event) => !event.ctrlKey && !event.metaKey && onScroll({ left: event.deltaX, top: event.deltaY })} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {path && (
        <svg viewBox={`0 0 ${SHEET_WIDTH} ${height}`} aria-hidden="true" className="pointer-events-none absolute" style={corner} fill="none" stroke={pen.color} strokeWidth={pen.line} strokeLinecap="round" strokeLinejoin="round">
          <path d={path} />
        </svg>
      )}
    </div>
  )
}
