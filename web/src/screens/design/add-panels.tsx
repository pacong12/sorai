import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ImageIcon, LockIcon, LockOpenIcon, PenLineIcon, ShapesIcon, SmileIcon, SquareMousePointerIcon, TimerIcon, Trash2Icon, TypeIcon, UploadIcon } from "lucide-react"
import { useMemo, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { cn } from "cn"
import { DECOR, DECOR_GROUPS, type DecorName, decorPicture } from "@domain/design/decor"
import { copiesOf, moveLayer, patchElements, reorder, resizeSheet, showTokens, withStyleOf } from "@domain/design/edit"
import { contrast } from "@domain/design/checks"
import { defaultFont, DESIGN_FONTS } from "@domain/design/fonts"
import { ADDRESS_TOKEN, BUTTON_ACTIONS, type ButtonAction, DATE_TOKEN, type Flow, hasOwnSizes, MAX_SHEETS, type Design, type DesignElement, EVENT_TOKEN, fontsIn, GUEST_TOKEN, type Names, newButton, newCountdown, newDecor, newPhoto, newShape, newText, PEOPLE_TOKEN, PLACE_TOKEN, SENDER_TOKEN, type Shape, SHAPES, SHEET_SIZES, SHEET_WIDTH, sheetOf, TIME_TOKEN, WEATHERS } from "@domain/design/model"
import type { Pen } from "@domain/design/ink"
import { ORNAMENTS, ratioOf } from "@domain/design/ornaments"
import { longDesign, sectionDesign, type SectionWords, SECTIONS } from "@domain/design/sections"
import { addSection, cardOf, inPlaceOf, openingOf, openingsFor, photosOn, withFlow, withOpening } from "@domain/design/sheets"
import { coupleOf, blankDesign, restyle, type Sample, sampleDesign, samplesFor, type SampleWords, styleOf } from "@domain/design/samples"
import { fontStack, paintCss } from "@domain/design/style"
import { useConfirm } from "@/components/confirm"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/lib/api"
import { m, messageText, site } from "@/lib/i18n"
import { INCLUDED_PHOTOS } from "@domain/billing"
import { Drawing } from "./drawing"
import { ChoiceField, ColorField, type Colors, PaintField, Part, RangeField } from "./fields"
import { ASSET_DRAG } from "./stage"
import { StockPhotos } from "./stock-photos"
import { t, tokenNames } from "./texts"
import type { Editor } from "./use-editor"
import { useFonts } from "./use-fonts"

const Hint = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>

export type AddProps = { editor: Editor; /** Puts something new in the middle of what is there, and picks it. */ add: (elements: DesignElement[]) => void; locale: string }

/** Where something this large lands: the middle, a bit lower for each one already there so they do not hide each other. */
function middle({ elements, size }: Design, w: number, h: number) {
  const step = (elements.length % 6) * 24
  return { x: (SHEET_WIDTH - w) / 2 + step, y: (sheetOf({ size }).height - h) / 2 + step, w, h }
}

type SamplesProps = { editor: Editor; words: SampleWords; /** T-128, invitations only. */ sections: SectionWords | null; occasion: string; names: Names }

/** Someone who comes from a design in the catalog finds it first. */
function samplesHere(occasion: string): Sample[] {
  const start = new URLSearchParams(window.location.search).get("start")
  return samplesFor(occasion).toSorted((a, b) => Number(b === start) - Number(a === start))
}

/** The long page is for invitations; the sheets of a card can be swiped, turned as in a book, or folded. Both can come in an envelope (T-130). */
export function SamplesPanel({ sections, ...props }: SamplesProps) {
  const { card, turn } = props.editor
  const opening = openingOf(card, props.occasion) ?? "none"
  return (
    <div className="flex flex-col gap-4">
      <ChoiceField label={t.flow} options={sections ? IN_ORDER : IN_ORDER.filter((flow) => flow !== "scroll")} names={t.flows} value={card.flow} onChange={(flow) => turn((current, at) => ({ card: withFlow(current, flow), at }))} />
      <Hint>{t.flowHints[card.flow]}</Hint>
      <ChoiceField label={t.opening} options={["none", ...openingsFor(props.occasion)] as const} names={t.openings} value={opening} onChange={(next) => turn((current, at) => ({ card: withOpening(current, next === "none" ? null : next), at }))} />
      {opening !== "none" && <Hint>{t.openingHint}</Hint>}
      {sections && card.flow !== "swipe" ? <LongSamples {...props} sections={sections} /> : <SheetSamples {...props} />}
    </div>
  )
}
const IN_ORDER = ["scroll", "swipe", "book", "fold"] as const satisfies readonly Flow[]

/** Whole invitations to start from, and the parts of one to add. */
function LongSamples({ editor, sections: words, occasion, names }: Omit<SamplesProps, "words" | "sections"> & { sections: SectionWords }) {
  const confirm = useConfirm()
  const { card, view, turn, pick } = editor
  const [covers] = useState(() => samplesHere(occasion).map((sample) => [sample, sectionDesign("cover", sample, words)] as const))
  const look = card.look ?? covers[0]?.[0] ?? "blossom"
  const parts = useMemo(() => SECTIONS.map((section) => [section, sectionDesign(section, look, words)] as const), [look, words])
  useFonts([...covers, ...parts].flatMap(([, { elements }]) => fontsIn(elements)))
  const isEmpty = card.sheets.every(({ elements }) => elements.length === 0)
  const isFull = card.sheets.length >= MAX_SHEETS && editor.design.elements.length > 0
  const use = (sample: Sample) => {
    const go = async () => {
      turn((current) => ({ card: { ...inPlaceOf(current, longDesign(sample, words)), look: sample }, at: 0 }))
      pick([])
      return true
    }
    if (isEmpty) void go()
    else confirm({ title: t.replaceTitle, description: t.replaceAllIntro, action: t.replace, destructive: false, onConfirm: go })
  }
  const tile = (key: string, name: string, design: Design, onClick: () => void, disabled = false) => (
    <Button key={key} variant="outline" className="h-auto flex-col justify-start gap-1.5 p-1.5 whitespace-normal" disabled={disabled} onClick={onClick}>
      <span aria-hidden="true" className="pointer-events-none w-full overflow-hidden rounded-md"><Drawing design={design} names={names} /></span>
      {name}
    </Button>
  )
  return (
    <>
      {!isEmpty && (
        <Part title={t.addSection}>
          <Hint>{isFull ? t.pagesFull : t.addSectionHint}</Hint>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {parts.map(([section, design]) => tile(section, t.sections[section], design, () => { turn((current) => addSection(current, view, design)); pick([]) }, isFull))}
          </div>
        </Part>
      )}
      <Part title={t.tabs.samples}>
        <Hint>{t.samplesIntro}</Hint>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-2">{covers.map(([sample, design]) => tile(sample, t.samples[sample], design, () => use(sample)))}</div>
      </Part>
    </>
  )
}

function SheetSamples({ editor, words, occasion, names }: Omit<SamplesProps, "sections">) {
  const confirm = useConfirm()
  const [samples] = useState(() => samplesHere(occasion).map((sample) => [sample, sampleDesign(sample, words)] as const))
  useFonts(samples.flatMap(([, { elements }]) => fontsIn(elements)))
  // T-130: a card of one sheet that is folded or bound has nothing inside yet, so its sample brings that along.
  const needsInside = editor.card.sheets.length === 1 && (editor.card.flow === "book" || editor.card.flow === "fold")
  const use = (design: Design, sample?: Sample) => {
    const go = async () => {
      if (needsInside && sample) {
        editor.turn((current) => ({ card: withOpening(withFlow(cardOf(...coupleOf(sample, words)), current.flow), current.opening ?? null), at: 0 }))
        editor.pick([])
        return true
      }
      // Ids of its own, since the same sample can be on two sheets.
      editor.change((current) => {
        // The other sheets have a size already.
        const fitting = editor.card.sheets.length > 1 ? resizeSheet(design, current.size) : design
        return { ...fitting, elements: copiesOf(fitting.elements, 0) }
      })
      editor.pick([])
      return true
    }
    if (editor.design.elements.length === 0) void go()
    else confirm({ title: t.replaceTitle, description: t.replaceIntro, action: t.replace, destructive: false, onConfirm: go })
  }
  return (
    <div className="flex flex-col gap-3">
      {editor.design.elements.length > 0 && (
        <Part title={t.style}>
          <Hint>{t.styleHint}</Hint>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-4">
            {samples.map(([sample]) => {
              const { font, background, panel, heading } = styleOf(sample, words.locale)
              return (
                <Button key={sample} variant="outline" aria-label={`${t.style}: ${t.samples[sample]}`} title={t.samples[sample]} className="aspect-square h-auto p-2" style={{ background: paintCss(background) }} onClick={() => editor.change((current) => restyle(current, sample, words.locale))}>
                  <span aria-hidden="true" className="grid size-full place-items-center rounded-sm text-xl leading-none" style={{ background: paintCss(panel), color: heading, fontFamily: fontStack(font) }}>Aa</span>
                </Button>
              )
            })}
          </div>
        </Part>
      )}
      <Hint>{t.samplesIntro}</Hint>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-2">
        {samples.map(([sample, design]) => (
          <Button key={sample} variant="outline" className="h-auto flex-col gap-1.5 p-1.5 whitespace-normal" onClick={() => use(design, sample)}>
            <span aria-hidden="true" className="pointer-events-none w-full overflow-hidden rounded-md">
              <Drawing design={design} names={names} />
            </span>
            {t.samples[sample]}
          </Button>
        ))}
        <Button variant="outline" className="h-auto min-h-24 flex-col gap-1.5 p-1.5 whitespace-normal" onClick={() => use(blankDesign())}>
          {t.blank}
        </Button>
      </div>
    </div>
  )
}

export function TextPanel({ editor, add, locale, isInvitation }: AddProps & { isInvitation: boolean }) {
  const text = (text: string, size: number, h: number) => () => add([newText({ ...middle(editor.design, 780, h), text, size, font: defaultFont(locale, size > 80 ? "classic" : "literary") })])
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-12 text-base font-semibold" onClick={text(t.headingText, 110, 132)}>{t.addHeading}</Button>
        <Button variant="outline" className="h-12" onClick={text(t.bodyText, 48, 58)}>{t.addBody}</Button>
        <Button variant="outline" className="h-12" onClick={text(GUEST_TOKEN, 72, 86)}>{t.addGuest}</Button>
        {!isInvitation && <Button variant="outline" className="h-12" onClick={text(SENDER_TOKEN, 60, 72)}>{t.addSender}</Button>}
      </div>
      <Hint>{t.tokenHint}</Hint>
    </div>
  )
}

