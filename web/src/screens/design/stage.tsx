import { MinusIcon, PlusIcon, RotateCwIcon } from "lucide-react"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { toast } from "sonner"
import { cn } from "cn"
import { isFrame } from "@domain/design/ornaments"
import { addElements, copiesOf, inside, patchElements, readTokens, showTokens, withFrame, withGroups, withoutEmpty } from "@domain/design/edit"
import { around, type Box, type Gap, type Guide, type Handle, outline, type Point, resize, scaleAll, snapMove, turnTo } from "@domain/design/geometry"
import { type Design, type DesignElement, FONT_SIZE, MAX_TEXT, MIN_SIDE, MAX_SHEETS, type Names, type PhotoElement, sheetOf, SHEET_WIDTH, sizeOf, type TextElement, THINNEST } from "@domain/design/model"
import { type PhotoSize, slidePhoto } from "@domain/design/crop"
import type { Pen } from "@domain/design/ink"
import { addSheet, sheetAt } from "@domain/design/sheets"
import { innerStyle } from "@domain/design/style"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu"
import { CropGhost } from "./crop"
import { PageHead } from "./page-head"
import { Drawing, SheetDrawing } from "./drawing"
import { Ink } from "./ink"
import { IS_MAC } from "./quick-menu"
import { t, tokenNames } from "./texts"
import type { Editor } from "./use-editor"

/** On screen, whatever the zoom. */
const SNAP_PX = 7
/** Less than this is a tap that shook a little. */
const DRAG_PX = 3
/** Around a sheet; above it is the head of the page. */
const ROOM = { x: 32, y: 80 }
/** Half the width and the height of the buttons beside what is picked. */
const QUICK = { w: 60, h: 38 }
const MIN_ZOOM = 0.25
const MAX_ZOOM = 4

const CORNERS: readonly Handle[] = [{ sx: -1, sy: -1 }, { sx: 1, sy: -1 }, { sx: 1, sy: 1 }, { sx: -1, sy: 1 }]
const SIDES: readonly Handle[] = [{ sx: 0, sy: -1 }, { sx: 1, sy: 0 }, { sx: 0, sy: 1 }, { sx: -1, sy: 0 }]
/** A text is as tall as its lines and a picture keeps its shape, so not every side can be pulled. */
function handlesOf(picked: readonly DesignElement[]): readonly Handle[] {
  const [only] = picked
  if (picked.length > 1 || only?.type === "decor" || only?.type === "draw") return CORNERS
  return only?.type === "text" ? [...CORNERS, ...SIDES.filter(({ sx }) => sx !== 0)] : [...CORNERS, ...SIDES]
}

/** What was drawn thin may become thinner still, everything else stays easy to grab. */
const floorOf = (elements: readonly DesignElement[]) => (elements.some(({ w, h }) => Math.min(w, h) < MIN_SIDE) ? THINNEST : MIN_SIDE)
const limitText = (size: number) => Math.min(FONT_SIZE.max, Math.max(FONT_SIZE.min, size))

type Gesture = {
  key: string
  from: Point
  design: Design
  ids: ReadonlySet<string>
  moved: boolean
  act: { type: "move"; /** Alt: a copy goes along and the original stays. */ copies: boolean } | { type: "resize"; handle: Handle } | { type: "turn" } | { type: "slide"; element: PhotoElement; size: PhotoSize } | { type: "frame"; at: Point } | { type: "scroll"; left: number; top: number; /** What a finger lies on: a tap picks it. */ tap?: boolean }
}

/** The text itself becomes the field, so its lines break where they will for a guest. */
function TypedText({ element, onChange, onDone }: { element: TextElement; onChange: (text: string) => void; onDone: () => void }) {
  const field = useRef<HTMLDivElement>(null)
  const start = useRef(element.text)
  const tokens = tokenNames()
  useLayoutEffect(() => {
    const node = field.current
    if (!node) return
    node.textContent = showTokens(start.current, tokenNames())
    node.focus()
    getSelection()?.selectAllChildren(node)
  }, [])
  return (
    <div
      ref={field}
      className="dz-in cursor-text select-text outline-none"
      data-type="text"
      dir="auto"
      role="textbox"
      aria-multiline="true"
      aria-label={t.words}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      style={innerStyle(element)}
      onInput={(event) => onChange(readTokens(event.currentTarget.innerText, tokens).slice(0, MAX_TEXT))}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === "Escape") onDone()
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onBlur={onDone}
    />
  )
}

