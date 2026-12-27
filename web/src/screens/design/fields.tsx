import { useId, useState, type ReactNode } from "react"
import { isColor, type Paint } from "@domain/design/model"
import { paintCss } from "@domain/design/style"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ColorArea } from "./color-area"
import { t } from "./texts"

export function Part({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b py-4 first:pt-0 last:border-0">
      {title && <h3 className="text-sm font-semibold">{title}</h3>}
      {children}
    </section>
  )
}

type RangeProps = { label: string; value: number; min: number; max: number; step?: number; show?: (value: number) => string; onChange: (value: number) => void }

export function RangeField({ label, value, min, max, step = 1, show = String, onChange }: RangeProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{show(value)}</span>
      </div>
      <Slider aria-label={label} min={min} max={max} step={step} value={[value]} onValueChange={(next) => onChange(Array.isArray(next) ? (next[0] ?? value) : next)} />
    </div>
  )
}

type NumberProps = { label: string; value: number; min?: number; disabled?: boolean; onChange: (value: number) => void }
const FARTHEST = 4000

/** Takes effect while typing; a number that cannot be is left alone until it can. */
export function NumberField({ label, value, min = -FARTHEST, disabled, onChange }: NumberProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        dir="ltr"
        min={min}
        max={FARTHEST}
        disabled={disabled}
        value={draft ?? Math.round(value)}
        onChange={(event) => {
          setDraft(event.target.value)
          const next = event.target.valueAsNumber
          if (Number.isFinite(next) && next >= min && next <= FARTHEST) onChange(next)
        }}
        onBlur={() => setDraft(null)}
        className="min-w-0 tabular-nums"
      />
    </div>
  )
}

type ChoiceProps<T extends string> = { label: string; options: readonly T[]; names: Readonly<Record<T, ReactNode>>; value: T; onChange: (value: T) => void; hideLabel?: boolean }

export function ChoiceField<T extends string>({ label, options, names, value, onChange, hideLabel }: ChoiceProps<T>) {
  return (
    <div className="flex flex-col gap-2">
      {!hideLabel && <span className="text-sm">{label}</span>}
      <ToggleGroup variant="outline" size="sm" aria-label={label} value={[value]} onValueChange={([next]) => next && onChange(next as T)} className="flex-wrap">
        {options.map((option) => (
          <ToggleGroupItem key={option} value={option}>
            {names[option]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

const READY = ["#ffffff", "#f6efdf", "#ffd978", "#f59e42", "#e9527c", "#c01f45", "#7a4ad8", "#2f6fdb", "#1fa3a3", "#1f7a4d", "#6b4a2f", "#2b2540", "#111111"]

export type Colors = { used: readonly string[]; photo: readonly string[] }

function Swatches({ title, colors, onPick }: { title: string; colors: readonly string[]; onPick: (color: string) => void }) {
  if (colors.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{title}</span>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((color) => (
          <Button key={color} size="icon-sm" variant="outline" aria-label={color} className="border-foreground/20" style={{ background: color }} onClick={() => onPick(color)} />
        ))}
      </div>
    </div>
  )
}

type ColorProps = { label: string; value: string; colors: Colors; onChange: (color: string) => void }

export function ColorPicker({ label, value, colors, onChange }: ColorProps) {
  const id = useId()
  return (
    <>
      <ColorArea label={label} value={value} onChange={onChange} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id} className="text-xs">{t.colorCode}</Label>
        <Input
          key={value}
          id={id}
          dir="ltr"
          defaultValue={value}
          maxLength={7}
          spellCheck={false}
          onChange={(event) => {
            const code = event.target.value.trim().toLowerCase()
            if (isColor(code) && code !== value) onChange(code)
          }}
        />
      </div>
      <Swatches title={t.colorsPhoto} colors={colors.photo} onPick={onChange} />
      <Swatches title={t.colorsUsed} colors={colors.used} onPick={onChange} />
      <Swatches title={t.colorsReady} colors={READY} onPick={onChange} />
    </>
  )
}

export function ColorField(props: ColorProps) {
  const { label, value } = props
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" aria-label={`${label}: ${value}`} className="gap-2" />}>
          <span className="size-5 rounded-md border border-foreground/20" style={{ background: value }} />
          <bdi dir="ltr" className="text-xs uppercase">{value}</bdi>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 gap-4">
          <ColorPicker {...props} />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export function PaintField({ value, colors, onChange }: { value: Paint; colors: Colors; onChange: (paint: Paint) => void }) {
  const [first, second] = value.type === "solid" ? [value.color, "#ffd978"] : [value.from, value.to]
  return (
    <>
      <div aria-hidden="true" className="h-8 rounded-lg border" style={{ background: paintCss(value) }} />
      <ChoiceField label={t.color} hideLabel options={["solid", "gradient"] as const} names={{ solid: t.plain, gradient: t.gradient }} value={value.type} onChange={(type) => onChange(type === "solid" ? { type, color: first } : { type, from: first, to: second, angle: 180 })} />
      <ColorField label={t.color} value={first} colors={colors} onChange={(color) => onChange(value.type === "solid" ? { type: "solid", color } : { ...value, from: color })} />
      {value.type === "gradient" && (
        <>
          <ColorField label={t.gradientTo} value={second} colors={colors} onChange={(to) => onChange({ ...value, to })} />
          <RangeField label={t.angle} value={value.angle} min={0} max={360} step={5} show={(angle) => `${angle}°`} onChange={(angle) => onChange({ ...value, angle })} />
        </>
      )}
    </>
  )
}