/** The color on this background that is easiest to read. */
const readable = ({ background }: Design) => {
  const ground = background.type === "solid" ? background.color : background.from
  return contrast("#2b2540", ground) > contrast("#ffffff", ground) ? "#2b2540" : "#ffffff"
}

type EventProps = AddProps & { /** Buttons in the language of the page. */ words: Readonly<Record<ButtonAction, string>>; hasEvent: boolean }

/** T-112, invitations only: what the page already says, and what guests can press. */
export function EventPanel({ editor, add, locale, words, hasEvent }: EventProps) {
  const color = readable(editor.design)
  const fact = (text: string, size: number) => () => add([newText({ ...middle(editor.design, 820, size * 1.2), text, size, color, font: defaultFont(locale, size > 80 ? "classic" : "literary") })])
  const font = defaultFont(locale, "clean")
  const press = (does: ButtonAction) => () => {
    const made = newButton({ ...middle(editor.design, 560, 112), does, text: words[does], font, bold: DESIGN_FONTS[font].bold, paint: { type: "solid", color }, color: color === "#ffffff" ? "#2b2540" : "#ffffff" })
    // Another button looks like the one before and goes right below it.
    const last = editor.design.elements.findLast((element) => element.type === "button")
    if (!last) return add([made])
    const { x, w, h, rotate } = last
    const y = last.y + h + 24
    const fits = rotate === 0 && y + h <= sheetOf(editor.design).height
    add([{ ...withStyleOf(made, last), w, h, ...(fits ? { x, y } : {}) }])
  }
  const count = () => add([newCountdown({ ...middle(editor.design, 820, 190), font, bold: DESIGN_FONTS[font].bold, paint: { type: "solid", color }, color: color === "#ffffff" ? "#2b2540" : "#ffffff" })])
  return (
    <>
      <Part>
        <Hint>{t.eventHint}</Hint>
        {!hasEvent && <p role="status" className="rounded-lg bg-accent p-3 text-sm">{t.noEvent}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(PEOPLE_TOKEN, 110)}>{t.addPeople}</Button>
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(DATE_TOKEN, 52)}>{t.addDate}</Button>
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(TIME_TOKEN, 52)}>{t.addTime}</Button>
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(PLACE_TOKEN, 52)}>{t.addPlace}</Button>
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(EVENT_TOKEN, 52)}>{t.addEvent}</Button>
          <Button variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={fact(ADDRESS_TOKEN, 40)}>{t.addAddress}</Button>
        </div>
        <Button variant="outline" className="h-12" onClick={count}><TimerIcon data-icon="inline-start" />{t.kinds.countdown}</Button>
      </Part>
      <Part title={t.buttons}>
        <Hint>{t.buttonsHint}</Hint>
        <div className="flex flex-col gap-2">
          {BUTTON_ACTIONS.filter((does) => does !== "open" || hasOwnSizes(editor.card)).map((does) => <Button key={does} variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={press(does)}>{t.buttonWords[does]}</Button>)}
        </div>
      </Part>
    </>
  )
}