/** One of "my photos" on its way to the canvas. */
export const ASSET_DRAG = "application/x-wrenletters-photo"
const FIELDS = "input:not([type=range]), textarea, [contenteditable], [role=menu], [role=listbox], [role=dialog]"

/** Whether the space bar is held, which turns the pointer into a hand that moves the view. */
function useSpace(): boolean {
  const [held, setHeld] = useState(false)
  /** A button that was clicked keeps the focus, but nobody means to press it again with the space bar. One reached with the keyboard is meant. */
  const clicked = useRef<Element | null>(null)
  useEffect(() => {
    const point = (event: globalThis.PointerEvent) => {
      clicked.current = event.target instanceof Element ? event.target.closest("button, input, [role]") : null
    }
    const isTaken = (target: EventTarget | null) => target instanceof HTMLElement && target !== document.body && (target.closest(FIELDS) !== null || !clicked.current?.contains(target))
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isTaken(event.target)) return
      event.preventDefault()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      setHeld(true)
    }
    const up = (event: KeyboardEvent) => event.code === "Space" && setHeld(false)
    const lost = () => setHeld(false)
    window.addEventListener("pointerdown", point, true)
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", lost)
    return () => {
      window.removeEventListener("pointerdown", point, true)
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", lost)
    }
  }, [])
  return held
}

type StageProps = {
  editor: Editor
  names: Names
  playing: boolean
  /** `onto` is the photo they were dropped on, if any. */
  onDropFiles: (files: File[], onto: string | null) => void
  onDropAsset: (asset: string, onto: string | null, at: Point) => void
  /** The photo that is being moved inside its frame. */
  crop: { element: PhotoElement; size: PhotoSize } | null
  onCrop: (id: string | null) => void
  /** A tap on a frame that has no photo yet. */
  onEmptyFrame: (id: string) => void
  /** Its words are typed in the panel. */
  onOpenButton: () => void
  /** Drawing by hand, instead of picking and moving. */
  ink: { pen: Pen; onStroke: (points: number[]) => void } | null
  /** Opens on a right click. */
  menu: ReactNode
  /** Beside what is picked. */
  quick: ReactNode
  /** A panel takes some of the height for a while; the sheet stays as large as it was. */
  keepsFit: boolean
  /** Something on the canvas was picked by hand. */
  onPicked: () => void
  onAddedPage: () => void
  /** Under the stage, beside the zoom; null = neither, a small screen needs the room. */
  footer: ReactNode
  /** Lies over the top of the stage. */
  actions?: ReactNode
}

