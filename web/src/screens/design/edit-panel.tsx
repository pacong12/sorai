import { AlignCenterHorizontalIcon, AlignCenterVerticalIcon, AlignEndHorizontalIcon, AlignEndVerticalIcon, AlignStartHorizontalIcon, AlignStartVerticalIcon, AlignHorizontalSpaceAroundIcon, AlignVerticalSpaceAroundIcon, BoldIcon, CopyIcon, GroupIcon, ImageUpIcon, MoveIcon, ItalicIcon, LockIcon, LockOpenIcon, PaintbrushIcon, PipetteIcon, ScalingIcon, TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon, Trash2Icon, UngroupIcon } from "lucide-react"
import { useState } from "react"
import { contrast } from "@domain/design/checks"
import { frameLike, type Move, patchElements, readTokens, reorder, showTokens, toggleGroup, withFrame } from "@domain/design/edit"
import { DESIGN_FONT_CODES, DESIGN_FONTS, type DesignFont, fontsFor } from "@domain/design/fonts"
import { alignShift, around, type Edge, outline, spreadShifts } from "@domain/design/geometry"
import type { PhotoSize } from "@domain/design/crop"
import { hasOwnSizes, BUTTON_ACTIONS, type ButtonElement, type CountdownElement, type DecorElement, type DesignElement, type DrawElement, ENTRANCES, FONT_SIZE, GUEST_TOKEN, LOOPS, MAX_BUTTON_TEXT, MAX_TEXT, MOTION_TIME, PHOTO_FILTERS, PHOTO_FITS, type PhotoElement, SHAPES, type ShapeElement, sheetOf, TEXT_EFFECTS, type TextElement, THINNEST } from "@domain/design/model"
import { fontStack } from "@domain/design/style"
import { TextAreaField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { locale } from "@/lib/i18n"
import { ChoiceField, ColorField, type Colors, NumberField, PaintField, Part, RangeField } from "./fields"
import { t, tokenNames } from "./texts"
import type { Editor } from "./use-editor"
import { useFonts } from "./use-fonts"

type Patch<T extends DesignElement> = (patch: Partial<T>, key: string) => void
type KindProps<T extends DesignElement> = { element: T; patch: Patch<T>; colors: Colors }

const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
const percent = (value: number) => `${Math.round(value * 100)}%`

type FontProps = { value: DesignFont; onChange: (font: DesignFont) => void; page: string }

const FontField = (props: FontProps) => (
  <div className="flex flex-col gap-2">
    <span className="text-sm">{t.font}</span>
    <FontSelect {...props} />
  </div>
)

export function FontSelect({ value, onChange, page }: FontProps) {
  const [open, setOpen] = useState(false)
  // The list shows each font in its own letters, so all of them are needed once it opens.
  useFonts(open ? DESIGN_FONT_CODES : [])
  return (
      <Select open={open} onOpenChange={setOpen} value={value} onValueChange={(next) => next && onChange(next as DesignFont)}>
        <SelectTrigger aria-label={t.font} className="w-full data-[size=default]:h-10">
          <SelectValue>{(font: DesignFont) => <span style={{ fontFamily: fontStack(font) }} className="text-base">{DESIGN_FONTS[font].family}</span>}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {fontsFor(page).map((font) => (
            <SelectItem key={font} value={font} className="py-1.5">
              <span style={{ fontFamily: fontStack(font) }} className="text-lg leading-tight">{DESIGN_FONTS[font].family}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
  )
}

function TextFields({ element, patch, colors, page }: KindProps<TextElement> & { page: string }) {
  const tokens = tokenNames()
  return (
    <Part>
      <TextAreaField label={t.words} dir="auto" rows={3} maxLength={MAX_TEXT} value={showTokens(element.text, tokens)} onChange={(event) => patch({ text: readTokens(event.target.value, tokens).slice(0, MAX_TEXT) }, "text")} />
      {element.text.includes(GUEST_TOKEN) && <TextField label={t.noGuest} maxLength={60} value={element.noGuest} onChange={(event) => patch({ noGuest: event.target.value }, "noGuest")} />}
      {element.text.includes(GUEST_TOKEN) && <Toggle variant="outline" className="h-auto min-h-8 self-start py-1.5 text-start whitespace-normal" pressed={element.fit} onPressedChange={(fit) => patch({ fit }, "fit")}>{t.fit}</Toggle>}
      <FontField value={element.font} page={page} onChange={(font) => patch({ font, bold: element.bold && DESIGN_FONTS[font].bold }, "font")} />
      <div className="flex flex-wrap items-center gap-2">
        <Toggle variant="outline" aria-label={t.bold} disabled={!DESIGN_FONTS[element.font].bold} pressed={element.bold} onPressedChange={(bold) => patch({ bold }, "bold")}><BoldIcon /></Toggle>
        <Toggle variant="outline" aria-label={t.italic} pressed={element.italic} onPressedChange={(italic) => patch({ italic }, "italic")}><ItalicIcon /></Toggle>
        <ChoiceField label={t.textAlign} hideLabel options={["start", "center", "end"] as const} names={{ start: <TextAlignStartIcon aria-label={t.aligns.start} />, center: <TextAlignCenterIcon aria-label={t.aligns.center} />, end: <TextAlignEndIcon aria-label={t.aligns.end} /> }} value={element.align} onChange={(align) => patch({ align }, "align")} />
      </div>
      <ChoiceField label={t.effect} options={TEXT_EFFECTS} names={t.effects} value={element.effect} onChange={(effect) => patch({ effect }, "effect")} />
      {element.effect !== "gold" && <ColorField label={t.color} value={element.color} colors={colors} onChange={(color) => patch({ color }, "color")} />}
      {(element.effect === "outline" || element.effect === "gradient") && <ColorField label={element.effect === "outline" ? t.edgeColor : t.gradientTo} value={element.color2} colors={colors} onChange={(color2) => patch({ color2 }, "color2")} />}
      <RangeField label={t.size} value={Math.round(element.size)} min={FONT_SIZE.min} max={300} onChange={(size) => patch({ size }, "size")} />
      <RangeField label={t.curve} value={element.curve} min={-180} max={180} step={5} show={(value) => `${value}°`} onChange={(curve) => patch({ curve }, "curve")} />
      <RangeField label={t.leading} value={element.leading} min={0.8} max={2.5} step={0.1} show={(value) => numbers.format(value)} onChange={(leading) => patch({ leading }, "leading")} />
      <RangeField label={t.spacing} value={element.spacing} min={-10} max={60} onChange={(spacing) => patch({ spacing }, "spacing")} />
      <Toggle variant="outline" className="self-start" pressed={element.shadow} onPressedChange={(shadow) => patch({ shadow }, "shadow")}>{t.shadow}</Toggle>
    </Part>
  )
}

function PhotoFields({ element, patch, colors, onReplace, onCrop, photoSize }: KindProps<PhotoElement> & { onReplace: () => void; onCrop: () => void; photoSize: PhotoSize | undefined }) {
  const frame = <ChoiceField label={t.frame} options={SHAPES} names={t.shapes} value={element.shape} onChange={(shape) => patch({ shape }, "shape")} />
  if (!element.asset)
    return (
      <Part>
        <Button className="h-10" onClick={onReplace}><ImageUpIcon data-icon="inline-start" />{t.fillFrame}</Button>
        {frame}
      </Part>
    )
  return (
    <Part>
      {photoSize && <Button variant="outline" className="h-10" onClick={onCrop}><MoveIcon data-icon="inline-start" />{t.movePhoto}</Button>}
      <Button variant="outline" className="h-10" onClick={onReplace}><ImageUpIcon data-icon="inline-start" />{t.replacePhoto}</Button>
      <ChoiceField label={t.photoFit} options={PHOTO_FITS} names={t.photoFits} value={element.fit} onChange={(fit) => patch({ fit }, "fit")} />
      {element.fit === "whole" && <ColorField label={t.ground} value={element.ground} colors={colors} onChange={(ground) => patch({ ground }, "ground")} />}
      {photoSize && !element.locked && <Button variant="outline" className="h-auto min-h-8 self-start py-1.5 text-start whitespace-normal" onClick={() => patch({ ...frameLike(element, photoSize), zoom: 1 }, `frame:${element.w}`)}><ScalingIcon data-icon="inline-start" />{t.matchFrame}</Button>}
      <ChoiceField label={t.filter} options={PHOTO_FILTERS} names={t.filters} value={element.filter} onChange={(filter) => patch({ filter }, "filter")} />
      <RangeField label={t.light} value={element.light} min={50} max={150} step={5} show={(value) => `${value}%`} onChange={(light) => patch({ light }, "light")} />
      {frame}
      <RangeField label={t.zoom} value={element.zoom} min={1} max={4} step={0.1} show={percent} onChange={(zoom) => patch({ zoom }, "zoom")} />
      <RangeField label={t.focusX} value={Math.round(element.focusX)} min={0} max={100} onChange={(focusX) => patch({ focusX }, "focusX")} />
      <RangeField label={t.focusY} value={Math.round(element.focusY)} min={0} max={100} onChange={(focusY) => patch({ focusY }, "focusY")} />
      <TextField label={t.alt} maxLength={120} value={element.alt} onChange={(event) => patch({ alt: event.target.value }, "alt")} />
      <p className="text-xs text-muted-foreground">{t.altHint}</p>
    </Part>
  )
}

const ShapeFields = ({ element, patch, colors }: KindProps<ShapeElement>) => (
  <Part>
    <PaintField value={element.paint} colors={colors} onChange={(paint) => patch({ paint }, "paint")} />
    <ChoiceField label={t.kinds.shape} hideLabel options={SHAPES} names={t.shapes} value={element.shape} onChange={(shape) => patch({ shape }, "shape")} />
  </Part>
)

const DecorFields = ({ element, patch }: KindProps<DecorElement>) => (
  <Part>
    <Toggle variant="outline" className="self-start" pressed={element.flip} onPressedChange={(flip) => patch({ flip }, "flip")}>{t.flip}</Toggle>
  </Part>
)

const DrawFields = ({ element, patch, colors }: KindProps<DrawElement>) => (
  <Part>
    <ColorField label={t.color} value={element.color} colors={colors} onChange={(color) => patch({ color }, "color")} />
    <RangeField label={t.thickness} value={Math.round(element.line)} min={2} max={60} onChange={(line) => patch({ line }, "line")} />
  </Part>
)

const LetterFields = ({ element, patch, colors, page }: KindProps<ButtonElement | CountdownElement> & { page: string }) => (
  <>
    <FontField value={element.font} page={page} onChange={(font) => patch({ font, bold: element.bold && DESIGN_FONTS[font].bold }, "font")} />
    <Toggle variant="outline" className="self-start" aria-label={t.bold} disabled={!DESIGN_FONTS[element.font].bold} pressed={element.bold} onPressedChange={(bold) => patch({ bold }, "bold")}><BoldIcon /></Toggle>
    <ColorField label={t.letterColor} value={element.color} colors={colors} onChange={(color) => patch({ color }, "color")} />
    <RangeField label={t.size} value={Math.round(element.size)} min={FONT_SIZE.min} max={200} onChange={(size) => patch({ size }, "size")} />
    <RangeField label={t.round} value={element.round} min={0} max={100} step={5} show={(value) => `${value}%`} onChange={(round) => patch({ round }, "round")} />
  </>
)

function ButtonFields({ isLong, ...props }: KindProps<ButtonElement> & { page: string; /** Only a long page and a folded card have something to open. */ isLong: boolean }) {
  const { element, patch, colors } = props
  return (
    <Part>
      <TextField label={t.words} dir="auto" maxLength={MAX_BUTTON_TEXT} value={element.text} onChange={(event) => patch({ text: event.target.value }, "text")} />
      <ChoiceField label={t.buttonDoes} options={BUTTON_ACTIONS.filter((does) => does !== "open" || isLong || element.does === "open")} names={t.buttonWords} value={element.does} onChange={(does) => patch({ does }, "does")} />
      <PaintField value={element.paint} colors={colors} onChange={(paint) => patch({ paint }, "paint")} />
      <LetterFields {...props} patch={patch as Patch<ButtonElement | CountdownElement>} />
    </Part>
  )
}

function CountdownFields(props: KindProps<CountdownElement> & { page: string }) {
  const { element, patch, colors } = props
  return (
    <Part>
      <Toggle variant="outline" className="h-auto min-h-8 self-start py-1.5 text-start whitespace-normal" pressed={element.paint !== null} onPressedChange={(on) => patch({ paint: on ? { type: "solid", color: contrast(element.color, "#ffffff") >= 4.5 ? "#ffffff" : "#2b2540" } : null }, "paint")}>{t.cellGround}</Toggle>
      {element.paint && <PaintField value={element.paint} colors={colors} onChange={(paint) => patch({ paint }, "paint")} />}
      <LetterFields {...props} patch={patch as Patch<ButtonElement | CountdownElement>} />
    </Part>
  )
}

/** Exact numbers, on a sheet 1080 wide. A picture keeps its proportions, a text is as tall as its lines. */
function PlaceFields({ element, patch }: { element: DesignElement; patch: Patch<DesignElement> }) {
  const keeps = element.type === "decor" || element.type === "draw"
  const size = (w: number, h: number) => patch({ w: Math.max(THINNEST, w), h: Math.max(THINNEST, h) }, "place")
  return (
    <div className="grid grid-cols-2 gap-2">
      <NumberField label="X" value={element.x} disabled={element.locked} onChange={(x) => patch({ x }, "place")} />
      <NumberField label="Y" value={element.y} disabled={element.locked} onChange={(y) => patch({ y }, "place")} />
      <NumberField label={t.width} value={element.w} min={THINNEST} disabled={element.locked} onChange={(w) => size(w, keeps ? (element.h * w) / element.w : element.h)} />
      <NumberField label={t.height} value={element.h} min={THINNEST} disabled={element.locked || element.type === "text"} onChange={(h) => size(keeps ? (element.w * h) / element.h : element.w, h)} />
    </div>
  )
}

const EDGES: readonly (readonly [Edge, typeof AlignStartVerticalIcon])[] = [
  ["left", AlignStartVerticalIcon],
  ["center", AlignCenterVerticalIcon],
  ["right", AlignEndVerticalIcon],
  ["top", AlignStartHorizontalIcon],
  ["middle", AlignCenterHorizontalIcon],
  ["bottom", AlignEndHorizontalIcon],
]
const MOVES: readonly Move[] = ["front", "forward", "backward", "back"]

/** How what is picked appears and moves. */
export function MotionFields({ editor: { picked, patch } }: { editor: Editor }) {
  const [first] = picked
  if (!first) return null
  const seconds = (value: number) => t.seconds(numbers.format(value))
  return (
    <>
        <ChoiceField label={t.enter} options={ENTRANCES.filter((enter) => enter !== "letters" || picked.every(({ type }) => type === "text"))} names={t.entrances} value={first.enter} onChange={(enter) => patch({ enter }, "enter")} />
        {first.enter !== "none" && (
          <>
            <RangeField label={t.delay} value={first.delay} min={0} max={MOTION_TIME.maxDelay} step={0.1} show={seconds} onChange={(delay) => patch({ delay }, "delay")} />
            <RangeField label={t.duration} value={first.duration} min={MOTION_TIME.minDuration} max={MOTION_TIME.maxDuration} step={0.1} show={seconds} onChange={(duration) => patch({ duration }, "duration")} />
          </>
        )}
        <ChoiceField label={t.loop} options={LOOPS} names={t.loops} value={first.loop} onChange={(loop) => patch({ loop }, "loop")} />
    </>
  )
}

const areOneGroup = (picked: readonly DesignElement[]) => picked.length > 1 && picked[0]?.group != null && picked.every(({ group }) => group === picked[0]?.group)

/** Where what is picked lies, how it is turned and what it covers. */
export function PositionFields({ editor }: { editor: Editor }) {
  const { design, picked, ids, change, patch } = editor
  const [first] = picked
  if (!first) return null
  const only = picked.length === 1 ? first : null
  const isGroup = areOneGroup(picked)
  // One thing lines up with the sheet, several with each other.
  const lineUp = (edge: Edge) => {
    const { width, height } = sheetOf(design)
    const frame = only || isGroup ? { x: 0, y: 0, w: width, h: height } : around(picked)
    const moved = withFrame(design, ids)
    const whole = isGroup || moved.size > ids.size ? alignShift(around(design.elements.filter(({ id }) => moved.has(id))), frame, edge) : null
    change((current) => patchElements(current, moved, (element) => {
      if (element.locked) return element
      const shift = whole ?? alignShift(around([element]), frame, edge)
      return { ...element, x: element.x + shift.x, y: element.y + shift.y }
    }))
  }
  const loose = picked.filter(({ locked }) => !locked)
  const spread = (axis: "x" | "y") => {
    const shifts = spreadShifts(loose.map(outline), axis)
    const byId = new Map(loose.map(({ id }, index) => [id, shifts[index] ?? 0]))
    change((current) => patchElements(current, new Set(byId.keys()), (element) => ({ ...element, [axis]: element[axis] + (byId.get(element.id) ?? 0) })))
  }
  return (
    <>
        {only && <PlaceFields key={only.id} element={only} patch={patch} />}
        <div className="flex flex-wrap gap-1.5">
          {EDGES.map(([edge, Icon]) => <Button key={edge} size="icon" variant="outline" aria-label={t.edges[edge]} title={t.edges[edge]} onClick={() => lineUp(edge)}><Icon /></Button>)}
          {loose.length > 2 && !isGroup && <Button size="icon" variant="outline" aria-label={t.spreadAcross} title={t.spreadAcross} onClick={() => spread("x")}><AlignHorizontalSpaceAroundIcon /></Button>}
          {loose.length > 2 && !isGroup && <Button size="icon" variant="outline" aria-label={t.spreadDown} title={t.spreadDown} onClick={() => spread("y")}><AlignVerticalSpaceAroundIcon /></Button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MOVES.map((move) => <Button key={move} size="sm" variant="outline" onClick={() => change((current) => reorder(current, ids, move))}>{t.order[move]}</Button>)}
        </div>
        {only && <RangeField label={t.rotate} value={Math.round(only.rotate)} min={-180} max={180} show={(value) => `${value}°`} onChange={(rotate) => patch({ rotate }, "rotate")} />}
        <RangeField label={t.opacity} value={first.opacity} min={0.1} max={1} step={0.1} show={percent} onChange={(opacity) => patch({ opacity }, "opacity")} />
    </>
  )
}

type EditPanelProps = { editor: Editor; colors: Colors; /** The language of the card, whose letters come first. */ page: string; onDuplicate: () => void; onDelete: () => void; /** Of an uploaded photo, in pixels. */ photoSize: (asset: string) => PhotoSize | undefined; onReplacePhoto: () => void; onCropPhoto: () => void; onCopyStyle: (() => void) | null; onPasteStyle: (() => void) | null }

/** Everything about what is picked. With several picked, only what they have in common. */
export function EditPanel({ editor, colors, page, onDuplicate, onDelete, photoSize, onReplacePhoto, onCropPhoto, onCopyStyle, onPasteStyle }: EditPanelProps) {
  const { picked, ids, change, patch } = editor
  const [first] = picked
  if (!first) return <p className="text-sm text-muted-foreground">{t.nothing}</p>
  const only = picked.length === 1 ? first : null
  const isLocked = picked.every(({ locked }) => locked)
  const isGroup = areOneGroup(picked)
  const fields = <T extends DesignElement>() => ({ colors, patch: patch as Patch<T> })
  return (
    <>
      <div className="flex flex-col gap-3 border-b pb-4">
        <p className="text-sm font-semibold">{only ? t.kinds[only.type] : t.picked(picked.length)}</p>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={onDuplicate}><CopyIcon data-icon="inline-start" />{t.duplicate}</Button>
          <Button size="sm" variant="outline" onClick={() => patch({ locked: !isLocked }, "lock")}>{isLocked ? <LockOpenIcon data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}{isLocked ? t.unlock : t.lock}</Button>
          {picked.length > 1 && <Button size="sm" variant="outline" onClick={() => change((current) => toggleGroup(current, ids))}>{isGroup ? <UngroupIcon data-icon="inline-start" /> : <GroupIcon data-icon="inline-start" />}{isGroup ? t.ungroup : t.group}</Button>}
          {onCopyStyle && <Button size="sm" variant="outline" onClick={onCopyStyle}><PipetteIcon data-icon="inline-start" />{t.copyStyle}</Button>}
          {onPasteStyle && <Button size="sm" variant="outline" onClick={onPasteStyle}><PaintbrushIcon data-icon="inline-start" />{t.pasteStyle}</Button>}
          <Button size="sm" variant="destructive" onClick={onDelete}><Trash2Icon data-icon="inline-start" />{t.delete}</Button>
        </div>
      </div>
      {only?.type === "text" && <TextFields key={only.id} element={only} page={page} {...fields<TextElement>()} />}
      {only?.type === "photo" && <PhotoFields element={only} onReplace={onReplacePhoto} onCrop={onCropPhoto} photoSize={only.asset ? photoSize(only.asset) : undefined} {...fields<PhotoElement>()} />}
      {only?.type === "shape" && <ShapeFields element={only} {...fields<ShapeElement>()} />}
      {only?.type === "decor" && <DecorFields element={only} {...fields<DecorElement>()} />}
      {only?.type === "draw" && <DrawFields element={only} {...fields<DrawElement>()} />}
      {only?.type === "button" && <ButtonFields isLong={hasOwnSizes(editor.card)} key={only.id} element={only} page={page} {...fields<ButtonElement>()} />}
      {only?.type === "countdown" && <CountdownFields element={only} page={page} {...fields<CountdownElement>()} />}
      <Part title={t.motion}><MotionFields editor={editor} /></Part>
      <Part title={t.align}><PositionFields editor={editor} /></Part>
    </>
  )
}
