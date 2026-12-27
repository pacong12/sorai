import { ArrowUpDownIcon, BlendIcon, BoldIcon, CheckIcon, CropIcon, ImageUpIcon, ItalicIcon, MinusIcon, MoveIcon, PaintbrushIcon, PipetteIcon, PlusIcon, ShapesIcon, SlidersHorizontalIcon, SparklesIcon, SquareIcon, SunIcon, TextAlignCenterIcon, TextAlignEndIcon, TextAlignStartIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "cn"
import { DESIGN_FONTS } from "@domain/design/fonts"
import { type DesignElement, FONT_SIZE, PHOTO_FILTERS, SHAPES, type TextElement } from "@domain/design/model"
import { paintCss } from "@domain/design/style"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import { FontSelect, MotionFields, PositionFields } from "./edit-panel"
import { ChoiceField, ColorPicker, type Colors, PaintField, RangeField } from "./fields"
import { t } from "./texts"
import type { Editor } from "./use-editor"

/** A button that opens its settings right below it. */
function Drop({ label, icon: Icon, swatch, showLabel, children }: { label: string; icon?: LucideIcon; /** Shows a color instead of an icon. */ swatch?: string; showLabel?: boolean; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button size={showLabel ? "default" : "icon"} variant="ghost" aria-label={label} title={label} className="shrink-0" />}>
        {swatch !== undefined ? <span className="size-5 rounded-full border border-foreground/25" style={{ background: swatch }} /> : Icon && <Icon />}
        {showLabel && <span className="md:max-xl:hidden">{label}</span>}
      </PopoverTrigger>
      <PopoverContent className="max-h-[70dvh] w-80 max-w-[calc(100vw-1rem)] max-md:max-h-[45dvh] gap-4 overflow-y-auto p-4">{children}</PopoverContent>
    </Popover>
  )
}

const ALIGNS = { start: TextAlignStartIcon, center: TextAlignCenterIcon, end: TextAlignEndIcon }
const NEXT_ALIGN = { start: "center", center: "end", end: "start" } as const