export function DrawPanel({ pen, onPen, colors, onDone }: { pen: Pen; onPen: (pen: Pen) => void; colors: Colors; onDone: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Hint>{t.drawHint}</Hint>
      <ColorField label={t.color} value={pen.color} colors={colors} onChange={(color) => onPen({ ...pen, color })} />
      <RangeField label={t.thickness} value={pen.line} min={2} max={60} onChange={(line) => onPen({ ...pen, line })} />
      <Button className="h-10" onClick={onDone}><CheckIcon data-icon="inline-start" />{t.drawDone}</Button>
    </div>
  )
}

export type Asset = { storageKey: string; width: number; height: number; isMine: boolean }

export const photoFrom = (design: Design, { storageKey, width, height }: Asset) => {
  const w = Math.min(620, (720 * width) / height)
  return newPhoto({ ...middle(design, w, (w * height) / width), asset: storageKey })
}

const FRAME = { rect: [480, 600], arch: [460, 620], ticket: [620, 400], wave: [600, 460], hexagon: [560, 500] } as const satisfies Partial<Record<Shape, readonly [number, number]>>
const sizeOf = (shape: Shape): readonly [number, number] => (shape in FRAME ? FRAME[shape as keyof typeof FRAME] : [520, 520])

/** Shapes that wait for a photo. */
function Frames({ editor, onFrame }: { editor: Editor; onFrame: (frame: DesignElement) => void }) {
  return (
    <Part title={t.frames}>
      <Hint>{t.framesHint}</Hint>
      <div className="grid grid-cols-6 gap-1">
        {SHAPES.map((shape) => (
          <Button key={shape} variant="ghost" aria-label={`${t.frames}: ${t.shapes[shape]}`} title={t.shapes[shape]} className="aspect-square h-auto p-1" onClick={() => onFrame(newPhoto({ ...middle(editor.design, ...sizeOf(shape)), shape, asset: null }))}>
            <span className="block size-full [container-type:size]">
              <span className="dz-in bg-muted-foreground/60" data-type="shape" data-shape={shape} style={shape === "rounded" ? { borderRadius: "25%" } : undefined} />
            </span>
          </Button>
        ))}
      </div>
    </Part>
  )
}