export function Stage({ editor, names, playing, onDropFiles, onDropAsset, crop, onCrop, onEmptyFrame, onOpenButton, ink, menu, quick, keepsFit, onPicked, onAddedPage, footer, actions }: StageProps) {
  const { card, view, see, design, picked, ids, change, pick, pickExactly, measure } = editor
  const { height } = sheetOf(design)
  /** What has to fit on the stage. On a long page that is the tallest one, or everything would change size on the way down. */
  const tallest = Math.max(...card.sheets.map((each) => sheetOf({ size: sizeOf(card, each) }).height))
  const room = useRef<HTMLDivElement>(null)
  /** The sheet that is worked on, and all of them by id. */
  const sheet = useRef<HTMLDivElement | null>(null)
  const sheets = useRef(new Map<string, HTMLDivElement>())
  /** The sheet the owner went to by scrolling or touching it, which needs no scrolling to. */
  const arrived = useRef(view)
  const gesture = useRef<Gesture | null>(null)
  /** While the stage holds the pointer, clicks no longer say what they were on. */
  const pressed = useRef<string | null>(null)
  const [{ fit, tall }, setFit] = useState({ fit: 0.3, wide: 0, tall: 0 })
  const [zoom, setZoom] = useState(1)
  const [guides, setGuides] = useState<{ guides: Guide[]; gaps: Gap[] }>({ guides: [], gaps: [] })
  const [frame, setFrame] = useState<Box | null>(null)
  const [typing, setTyping] = useState<string | null>(null)
  const isMenuOpen = useRef(false)
  const [target, setTarget] = useState<string | null>(null)
  const space = useSpace()
  const scale = fit * zoom
  const fingers = useRef(new Map<number, Point>())
  const pinch = useRef<{ apart: number; zoom: number } | null>(null)
  /** What was under the fingers or the pointer, which has to stay there. */
  const held = useRef<{ on: Point; client: Point } | null>(null)

  const zoomAt = useCallback((next: number, client: Point) => {
    const at = sheet.current?.getBoundingClientRect()
    if (at) held.current = { on: { x: (client.x - at.left) / at.width, y: (client.y - at.top) / at.height }, client }
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)))
  }, [])
  const zoomTo = (next: number) => {
    const at = room.current?.getBoundingClientRect()
    if (at) zoomAt(next, { x: at.left + at.width / 2, y: at.top + at.height / 2 })
  }
  const inView = card.sheets[view]?.id ?? ""
  useLayoutEffect(() => {
    sheet.current = sheets.current.get(inView) ?? null
  }, [inView])
  /** How far down the sheet to look: at what is picked while a panel hides a part of it. */
  const middle = useRef(0.5)
  const lookAt = keepsFit && picked.length > 0 ? around(picked) : null
  useLayoutEffect(() => {
    middle.current = lookAt ? Math.min(1, Math.max(0, (lookAt.y + lookAt.h / 2) / height)) : 0.5
  })
  const center = useCallback(() => {
    const [at, area] = [sheet.current?.getBoundingClientRect(), room.current?.getBoundingClientRect()]
    if (at && area) room.current?.scrollBy(at.left + at.width / 2 - area.left - area.width / 2, at.top + at.height * middle.current - area.top - area.height / 2)
  }, [])
  // After a new size of the stage, and on the way to a sheet that was chosen elsewhere.
  useLayoutEffect(center, [fit, tall, center])
  useLayoutEffect(() => {
    if (arrived.current !== view) center()
    arrived.current = view
  }, [view, center])
  /** Goes to a sheet that is on screen already, and answers it: what follows in the same event is about that one. */
  const goTo = (index: number): Design => {
    const next = card.sheets[index]
    const on = sheetAt(card, index)
    if (!next || !on || index === view) return design
    sheet.current = sheets.current.get(next.id) ?? null
    arrived.current = index
    see(index)
    return on
  }
  const pageAt = (target: EventTarget | null) => {
    const page = target instanceof Element ? target.closest<HTMLElement>("[data-page]")?.dataset.page : undefined
    return page === undefined ? view : Number(page)
  }
  /** What was pressed. A drawn frame lies over its photo, so inside the opening the photo is meant. */
  const idAt = ({ target, clientX, clientY }: { target: EventTarget; clientX: number; clientY: number }) => {
    const idOf = (node: Element | null | undefined) => node?.closest<HTMLElement>("[data-id]")?.dataset.id
    const id = target instanceof Element ? idOf(target) : undefined
    const all = (sheetAt(card, pageAt(target)) ?? design).elements
    const top = all.find((element) => element.id === id)
    if (top?.type !== "decor" || !isFrame(top.name)) return id
    const below = idOf(document.elementsFromPoint(clientX, clientY).find((node) => node.closest("[data-type=photo]")))
    return all.some((element) => element.id === below && !element.locked) ? below : id
  }
  /** Of the sheets on screen, the one closest to the middle, or to a point. */
  const pageNear = (y: number) => {
    const far = card.sheets.map(({ id }) => {
      const at = sheets.current.get(id)?.getBoundingClientRect()
      return at ? Math.max(at.top - y, y - at.bottom, 0) : Number.POSITIVE_INFINITY
    })
    return far.indexOf(Math.min(...far))
  }
  const follow = () => {
    const at = room.current?.getBoundingClientRect()
    if (!at || playing || typing || crop || (gesture.current && gesture.current.act.type !== "scroll")) return
    goTo(pageNear(at.top + at.height / 2))
  }
  useLayoutEffect(() => {
    const at = sheet.current?.getBoundingClientRect()
    if (at && held.current) room.current?.scrollBy(at.left + held.current.on.x * at.width - held.current.client.x, at.top + held.current.on.y * at.height - held.current.client.y)
    held.current = null
  }, [zoom])
  // A pinch on a trackpad arrives as a wheel with Ctrl held; React listens too late to keep the page itself from zooming.
  const zoomNow = useRef(zoom)
  useEffect(() => {
    zoomNow.current = zoom
  }, [zoom])
  useEffect(() => {
    const node = room.current
    const spin = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      zoomAt(zoomNow.current * Math.exp(-event.deltaY / 200), { x: event.clientX, y: event.clientY })
    }
    node?.addEventListener("wheel", spin, { passive: false })
    return () => node?.removeEventListener("wheel", spin)
  }, [zoomAt])

  useEffect(() => {
    const node = room.current
    if (!node) return
    const watch = new ResizeObserver(() => {
      const [wide, tall] = [node.clientWidth, node.clientHeight]
      setFit((now) => ({ fit: keepsFit && now.wide === wide ? now.fit : Math.max(0.08, Math.min((wide - ROOM.x) / SHEET_WIDTH, (tall - ROOM.y) / tallest)), wide, tall }))
    })
    watch.observe(node)
    return () => watch.disconnect()
  }, [tallest, keepsFit])

  // Texts take the height their lines need; the frame around them has to know it.
  const textIds = design.elements.filter(({ type }) => type === "text").map(({ id }) => id).join()
  const heights = useRef(new Map<string, number>())
  useEffect(() => {
    heights.current = new Map(design.elements.map(({ id, h }) => [id, h]))
  }, [design])
  useEffect(() => {
    const node = sheet.current
    if (!node || !textIds) return
    const watch = new ResizeObserver((entries) => {
      const width = node.getBoundingClientRect().width
      for (const { target, borderBoxSize } of entries) {
        const id = (target as HTMLElement).dataset.id ?? ""
        const tall = Math.max(MIN_SIDE, ((borderBoxSize[0]?.blockSize ?? 0) / width) * SHEET_WIDTH)
        if (Math.abs((heights.current.get(id) ?? tall) - tall) > 1) measure(id, Math.round(tall * 10) / 10)
      }
    })
    for (const id of textIds.split(",")) {
      const text = node.querySelector(`[data-id="${id}"]`)
      if (text) watch.observe(text)
    }
    return () => watch.disconnect()
  }, [textIds, measure])

  const pointOn = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
    const at = sheet.current?.getBoundingClientRect()
    return { x: (clientX - (at?.left ?? 0)) / scale, y: (clientY - (at?.top ?? 0)) / scale }
  }
  const begin = (event: PointerEvent, act: Gesture["act"], chosen: ReadonlySet<string> = ids, on: Design = design) => {
    if (pinch.current) return
    gesture.current = { key: `drag:${event.timeStamp}`, from: { x: event.clientX, y: event.clientY }, design: on, ids: chosen, moved: false, act }
    room.current?.setPointerCapture(event.pointerId)
  }

  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button === 1 || (event.button === 0 && space)) {
      event.preventDefault()
      return begin(event, { type: "scroll", left: room.current?.scrollLeft ?? 0, top: room.current?.scrollTop ?? 0 })
    }
    // On a Mac, Ctrl and a click is the right click.
    if (event.button !== 0 || playing || (IS_MAC && event.ctrlKey)) return
    // Two fingers zoom, and whatever the first one was doing ends there.
    if (pinch.current) return void (gesture.current = null)
    const id = idAt(event)
    pressed.current = id ?? null
    if (typing && id !== typing) (document.activeElement as HTMLElement | null)?.blur()
    if (crop) onCrop(null)
    const on = goTo(pageAt(event.target))
    const adds = event.shiftKey || event.metaKey || event.ctrlKey
    if (!id) {
      if (!adds) pick([])
      // A finger on the empty sheet moves the view; a mouse draws a frame.
      const act = event.pointerType === "touch" ? ({ type: "scroll", left: room.current?.scrollLeft ?? 0, top: room.current?.scrollTop ?? 0 } as const) : ({ type: "frame", at: pointOn(event) } as const)
      return begin(event, act)
    }
    const next = adds ? (ids.has(id) ? [...ids].filter((each) => each !== id) : [...ids, id]) : ids.has(id) ? [...ids] : [id]
    const chosen = withGroups(on, next)
    // A card fills its sheet, so a finger on something else than what is picked has to be able to move the view.
    if (event.pointerType === "touch" && !ids.has(id) && (card.sheets.length > 1 || zoom > 1)) return begin(event, { type: "scroll", left: room.current?.scrollLeft ?? 0, top: room.current?.scrollTop ?? 0, tap: true }, chosen, on)
    pickExactly(chosen)
    onPicked()
    begin(event, { type: "move", copies: event.altKey && !adds }, chosen, on)
  }

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (fingers.current.has(event.pointerId)) fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const [one, two] = [...fingers.current.values()]
    if (pinch.current && one && two) return zoomAt((pinch.current.zoom * Math.hypot(one.x - two.x, one.y - two.y)) / pinch.current.apart, { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 })
    const now = gesture.current
    if (!now) return
    const by = { x: (event.clientX - now.from.x) / scale, y: (event.clientY - now.from.y) / scale }
    if (!now.moved && Math.hypot(event.clientX - now.from.x, event.clientY - now.from.y) < DRAG_PX) return
    now.moved = true
    const { act } = now
    if (act.type === "move" && act.copies) {
      act.copies = false
      const copies = copiesOf(now.design.elements.filter(({ id }) => now.ids.has(id)), 0)
      const more = addElements(now.design, copies)
      if (!more) {
        gesture.current = null
        return void toast.error(t.full)
      }
      now.design = more
      now.ids = new Set(copies.map(({ id }) => id))
      pickExactly(now.ids)
    }
    if (act.type === "scroll") return void room.current?.scrollTo(act.left - (event.clientX - now.from.x), act.top - (event.clientY - now.from.y))
    if (act.type === "frame") {
      const to = pointOn(event)
      const box = { x: Math.min(act.at.x, to.x), y: Math.min(act.at.y, to.y), w: Math.abs(to.x - act.at.x), h: Math.abs(to.y - act.at.y) }
      setFrame(box)
      return pick(inside(design, box))
    }
    if (act.type === "slide") return change(() => patchElements(now.design, new Set([act.element.id]), (element) => ({ ...element, ...slidePhoto(act.element, act.size, by) }) as DesignElement), now.key)
    const loose = now.design.elements.filter((element) => now.ids.has(element.id) && !element.locked)
    const [only] = loose
    if (!only) return
    const looseIds = new Set(loose.map(({ id }) => id))
    if (act.type === "turn") {
      const rotate = turnTo(only, pointOn(event))
      return change(() => patchElements(now.design, looseIds, (element) => ({ ...element, rotate })), now.key)
    }
    if (act.type === "resize") {
      const { handle } = act
      if (loose.length > 1) {
        const grown = scaleAll(loose, around(loose), handle, by, floorOf(loose))
        const boxes = new Map(grown.boxes.map((element) => [element.id, element]))
        return change(() => patchElements(now.design, looseIds, (element) => {
          const next = boxes.get(element.id) ?? element
          return next.type === "text" ? { ...next, size: limitText(next.size * grown.scale) } : next
        }), now.key)
      }
      const isCorner = handle.sx !== 0 && handle.sy !== 0
      const keepRatio = only.type === "shape" ? event.shiftKey : !event.shiftKey || only.type !== "photo"
      const box = resize(only, handle, by, { keepRatio, min: floorOf([only]) })
      return change(() => patchElements(now.design, looseIds, (element) => (element.type === "text" && isCorner ? { ...element, ...box, size: limitText(element.size * (box.w / element.w)) } : { ...element, ...box })), now.key)
    }
    const start = around(loose)
    const isFree = event.ctrlKey || event.metaKey
    const others = isFree ? [] : now.design.elements.filter(({ id }) => !now.ids.has(id)).map(outline)
    const snap = snapMove({ ...start, x: start.x + by.x, y: start.y + by.y }, others, sheetOf(design), isFree ? 0 : SNAP_PX / scale)
    setGuides(snap)
    change(() => patchElements(now.design, looseIds, (element) => ({ ...element, x: element.x + by.x + snap.dx, y: element.y + by.y + snap.dy })), now.key)
  }

  // Before anything else hears of it, so a second finger on a handle or an element counts as well.
  const touch = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || playing) return
    if (event.isPrimary) fingers.current.clear()
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const [one, two] = [...fingers.current.values()]
    if (!one || !two) return
    pinch.current = { apart: Math.max(1, Math.hypot(one.x - two.x, one.y - two.y)), zoom }
    gesture.current = null
  }
  const release = (event: PointerEvent<HTMLDivElement>) => {
    fingers.current.delete(event.pointerId)
    if (fingers.current.size < 2) pinch.current = null
    const now = gesture.current
    const isTap = event.type === "pointerup" && now && !now.moved && (now.act.type === "move" || (now.act.type === "scroll" && now.act.tap))
    if (isTap && now.act.type === "scroll") {
      pickExactly(now.ids)
      onPicked()
    }
    const frame = isTap && design.elements.find(({ id }) => id === pressed.current)
    // A drag takes the drawn frame along; a tap is about the photo in it.
    const isFramed = frame && now.ids.size > 1 && [...withFrame(design, new Set([frame.id]))].join() === [...now.ids].join()
    if (frame && isFramed && frame.type === "photo") pickExactly([frame.id])
    if (frame && (now.ids.size === 1 || isFramed)) {
      if (frame?.type === "photo" && !frame.asset && !frame.locked) onEmptyFrame(frame.id)
    }
    gesture.current = null
    setGuides({ guides: [], gaps: [] })
    setFrame(null)
  }

  /** The photo under the pointer: what is dropped there takes its place. */
  const photoAt = (event: { target: EventTarget; clientX: number; clientY: number }) => {
    const id = idAt(event)
    return (sheetAt(card, pageAt(event.target)) ?? design).elements.some((element) => element.id === id && element.type === "photo" && !element.locked) ? (id ?? null) : null
  }
  /** A right click is about what lies under it. */
  const aim = (event: { target: EventTarget; clientX: number; clientY: number }) => {
    const id = idAt(event)
    const on = goTo(pageAt(event.target))
    if (!id) pick([])
    else if (!ids.has(id)) pickExactly(withGroups(on, [id]))
  }
  const targetIn = card.sheets.findIndex(({ elements }) => elements.some(({ id }) => id === target))
  const targetBox = card.sheets[targetIn]?.elements.find(({ id }) => id === target)

  const typed = design.elements.find((element): element is TextElement => element.id === typing && element.type === "text")
  const field = typed && <TypedText key={typed.id} element={typed} onChange={(text) => change((current) => patchElements(current, new Set([typed.id]), (element) => ({ ...element, text }) as DesignElement), `type:${typed.id}`)} onDone={() => setTyping(null)} />
  const openText = () => {
    const id = pressed.current
    const photo = design.elements.find((element) => element.id === id)
    if (photo?.type === "photo" && photo.asset && !photo.locked && !playing) {
      pickExactly([photo.id])
      return onCrop(photo.id)
    }
    // What a button says is typed beside the canvas.
    if (photo?.type === "button" && !playing) {
      pickExactly([photo.id])
      return onOpenButton()
    }
    if (!id || playing || !design.elements.some((element) => element.id === id && element.type === "text" && !element.locked)) return
    pickExactly([id])
    setTyping(id)
  }

  const [only] = picked
  const isOne = picked.length === 1
  /** What the handles are for. */
  const pulled = withFrame(design, ids)
  const frameBox = useMemo(() => (picked.length === 0 ? null : picked.length === 1 && picked[0] ? picked[0] : { ...around(picked), rotate: 0 }), [picked])
  const isFull = card.sheets.length >= MAX_SHEETS
  // Above what is picked, but never off the sheet.
  const quickAt = useMemo(() => {
    if (picked.length === 0) return null
    const box = around(picked)
    return { left: Math.min(SHEET_WIDTH * scale - QUICK.w, Math.max(QUICK.w, (box.x + box.w / 2) * scale)), top: Math.min(height * scale - QUICK.h, Math.max(-QUICK.h / 2, box.y * scale - QUICK.h - 6)) }
  }, [picked, scale, height])
  const canPull = picked.some(({ locked }) => !locked) && !typing && !playing && !crop
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-muted">
    <div className="relative min-h-0 flex-1">
      <ContextMenu
        disabled={playing || typing !== null}
        onOpenChange={(open) => {
          isMenuOpen.current = open
          if (open) gesture.current = null
        }}
      >
      <ContextMenuTrigger
        ref={room}
        role="group"
        aria-label={t.canvas}
        className={cn("flex size-full touch-none overflow-auto select-none", space && "cursor-grab active:cursor-grabbing")}
        onContextMenuCapture={(event) => event.nativeEvent instanceof MouseEvent && aim(event)}
        // The finger that opened the menu is still down; lifting it must not count as a tap beside the menu.
        onTouchEnd={(event) => isMenuOpen.current && event.preventDefault()}
        onScroll={follow}
        onPointerDownCapture={touch}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onDoubleClick={openText}
        onDragOver={(event) => {
          event.preventDefault()
          setTarget(photoAt(event))
        }}
        onDragLeave={() => setTarget(null)}
        onDrop={(event) => {
          event.preventDefault()
          setTarget(null)
          goTo(pageAt(event.target))
          const onto = photoAt(event)
          const files = [...event.dataTransfer.files]
          const asset = event.dataTransfer.getData(ASSET_DRAG)
          if (files.length > 0) onDropFiles(files, onto)
          else if (asset) onDropAsset(asset, onto, pointOn(event))
        }}
      >
        <div dir="ltr" className="m-auto flex shrink-0 flex-col items-center gap-2 pb-4">
        {card.sheets.map((each, index) => (
        <section key={each.id} data-page={index} aria-label={t.page(index + 1)} className="flex flex-col items-center">
        <PageHead editor={editor} index={index} onAdded={onAddedPage} />
        <div className="relative shrink-0 shadow-lg" style={{ width: SHEET_WIDTH * scale, height: sheetOf({ size: sizeOf(card, each) }).height * scale }}
          ref={(node) => {
            if (node) sheets.current.set(each.id, node)
            else sheets.current.delete(each.id)
          }}>
          {index !== view ? <SheetDrawing sheet={each} size={sizeOf(card, each)} names={names} /> : <Drawing design={playing ? withoutEmpty(design) : design} names={names} playing={playing} typing={field && typed ? { id: typed.id, field } : null} />}
          {targetBox && index === targetIn && <div className="pointer-events-none absolute rounded-sm bg-primary/20 ring-4 ring-primary" style={{ left: targetBox.x * scale, top: targetBox.y * scale, width: targetBox.w * scale, height: targetBox.h * scale, transform: `rotate(${targetBox.rotate}deg)` }} />}
          {index === view && <div className="pointer-events-none absolute inset-0">
            {guides.guides.map(({ axis, at }) => (
              <div key={axis} className={cn("absolute bg-primary", axis === "x" ? "inset-y-0 w-px" : "inset-x-0 h-px")} style={axis === "x" ? { left: at * scale } : { top: at * scale }} />
            ))}
            {guides.gaps.map(({ axis, from, to, at }) => (
              // Two equal bars say that the distances are the same.
              <div key={`${axis}${from}`} className={cn("absolute border-primary", axis === "x" ? "h-2 -translate-y-1/2 border-x" : "w-2 -translate-x-1/2 border-y")} style={axis === "x" ? { left: from * scale, width: (to - from) * scale, top: at * scale } : { top: from * scale, height: (to - from) * scale, left: at * scale }}>
                <div className={cn("absolute bg-primary", axis === "x" ? "inset-x-0 top-1/2 h-px" : "inset-y-0 left-1/2 w-px")} />
              </div>
            ))}
            {frame && <div className="absolute border border-primary bg-primary/10" style={{ left: frame.x * scale, top: frame.y * scale, width: frame.w * scale, height: frame.h * scale }} />}
            {!playing && picked.length > 1 && picked.map(({ id, x, y, w, h, rotate }) => <div key={id} className="absolute border border-primary/60" style={{ left: x * scale, top: y * scale, width: w * scale, height: h * scale, transform: `rotate(${rotate}deg)` }} />)}
            {!playing && crop && <CropGhost element={crop.element} size={crop.size} scale={scale} onPointerDown={(event) => { event.stopPropagation(); if (event.button === 0) begin(event, { type: "slide", ...crop }) }} />}
            {!playing && !crop && frameBox && (
              <div className={cn("absolute border-2 border-primary", only?.locked && isOne && "border-dashed")} style={{ left: frameBox.x * scale, top: frameBox.y * scale, width: frameBox.w * scale, height: frameBox.h * scale, transform: `rotate(${frameBox.rotate}deg)` }}>
                {canPull && handlesOf(design.elements.filter(({ id }) => pulled.has(id))).map(({ sx, sy }) => (
                  // The dot is small, the place to press is not.
                  <span key={`${sx}${sy}`} className="pointer-events-auto absolute grid size-7 -translate-1/2 place-items-center" style={{ left: `${50 + sx * 50}%`, top: `${50 + sy * 50}%`, cursor: sx * sy > 0 ? "nwse-resize" : sx * sy < 0 ? "nesw-resize" : sx ? "ew-resize" : "ns-resize" }} onPointerDown={(event) => { event.stopPropagation(); begin(event, { type: "resize", handle: { sx, sy } }, pulled) }}>
                    <span className={cn("border-2 border-primary bg-white", sx && sy ? "size-3 rounded-full" : sx ? "h-4 w-1.5 rounded-full" : "h-1.5 w-4 rounded-full")} />
                  </span>
                ))}
                {canPull && isOne && pulled.size === 1 && (
                  <span className="pointer-events-auto absolute start-1/2 -bottom-10 grid size-8 -translate-x-1/2 cursor-grab place-items-center rounded-full border bg-background text-primary shadow-sm" onPointerDown={(event) => { event.stopPropagation(); begin(event, { type: "turn" }) }}>
                    <RotateCwIcon className="size-4" />
                  </span>
                )}
              </div>
            )}
            {!typing && !playing && !crop && quick && quickAt && <div dir={document.documentElement.dir} className="pointer-events-auto absolute z-10 flex w-max -translate-x-1/2 gap-0.5 rounded-lg border bg-background p-0.5 shadow-md" style={quickAt} onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>{quick}</div>}
          </div>}
        </div>
        </section>
        ))}
        {!isFull && (
          <Button variant="outline" size="lg" className="mt-2 w-full max-w-80" onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              editor.turn((current) => addSheet(current, current.sheets.length - 1))
              onAddedPage()
            }}>
            <PlusIcon data-icon="inline-start" />{t.addPage}
          </Button>
        )}
        </div>
      </ContextMenuTrigger>
      {menu}
      </ContextMenu>
      {ink && !playing && <Ink design={design} pen={ink.pen} onAim={({ clientY }) => goTo(pageNear(clientY))} onScroll={(by) => room.current?.scrollBy(by)} pointOn={pointOn} onStroke={ink.onStroke} />}
      {actions}
    </div>
      {footer && <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-t bg-background px-3">
        {footer}
        <div className="ms-auto flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" aria-label={t.zoomOut} disabled={zoom <= MIN_ZOOM} onClick={() => zoomTo(zoom / 1.25)}>
            <MinusIcon />
          </Button>
          <div className="w-28 max-lg:hidden"><Slider aria-label={t.zoomView} min={MIN_ZOOM} max={MAX_ZOOM} step={0.05} value={[zoom]} onValueChange={(next) => zoomTo(Array.isArray(next) ? (next[0] ?? zoom) : next)} /></div>
          <Button size="icon-sm" variant="ghost" aria-label={t.zoomIn} disabled={zoom >= MAX_ZOOM} onClick={() => zoomTo(zoom * 1.25)}>
            <PlusIcon />
          </Button>
          <Button size="sm" variant="ghost" title={t.zoomFit} aria-label={`${t.zoomFit}: ${Math.round(zoom * 100)}%`} className="w-14 tabular-nums" onClick={() => zoomTo(1)}>{Math.round(zoom * 100)}%</Button>
        </div>
      </div>}
    </div>
  )
}
