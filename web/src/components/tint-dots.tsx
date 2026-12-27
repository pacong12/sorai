import { tintOf, tintSpec, tintsOf, type TintName } from "@domain/theme-tints"
import type { PageTheme } from "@domain/themes"
import { tintTexts } from "@i18n/tint-names"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { locale } from "@/lib/i18n"

/** The colors a theme comes in, to pick one; nothing for a theme with only its own. */
export function TintDots({ theme, value, onChange }: { theme: PageTheme; /** Empty for the theme's own color. */ value: string; onChange: (tint: string) => void }) {
  const tints = tintsOf(theme)
  if (tints.length < 2) return null
  const { label, names } = tintTexts(locale)
  return (
    <ToggleGroup aria-label={label} value={[tintOf(theme, value) ?? ""]} onValueChange={(next) => onChange(next[0] ?? value)} className="flex-wrap justify-center gap-0.5">
      {tints.map((tint) => (
        <ToggleGroupItem key={tint} value={tint} size="sm" aria-label={names[tint as TintName]} title={names[tint as TintName]} className="size-8 min-w-0 rounded-full border-2 border-transparent p-0 aria-pressed:border-primary aria-pressed:bg-transparent">
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <circle cx="10" cy="10" r="9.5" fill={tintSpec(theme, tint)?.dot} stroke="currentColor" strokeOpacity=".3" />
          </svg>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