function SizeField({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  const size = Math.round(value)
  const set = (next: number) => onChange(Math.min(FONT_SIZE.max, Math.max(FONT_SIZE.min, next)))
  return (
    <div className="flex shrink-0 items-center rounded-lg border">
      <Button size="icon-sm" variant="ghost" aria-label={`${t.size} −`} disabled={size <= FONT_SIZE.min} onClick={() => set(size - 2)}><MinusIcon /></Button>
      <Input key={size} aria-label={t.size} dir="ltr" inputMode="numeric" defaultValue={size} className="h-7 w-10 border-0 px-0 text-center tabular-nums shadow-none"
        onBlur={(event) => {
          const next = Number.parseInt(event.target.value, 10)
          if (Number.isFinite(next) && next !== size) set(next)
          else event.target.value = String(size)
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
      <Button size="icon-sm" variant="ghost" aria-label={`${t.size} +`} disabled={size >= FONT_SIZE.max} onClick={() => set(size + 2)}><PlusIcon /></Button>
    </div>
  )
}

type ToolbarProps = {
  editor: Editor
  colors: Colors
  /** The language of the card. */
  page: string
  onReplacePhoto: () => void
  /** null = its photo cannot be moved. */
  onCropPhoto: (() => void) | null
  onCopyStyle: (() => void) | null
  onPasteStyle: (() => void) | null
  /** Opens every setting there is, beside the canvas. */
  onMore: () => void
  isOpen: boolean
  /** Only below the canvas of a phone: back to the tabs it took the place of. */
  onDone: (() => void) | null
}

/** Above the canvas, or below it on a phone: what is used most for what is picked, or for the sheet when nothing is. */
export function Toolbar({ editor, colors, page, onReplacePhoto, onCropPhoto, onCopyStyle, onPasteStyle, onMore, isOpen, onDone }: ToolbarProps) {
  const { design, picked, change } = editor
  const [first] = picked
  const only = picked.length === 1 ? first : undefined
  const patch = editor.patch as (patch: Partial<TextElement> & Record<string, unknown>, key: string) => void
  const texts = picked.every(({ type }) => type === "text")
  const text = first?.type === "text" && texts ? first : undefined
  const Align = ALIGNS[text?.align ?? "center"]
  const color = (value: string, label = t.color, field = "color") => <Drop label={label} swatch={value}><ColorPicker label={label} value={value} colors={colors} onChange={(next) => patch({ [field]: next }, field)} /></Drop>
  const kind = (element: DesignElement) => {
    switch (element.type) {
      case "photo":
        return (
          <>
            <Button variant="ghost" className="shrink-0" onClick={onReplacePhoto}><ImageUpIcon data-icon="inline-start" />{element.asset ? t.replacePhoto : t.fillFrame}</Button>
            {onCropPhoto && <Button size="icon" variant="ghost" aria-label={t.movePhoto} title={t.movePhoto} onClick={onCropPhoto}><CropIcon /></Button>}
            {element.asset && (
              <Drop label={t.filter} icon={SunIcon}>
                <ChoiceField label={t.filter} options={PHOTO_FILTERS} names={t.filters} value={element.filter} onChange={(filter) => patch({ filter }, "filter")} />
                <RangeField label={t.light} value={element.light} min={50} max={150} step={5} show={(value) => `${value}%`} onChange={(light) => patch({ light }, "light")} />
              </Drop>
            )}
            <Drop label={t.frame} icon={ShapesIcon}><ChoiceField label={t.frame} options={SHAPES} names={t.shapes} value={element.shape} onChange={(shape) => patch({ shape }, "shape")} /></Drop>
          </>
        )
      case "shape":
        return (
          <>
            <Drop label={t.color} swatch={paintCss(element.paint)}><PaintField value={element.paint} colors={colors} onChange={(paint) => patch({ paint }, "paint")} /></Drop>
            <Drop label={t.kinds.shape} icon={SquareIcon}><ChoiceField label={t.kinds.shape} options={SHAPES} names={t.shapes} value={element.shape} onChange={(shape) => patch({ shape }, "shape")} /></Drop>
          </>
        )
      case "draw":
        return (
          <>
            {color(element.color)}
            <Drop label={t.thickness} icon={SlidersHorizontalIcon}><RangeField label={t.thickness} value={Math.round(element.line)} min={2} max={60} onChange={(line) => patch({ line }, "line")} /></Drop>
          </>
        )
      case "decor":
        return <Toggle className="shrink-0" pressed={element.flip} onPressedChange={(flip) => patch({ flip }, "flip")}>{t.flip}</Toggle>
      case "button":
      case "countdown":
        return (
          <>
            <div className="w-44 shrink-0 max-md:w-36"><FontSelect value={element.font} page={page} onChange={(font) => patch({ font, bold: element.bold && DESIGN_FONTS[font].bold }, "font")} /></div>
            <SizeField value={element.size} onChange={(size) => patch({ size }, "size")} />
            {element.paint && <Drop label={t.tabs.background} swatch={paintCss(element.paint)}><PaintField value={element.paint} colors={colors} onChange={(paint) => patch({ paint }, "paint")} /></Drop>}
            {color(element.color, t.letterColor)}
          </>
        )
      case "text":
        return null
    }
  }
  return (
    <div role="toolbar" aria-label={t.tabs.edit} className={cn("flex shrink-0 items-center gap-1 overflow-x-auto bg-background px-3", onDone ? "h-14 border-t [&_button]:min-h-10 [&_button]:min-w-10" : "h-12 border-b")}>
      {onDone && (
        <>
          <Button size="icon" className="shrink-0" aria-label={t.done} title={t.done} onClick={onDone}><CheckIcon /></Button>
          <Toggle className="shrink-0" pressed={isOpen} onPressedChange={onMore}><SlidersHorizontalIcon />{t.tabs.edit}</Toggle>
        </>
      )}
      {!first && <Drop label={t.tabs.background} swatch={paintCss(design.background)} showLabel><PaintField value={design.background} colors={colors} onChange={(background) => change((current) => ({ ...current, background }), "background")} /></Drop>}
      {!first && <p className="truncate ps-2 text-sm text-muted-foreground">{t.nothing}</p>}
      {text && (
        <>
          <div className="w-44 shrink-0 max-md:w-36"><FontSelect value={text.font} page={page} onChange={(font) => patch({ font, ...(DESIGN_FONTS[font].bold ? {} : { bold: false }) }, "font")} /></div>
          <SizeField value={text.size} onChange={(size) => patch({ size }, "size")} />
          {text.effect !== "gold" && color(text.color)}
          <Toggle aria-label={t.bold} title={t.bold} disabled={!DESIGN_FONTS[text.font].bold} pressed={text.bold} onPressedChange={(bold) => patch({ bold }, "bold")}><BoldIcon /></Toggle>
          <Toggle aria-label={t.italic} title={t.italic} pressed={text.italic} onPressedChange={(italic) => patch({ italic }, "italic")}><ItalicIcon /></Toggle>
          <Button size="icon" variant="ghost" aria-label={`${t.textAlign}: ${t.aligns[text.align]}`} title={t.textAlign} onClick={() => patch({ align: NEXT_ALIGN[text.align] }, "align")}><Align /></Button>
          <Drop label={t.spacing} icon={ArrowUpDownIcon}>
            <RangeField label={t.leading} value={text.leading} min={0.8} max={2.5} step={0.1} onChange={(leading) => patch({ leading }, "leading")} />
            <RangeField label={t.spacing} value={text.spacing} min={-10} max={60} onChange={(spacing) => patch({ spacing }, "spacing")} />
          </Drop>
        </>
      )}
      {only && kind(only)}
      {first && (
        <>
          <Separator orientation="vertical" className="mx-1 h-6 self-center!" />
          <Drop label={t.motion} icon={SparklesIcon} showLabel><MotionFields editor={editor} /></Drop>
          <Drop label={t.align} icon={MoveIcon} showLabel><PositionFields editor={editor} /></Drop>
          <Drop label={t.opacity} icon={BlendIcon}><RangeField label={t.opacity} value={first.opacity} min={0.1} max={1} step={0.1} show={(value) => `${Math.round(value * 100)}%`} onChange={(opacity) => patch({ opacity }, "opacity")} /></Drop>
          {onCopyStyle && <Button size="icon" variant="ghost" aria-label={t.copyStyle} title={t.copyStyle} onClick={onCopyStyle}><PipetteIcon /></Button>}
          {onPasteStyle && <Button size="icon" variant="ghost" aria-label={t.pasteStyle} title={t.pasteStyle} onClick={onPasteStyle}><PaintbrushIcon /></Button>}
          {!onDone && <Button variant="ghost" className="ms-auto shrink-0" aria-label={t.allSettings} title={t.allSettings} aria-pressed={isOpen} onClick={onMore}><SlidersHorizontalIcon /><span className="md:max-xl:hidden">{t.allSettings}</span></Button>}
        </>
      )}
    </div>
  )
}