type PhotosProps = AddProps & { /** Free photos to search in. */ hasStock: boolean; onTaken: (asset: Asset) => void; /** Of one photo; null while photos are free. */ price: string | null; assets: readonly Asset[]; /** Lays down an empty frame. */ onFrame: (frame: DesignElement) => void; /** Takes the place of the picked photo. */ onReplace: ((asset: string) => void) | null; uploading: boolean; onUpload: (files: File[]) => void; onDeleted: (key: string) => void }

export function PhotosPanel({ editor, add, hasStock, onTaken, price, assets, onFrame, onReplace, uploading, onUpload, onDeleted }: PhotosProps) {
  const input = useRef<HTMLInputElement>(null)
  const confirm = useConfirm()
  const remove = (key: string) => async () => {
    const result = await api(`/assets/${key}`, z.unknown(), { method: "DELETE" })
    if (result.ok) onDeleted(key)
    else toast.error(messageText(result.code))
    return result.ok
  }
  return (
    <div className="flex flex-col gap-3">
      {/* While a frame waits for its photo, the photos come first. */}
      <div className={cn(onReplace && "order-last")}><Frames editor={editor} onFrame={onFrame} /></div>
      <Input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        aria-label={t.upload}
        className="hidden"
        onChange={(event) => {
          onUpload([...(event.target.files ?? [])])
          event.target.value = ""
        }}
      />
      {onReplace && <p role="status" className="rounded-lg bg-accent p-3 text-sm">{t.replacePhotoHint}</p>}
      <Button disabled={uploading} className="h-10" onClick={() => input.current?.click()}>
        {uploading ? <Spinner data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
        {uploading ? m.processing : t.upload}
      </Button>
      <Hint>{t.uploadHint}</Hint>
      {hasStock && <StockPhotos onTaken={onTaken} />}
      {price && <Hint>{`${site.photosIncluded(INCLUDED_PHOTOS)}. ${t.photoPrice(photosOn(editor.card).length, price)}`}</Hint>}
      {assets.length === 0 ? (
        <Hint>{t.noPhotos}</Hint>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-2">
          {assets.map((asset, index) => (
            <li key={asset.storageKey} className="relative" draggable onDragStart={(event) => event.dataTransfer.setData(ASSET_DRAG, asset.storageKey)}>
              <Button variant="outline" aria-label={t.addPhoto(index + 1)} className="aspect-square h-auto w-full overflow-hidden p-0" onClick={() => (onReplace ? onReplace(asset.storageKey) : add([photoFrom(editor.design, asset)]))}>
                <img src={`/asset/${asset.storageKey}`} alt="" loading="lazy" draggable={false} className="size-full object-contain" />
              </Button>
              {asset.isMine && (
                <Button size="icon-sm" variant="secondary" aria-label={t.deletePhoto(index + 1)} className="absolute end-1 top-1" onClick={() => confirm({ title: t.deletePhotoTitle, action: t.delete, onConfirm: remove(asset.storageKey) })}>
                  <Trash2Icon />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {assets.length > 0 && <Hint>{t.unusedPhotos}</Hint>}
    </div>
  )
}

export function DecorPanel({ editor, add }: AddProps) {
  const lay = (name: DecorName, w = 240) => () => add([newDecor({ ...middle(editor.design, w, Math.round(w * ratioOf(name))), name })])
  const ornaments = (
    <Part key="ornaments" title={t.decor.ornaments}>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-8 lg:grid-cols-4">
        {ORNAMENTS.map((name, index) => (
          <Button key={name} variant="ghost" aria-label={`${t.decor.ornaments} ${index + 1}`} className="aspect-square h-auto p-1" onClick={lay(name, name.endsWith("band") || name.endsWith("scene") ? SHEET_WIDTH : 480)}>
            <img src={decorPicture(name)} alt="" loading="lazy" className="size-full object-contain" />
          </Button>
        ))}
      </div>
    </Part>
  )
  return [ornaments, ...DECOR_GROUPS.map((group) => (
    <Part key={group} title={t.decor[group]}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1">
        {DECOR[group].map((name, index) => (
          <Button key={name} variant="ghost" aria-label={`${t.decor[group]} ${index + 1}`} className="aspect-square h-auto p-1.5" onClick={lay(name)}>
            <img src={decorPicture(name)} alt="" loading="lazy" className="size-full" />
          </Button>
        ))}
      </div>
    </Part>
  ))]
}

export function ShapesPanel({ editor, add }: AddProps) {
  const lay = (shape: Shape) => () => add([newShape({ ...middle(editor.design, 360, shape === "wave" || shape === "ticket" ? 200 : 360), shape })])
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-3">
      {SHAPES.map((shape) => (
        <Button key={shape} variant="outline" className="h-auto flex-col gap-1.5 p-2 text-xs whitespace-normal" onClick={lay(shape)}>
          <span className="block size-10 [container-type:size]">
            <span className="dz-in bg-primary" data-type="shape" data-shape={shape} style={shape === "rounded" ? { borderRadius: "25%" } : undefined} />
          </span>
          {t.shapes[shape]}
        </Button>
      ))}
    </div>
  )
}

export function BackgroundPanel({ editor, colors, onPhotoColors }: { editor: Editor; colors: Colors; onPhotoColors: ((asset: string) => void) | null }) {
  const { design, change } = editor
  const photos = photosOn(editor.card)
  return (
    <>
      <Part title={t.sheet}>
        <ChoiceField label={t.sheet} hideLabel options={SHEET_SIZES} names={t.sheets} value={design.size} onChange={(size) => change((current) => resizeSheet(current, size))} />
      </Part>
      <Part title={t.tabs.background}>
        <PaintField value={design.background} colors={colors} onChange={(background) => change((current) => ({ ...current, background }), "background")} />
      </Part>
      <Part title={t.weather}>
        <ChoiceField label={t.weather} hideLabel options={WEATHERS} names={t.weathers} value={design.weather} onChange={(weather) => change((current) => ({ ...current, weather }))} />
      </Part>
      {photos.length > 0 && onPhotoColors && (
        <Part title={t.colorsFrom}>
          <div className="flex flex-wrap gap-2">
            {photos.map((asset, index) => (
              <Button key={asset} variant="outline" aria-label={`${t.colorsFrom} ${index + 1}`} className="size-14 overflow-hidden p-0" onClick={() => onPhotoColors(asset)}>
                <img src={`/asset/${asset}`} alt="" className="size-full object-cover" />
              </Button>
            ))}
          </div>
        </Part>
      )}
    </>
  )
}

const ICONS = { text: TypeIcon, photo: ImageIcon, shape: ShapesIcon, decor: SmileIcon, draw: PenLineIcon, button: SquareMousePointerIcon, countdown: TimerIcon }

export function LayersPanel({ editor }: { editor: Editor }) {
  const { design, ids, change, pick } = editor
  const [renaming, setRenaming] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const dragged = useRef<string | null>(null)
  if (design.elements.length === 0) return <Hint>{t.noLayers}</Hint>
  const nameOf = (element: DesignElement) => element.label || (element.type === "text" ? showTokens(element.text, tokenNames()).trim() || t.kinds.text : element.type === "button" ? element.text.trim() || t.kinds.button : element.type === "shape" ? t.shapes[element.shape] : element.type === "photo" ? element.alt || t.kinds.photo : t.kinds[element.type])
  const rename = (id: string, label: string) => {
    setRenaming(null)
    change((current) => patchElements(current, new Set([id]), (element) => ({ ...element, label: label.trim() || undefined })))
  }
  return (
    <>
    <Hint>{t.layersHint}</Hint>
    <ul className="mt-3 flex flex-col gap-1">
      {design.elements.toReversed().map((element, index, all) => {
        const Icon = ICONS[element.type]
        const only = new Set([element.id])
        const name = nameOf(element)
        return (
          <li key={element.id} className={cn("flex items-center gap-0.5 rounded-lg", ids.has(element.id) && "bg-accent", over === element.id && "ring-2 ring-primary")}
            draggable={renaming === null}
            onDragStart={(event) => {
              dragged.current = element.id
              event.dataTransfer.effectAllowed = "move"
              event.dataTransfer.setData("text/plain", name)
            }}
            onDragOver={(event) => {
              if (!dragged.current) return
              event.preventDefault()
              setOver(element.id)
            }}
            onDrop={(event) => {
              event.preventDefault()
              const id = dragged.current
              if (id) change((current) => moveLayer(current, id, element.id))
            }}
            onDragEnd={() => {
              dragged.current = null
              setOver(null)
            }}>
            {renaming === element.id ? (
              <Input autoFocus aria-label={t.rename} maxLength={40} defaultValue={name} className="min-w-0 flex-1" onFocus={(event) => event.target.select()} onBlur={(event) => rename(element.id, event.target.value === nameOf({ ...element, label: undefined }) ? "" : event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur()
                  if (event.key === "Escape") setRenaming(null)
                }} />
            ) : (
            <Button variant="ghost" aria-pressed={ids.has(element.id)} className="min-w-0 flex-1 justify-start gap-2" onClick={() => pick([element.id])} onDoubleClick={() => setRenaming(element.id)} onKeyDown={(event) => event.key === "F2" && setRenaming(element.id)}>
              {element.type === "decor" || (element.type === "photo" && element.asset) ? <img src={element.type === "decor" ? decorPicture(element.name) : `/asset/${element.asset}`} alt="" className="size-6 shrink-0 object-contain" /> : <Icon className="mx-1 text-muted-foreground" />}
              <span className="truncate font-normal">{name}</span>
            </Button>
            )}
            <Button size="icon-sm" variant="ghost" aria-label={`${t.order.forward}: ${name}`} disabled={index === 0} onClick={() => change((current) => reorder(current, only, "forward"))}>
              <ArrowUpIcon />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label={`${t.order.backward}: ${name}`} disabled={index === all.length - 1} onClick={() => change((current) => reorder(current, only, "backward"))}>
              <ArrowDownIcon />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label={`${element.locked ? t.unlock : t.lock}: ${name}`} onClick={() => change((current) => patchElements(current, only, (each) => ({ ...each, locked: !each.locked })))}>
              {element.locked ? <LockIcon /> : <LockOpenIcon className="text-muted-foreground" />}
            </Button>
          </li>
        )
      })}
    </ul>
    </>
  )
}
